/* ==========================================================================
   FoodWise — Rapido-Style Live Tracking & Privacy-Gated Location Sharing
   Stages:
     0: Waiting NGO Call (Live Location Private)
     1: NGO Accepted -> Volunteer Coming to Donor (Live Location Shared)
     2/3: Pickup OTP Verified (Live Location Stopped) -> Food Going to Orphanage
     4: Receiver Confirmed -> Delivered Successfully (Distance + Time)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    showToast,
    showPopup,
    renderStatusBadge,
    requireAuth,
    renderDashboardChrome
  } = FoodWiseApp;

  function haversineKm(a, b) {
    const toRad = x => (x * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function interpolatePoint(a, b, t) {
    const ratio = Math.max(0, Math.min(1, t));
    return [a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio];
  }

  function inferTrackingStage(don) {
    if (typeof don.trackingStage === 'number') return don.trackingStage;
    if (don.status === 'Delivered' || don.status === 'Shelter Confirmed') return 4;
    if (don.status === 'Out for Delivery' || don.status === 'Picked Up') return 3;
    if (don.status === 'Accepted' || don.status === 'Volunteer Assigned') return 1;
    return 0;
  }

  function ensureRouteCoords(don, db) {
    const base = FoodWisePincode.getCoordsForPincode(don.pincode || '560064');
    const pickup = (don.pickupLat && don.pickupLng)
      ? [Number(don.pickupLat), Number(don.pickupLng)]
      : [base[0], base[1]];
    const ngoPos = [pickup[0] - 0.017, pickup[1] - 0.015];

    let dropBase = [pickup[0] + 0.024, pickup[1] + 0.029];
    const matchedOrg = don.matchedReceiverId ? db.users.find(u => u.id === don.matchedReceiverId) : null;
    if (matchedOrg && matchedOrg.pincode && matchedOrg.pincode !== don.pincode) {
      dropBase = FoodWisePincode.getCoordsForPincode(matchedOrg.pincode);
    }
    if (Math.abs(dropBase[0] - pickup[0]) < 0.005 && Math.abs(dropBase[1] - pickup[1]) < 0.005) {
      dropBase = [pickup[0] + 0.024, pickup[1] + 0.029];
    }

    const receiverOrg = matchedOrg || db.users.find(u => u.role === 'receiver' && u.pincode === don.pincode) || db.users.find(u => u.role === 'receiver');
    const dropLabel = don.matchedReceiverName || (receiverOrg ? receiverOrg.organizationName : 'Nearby Orphanage');
    const dropPhone = receiverOrg ? receiverOrg.phone : '9845010101';
    return { ngoPos, pickup, dropPos: dropBase, dropLabel, dropPhone };
  }

  function initTrackingPage() {
    const user = requireAuth();
    if (!user) return;
    renderDashboardChrome(user, 'my-donations', 'Live Food Tracking');

    const root = document.getElementById('rapido-tracking-root');
    const params = new URLSearchParams(window.location.search);
    let donId = params.get('id');

    const db0 = FoodWiseStorage.getDB();
    if (!donId) {
      const candidate = db0.donations.find(d => ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Message Sent - Waiting NGO Call', 'Message Sent to Nearest NGO'].includes(d.status)) || db0.donations[0];
      if (candidate) donId = candidate.id;
    }

    let mapInstance = null;
    let bikeMarker = null;
    let travelledLine = null;
    let moveTimer = null;
    let speedMultiplier = 1;
    let isPaused = false;
    let currentProgress = 0; // 0..1 within active leg

    function stopMovementTimer() {
      if (moveTimer) {
        clearInterval(moveTimer);
        moveTimer = null;
      }
    }

    function getDonation() {
      const db = FoodWiseStorage.getDB();
      return { db, don: db.donations.find(d => d.id === donId) };
    }

    function renderAll() {
      stopMovementTimer();
      const { db, don } = getDonation();
      if (!don) {
        root.innerHTML = `<div class="empty-state"><h3>No Donation Selected for Tracking</h3><a href="index.html" class="btn btn-primary">Return Home</a></div>`;
        return;
      }

      const stage = inferTrackingStage(don);
      const { ngoPos, pickup, dropPos, dropLabel, dropPhone } = ensureRouteCoords(don, db);
      const volName = don.volunteerName || 'Arjun';
      const volPhone = don.volunteerPhone || '9811122001';
      const deliveryOtp = don.deliveryOtp || '5678';
      const leg1Km = haversineKm(ngoPos, pickup);
      const leg2Km = haversineKm(pickup, dropPos);
      const totalKm = (leg1Km + leg2Km).toFixed(1);

      if (stage === 1 && don.leg1Progress !== undefined) currentProgress = don.leg1Progress;
      else if (stage === 3 && don.leg2Progress !== undefined) currentProgress = don.leg2Progress;
      else if (stage === 4) currentProgress = 1;
      else currentProgress = 0.15;

      const s1Done = stage >= 1;
      const s2Active = stage === 1;
      const s3Done = stage >= 2;
      const s4Active = stage === 3;
      const s5Done = stage >= 4;

      const privacyPill = stage === 0
        ? `<span class="badge badge-yellow">🔒 Private until NGO Calls &amp; Accepts</span>`
        : stage === 1
          ? `<span class="badge badge-green">📡 Live Location Shared with ${escapeHTML(volName)}</span>`
          : `<span class="badge badge-grey">⏹️ Location sharing stopped (Pickup Done)</span>`;

      root.innerHTML = `
        <!-- Top Rapido-Style 5-Step Timeline -->
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <h2 style="font-size:1.25rem; margin:0;">🛵 Live Delivery Tracking — ${escapeHTML(don.foodName)}</h2>
              <div style="font-size:0.84rem; color:var(--text-secondary); margin-top:4px;">
                🍳 <strong>Kitchen:</strong> ${escapeHTML(don.venueName)} (${escapeHTML(don.kitchenAddress || don.pickupAddress)}) &nbsp;|&nbsp;
                📍 <strong>Pickup:</strong> ${escapeHTML(don.pickupAddress)}${don.pickupLandmark ? ' (' + escapeHTML(don.pickupLandmark) + ')' : ''}
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              ${privacyPill}
              ${renderStatusBadge(don.status)}
            </div>
          </div>

          <div class="rapido-timeline">
            <div class="rapido-step ${s1Done ? 'done' : 'active'}">${s1Done ? '✅' : '⏳'} Accepted</div>
            <div class="rapido-step ${stage > 1 ? 'done' : s2Active ? 'active' : ''}">${stage > 1 ? '✅' : '🛵'} Coming</div>
            <div class="rapido-step ${s3Done ? 'done' : ''}">${s3Done ? '✅' : '📦'} Picked Up</div>
            <div class="rapido-step ${s5Done ? 'done' : s4Active ? 'active' : ''}">${s5Done ? '✅' : '🛣️'} On The Way</div>
            <div class="rapido-step ${s5Done ? 'done' : ''}">${s5Done ? '✅' : '🏠'} Delivered</div>
          </div>
        </div>

        <!-- Stage-Specific Live ETA / Verification Banner -->
        <div id="rapido-stage-panel"></div>

        <!-- Interactive Leaflet Map + Simulation Speed Bar -->
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
            <div style="font-weight:700; font-size:0.95rem;">🗺️ Live GPS Route Map (${escapeHTML(don.pincode || '560064')})</div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <label for="sim-speed-select" style="font-size:0.8rem; font-weight:600; color:var(--text-secondary);">Simulate Movement:</label>
              <select id="sim-speed-select" class="form-select" style="width:auto; min-height:36px; padding:4px 10px; font-size:0.82rem;">
                <option value="1" ${speedMultiplier === 1 ? 'selected' : ''}>1x (Every 2 sec)</option>
                <option value="2" ${speedMultiplier === 2 ? 'selected' : ''}>2x Fast (1 sec)</option>
                <option value="5" ${speedMultiplier === 5 ? 'selected' : ''}>5x Turbo (0.4 sec)</option>
              </select>
              <button type="button" id="btn-toggle-sim" class="btn btn-secondary btn-sm">${isPaused ? '▶ Resume' : '⏸ Pause'}</button>
            </div>
          </div>
          <div id="rapido-map" class="rapido-map-canvas"></div>
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-top:10px; font-size:0.8rem; color:var(--text-secondary);">
            <span>🏢 NGO Hub &rarr; 📍 Donor Pickup (${leg1Km.toFixed(1)} km) &rarr; 🏠 ${escapeHTML(dropLabel)} (${leg2Km.toFixed(1)} km)</span>
            <span>GPS Source: Volunteer Mobile App Simulation</span>
          </div>
        </div>
      `;

      renderStagePanel(don, stage, { ngoPos, pickup, dropPos, dropLabel, dropPhone, volName, volPhone, deliveryOtp, leg1Km, leg2Km, totalKm });
      mountLeafletMap(stage, { ngoPos, pickup, dropPos, dropLabel, volName, don });

      document.getElementById('sim-speed-select').addEventListener('change', e => {
        speedMultiplier = Number(e.target.value) || 1;
        if (stage === 1 || stage === 3) startSimulationLoop(stage, { ngoPos, pickup, dropPos, dropLabel, volName, don });
      });

      document.getElementById('btn-toggle-sim').addEventListener('click', () => {
        isPaused = !isPaused;
        document.getElementById('btn-toggle-sim').textContent = isPaused ? '▶ Resume' : '⏸ Pause';
      });

      if (stage === 1 || stage === 3) {
        startSimulationLoop(stage, { ngoPos, pickup, dropPos, dropLabel, volName, don });
      }
    }

    function renderStagePanel(don, stage, ctx) {
      const panel = document.getElementById('rapido-stage-panel');
      if (stage === 0) {
        panel.innerHTML = `
          <div class="card" style="border:2px solid #eab308; background:#fffbeb;">
            <h3 style="margin-bottom:6px;">📞 NGO is calling you for verification... Please pick up call</h3>
            <p style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:12px;">
              For donor privacy &amp; anti-scam verification, your live GPS location is <strong>NOT shared</strong> until NGO calls and accepts.
            </p>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="button" id="trk-call-accept" class="btn btn-primary">✅ Call Answered - NGO Accepted</button>
              <button type="button" id="trk-call-reject" class="btn btn-outline-danger">❌ Call Not Answered - Reject</button>
            </div>
          </div>
        `;
        document.getElementById('trk-call-accept').addEventListener('click', () => {
          const fresh = FoodWiseStorage.getDB();
          const d = fresh.donations.find(x => x.id === don.id);
          if (!d) return;
          d.ngoCallStatus = 'Call Answered - NGO Accepted';
          d.callCheckPassed = true;
          d.humanVerified = true;
          d.liveLocationShared = true;
          d.liveLocationStopped = false;
          d.trackingStage = 1;
          d.leg1Progress = 0.08;
          d.status = 'Accepted';
          d.volunteerName = d.volunteerName || 'Arjun';
          d.volunteerPhone = d.volunteerPhone || '9811122001';
          d.matchedReceiverName = ctx.dropLabel;
          d.deliveryOtp = d.deliveryOtp || '5678';
          d.acceptedAt = new Date().toISOString();
          d.statusHistory.push({
            status: 'Accepted',
            timestamp: new Date().toISOString(),
            actor: d.ngoName || 'NGO Verification Call',
            note: 'Call answered! Donor live GPS location shared with volunteer.'
          });
          FoodWiseStorage.saveDB(fresh);
          showPopup('NGO Accepted after call. Your live location is now shared with NGO volunteer for pickup.', 'Live Location Shared', 'success');
          renderAll();
        });
        document.getElementById('trk-call-reject').addEventListener('click', () => {
          const fresh = FoodWiseStorage.getDB();
          const d = fresh.donations.find(x => x.id === don.id);
          if (!d) return;
          d.ngoCallStatus = 'Call Not Answered - Rejected';
          d.liveLocationShared = false;
          d.status = 'Call Not Answered - Rejected';
          d.statusHistory.push({
            status: 'Call Not Answered - Rejected',
            timestamp: new Date().toISOString(),
            actor: 'Verification Call Check',
            note: 'Call not answered. Live location NOT shared. Donor trust score penalized.'
          });
          const donorUser = fresh.users.find(u => u.id === d.donorId);
          if (donorUser) {
            donorUser.trustScore = Math.max(0, Number(donorUser.trustScore || 50) - 20);
            donorUser.fakeCount = Number(donorUser.fakeCount || 0) + 1;
          }
          FoodWiseStorage.saveDB(fresh);
          showPopup('Call Not Answered — Donation Rejected. Live location was NOT shared and Trust Score reduced by -20.', 'Call Verification Failed', 'error');
          renderAll();
        });
        return;
      }

      if (stage === 1) {
        const remKm = Math.max(0.1, ctx.leg1Km * (1 - currentProgress)).toFixed(1);
        const remMins = Math.max(1, Math.round((Number(remKm) / 18) * 60));
        panel.innerHTML = `
          <div class="rapido-eta-banner">
            <div>
              <div style="font-size:0.78rem; text-transform:uppercase; letter-spacing:0.05em; opacity:0.88;">Stage 1 • Volunteer Coming to You</div>
              <h3 id="eta-live-headline" style="color:#fff; font-size:1.2rem; margin:4px 0;">
                🛵 Volunteer ${escapeHTML(ctx.volName)} is ${remKm} km away, arriving in ${remMins} mins
              </h3>
              <div style="font-size:0.85rem; opacity:0.92;">
                Volunteer Phone: <strong>${escapeHTML(ctx.volPhone)}</strong> &nbsp;|&nbsp;
                Donor Pickup OTP: <span style="background:#fef08a; color:#713f12; padding:2px 8px; border-radius:6px; font-weight:800;">${escapeHTML(don.pickupOtp || '4567')}</span>
              </div>
            </div>
            <a href="tel:${escapeHTML(ctx.volPhone)}" class="btn btn-secondary">📞 Call ${escapeHTML(ctx.volName)}</a>
          </div>

          <div class="card" style="margin-top:14px; border:1.5px solid var(--green-500);">
            <h4 style="margin-bottom:8px;">Stage 2 • Pickup OTP Confirmation (Volunteer Enters Donor OTP)</h4>
            <form id="pickup-otp-form" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
              <input type="text" id="pickup-otp-input" class="form-control" maxlength="4" inputmode="numeric" placeholder="Enter Pickup OTP (${escapeHTML(don.pickupOtp || '4567')})" style="max-width:240px;">
              <button type="submit" class="btn btn-primary">📦 Verify Pickup OTP &amp; Start Orphanage Drop</button>
              <button type="button" id="btn-autofill-pickup-otp" class="btn btn-outline-green btn-sm">Fill OTP (${escapeHTML(don.pickupOtp || '4567')})</button>
            </form>
          </div>
        `;
        document.getElementById('btn-autofill-pickup-otp').addEventListener('click', () => {
          document.getElementById('pickup-otp-input').value = don.pickupOtp || '4567';
        });
        document.getElementById('pickup-otp-form').addEventListener('submit', e => {
          e.preventDefault();
          const entered = document.getElementById('pickup-otp-input').value.trim();
          const expected = String(don.pickupOtp || '4567').trim();
          if (entered !== expected) {
            showPopup('Invalid Pickup OTP. Ask Donor for ' + expected, 'Wrong OTP', 'error');
            return;
          }
          const fresh = FoodWiseStorage.getDB();
          const d = fresh.donations.find(x => x.id === don.id);
          if (!d) return;
          d.liveLocationShared = false;
          d.liveLocationStopped = true;
          d.trackingStage = 3;
          d.leg2Progress = 0.08;
          d.pickedUpAt = new Date().toISOString();
          d.status = 'Out for Delivery';
          d.statusHistory.push({
            status: 'Picked Up',
            timestamp: new Date().toISOString(),
            actor: `${ctx.volName} (Volunteer)`,
            note: 'Pickup OTP verified! Donor live location sharing stopped.'
          });
          d.statusHistory.push({
            status: 'Out for Delivery',
            timestamp: new Date().toISOString(),
            actor: `${ctx.volName} (Volunteer)`,
            note: `Food heading to ${ctx.dropLabel}`
          });
          FoodWiseStorage.saveDB(fresh);
          showToast('Pickup Done! Location sharing stopped. Tracking food to Orphanage...');
          renderAll();
        });
        return;
      }

      if (stage === 3) {
        const remKm = Math.max(0.1, ctx.leg2Km * (1 - currentProgress)).toFixed(1);
        const remMins = Math.max(1, Math.round((Number(remKm) / 18) * 60));
        panel.innerHTML = `
          <div class="rapido-eta-banner" style="background:linear-gradient(135deg, #1e3a8a, #2563eb);">
            <div>
              <div style="font-size:0.78rem; text-transform:uppercase; letter-spacing:0.05em; opacity:0.88;">Stage 3 • Food Going to Orphanage</div>
              <h3 id="eta-live-headline" style="color:#fff; font-size:1.2rem; margin:4px 0;">
                🍱 Food is ${remKm} km from orphanage (${escapeHTML(ctx.dropLabel)}), reaching in ${remMins} mins
              </h3>
              <div style="font-size:0.85rem; opacity:0.92;">
                ⏹️ Donor Live Location Sharing Stopped &nbsp;|&nbsp; Receiver Delivery OTP: <span style="background:#fef08a; color:#713f12; padding:2px 8px; border-radius:6px; font-weight:800;">${escapeHTML(ctx.deliveryOtp)}</span>
              </div>
            </div>
            <a href="tel:${escapeHTML(ctx.dropPhone)}" class="btn btn-secondary">📞 Call Orphanage</a>
          </div>

          <div class="card" style="margin-top:14px; border:1.5px solid #2563eb;">
            <h4 style="margin-bottom:8px;">Stage 4 • Orphanage Receiver Delivery Confirmation (OTP)</h4>
            <form id="delivery-otp-form" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
              <input type="text" id="delivery-otp-input" class="form-control" maxlength="4" inputmode="numeric" placeholder="Receiver OTP (${escapeHTML(ctx.deliveryOtp)})" style="max-width:220px;">
              <button type="submit" class="btn btn-primary">✅ Confirm Receiver OTP &amp; Complete Delivery</button>
              <button type="button" id="btn-autofill-del-otp" class="btn btn-outline-green btn-sm">Fill OTP (${escapeHTML(ctx.deliveryOtp)})</button>
            </form>
          </div>
        `;
        document.getElementById('btn-autofill-del-otp').addEventListener('click', () => {
          document.getElementById('delivery-otp-input').value = ctx.deliveryOtp;
        });
        document.getElementById('delivery-otp-form').addEventListener('submit', e => {
          e.preventDefault();
          const entered = document.getElementById('delivery-otp-input').value.trim();
          if (entered !== ctx.deliveryOtp) {
            showPopup('Invalid Receiver OTP. Ask Orphanage for ' + ctx.deliveryOtp, 'Wrong OTP', 'error');
            return;
          }
          const fresh = FoodWiseStorage.getDB();
          const d = fresh.donations.find(x => x.id === don.id);
          if (!d) return;
          d.trackingStage = 4;
          d.liveLocationShared = false;
          d.liveLocationStopped = true;
          d.receiverConfirmed = true;
          d.deliveredAt = new Date().toISOString();
          d.totalDistanceKm = ctx.totalKm;
          const elapsedMins = Math.max(8, Math.round((Number(ctx.totalKm) / 18) * 60));
          d.totalTimeMins = elapsedMins;
          d.status = 'Delivered';
          d.statusHistory.push({
            status: 'Delivered',
            timestamp: new Date().toISOString(),
            actor: ctx.dropLabel + ' (Receiver OTP Confirmed)',
            note: `Delivered Successfully! Distance ${ctx.totalKm} km in ${elapsedMins} mins.`
          });
          const donorUser = fresh.users.find(u => u.id === d.donorId);
          if (donorUser) {
            donorUser.successCount = Number(donorUser.successCount || 0) + 1;
            donorUser.trustScore = Number(donorUser.trustScore || 50) + 20;
          }
          FoodWiseStorage.saveDB(fresh);
          showToast('✅ Your food has been delivered successfully', 'success', 'Delivery Completed');
          if (FoodWiseApp.playNotificationChime) FoodWiseApp.playNotificationChime();
          renderAll();
        });
        return;
      }

      // Stage 4: Delivered Successfully
      const totalMins = don.totalTimeMins || Math.max(10, Math.round((Number(ctx.totalKm) / 18) * 60));
      panel.innerHTML = `
        <div class="alert alert-success" style="padding:18px; border-width:2px;">
          <span style="font-size:2rem;">✅</span>
          <div>
            <h3 style="font-size:1.25rem; color:#15803d; margin-bottom:4px;">✅ Delivered Successfully!</h3>
            <div style="font-size:0.92rem;">
              Food reached <strong>${escapeHTML(ctx.dropLabel)}</strong> safely.<br>
              📏 <strong>Total Distance:</strong> ${escapeHTML(don.totalDistanceKm || ctx.totalKm)} km &nbsp;&bull;&nbsp;
              ⏱️ <strong>Time Taken:</strong> ${escapeHTML(totalMins)} mins &nbsp;&bull;&nbsp;
              ⏹️ <strong>Location sharing stopped</strong>
            </div>
          </div>
        </div>
      `;
    }

    function mountLeafletMap(stage, ctx) {
      const mapEl = document.getElementById('rapido-map');
      if (!mapEl || typeof L === 'undefined') {
        if (mapEl) {
          mapEl.innerHTML = `<div style="padding:24px; text-align:center;">🗺️ Live Route: NGO (${ctx.ngoPos[0].toFixed(3)}, ${ctx.ngoPos[1].toFixed(3)}) &rarr; Donor (${ctx.pickup[0].toFixed(3)}, ${ctx.pickup[1].toFixed(3)}) &rarr; Orphanage (${ctx.dropPos[0].toFixed(3)}, ${ctx.dropPos[1].toFixed(3)})</div>`;
        }
        return;
      }

      if (mapInstance) {
        mapInstance.remove();
        mapInstance = null;
      }

      const center = stage >= 3 ? ctx.dropPos : ctx.pickup;
      mapInstance = L.map('rapido-map').setView(center, 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(mapInstance);

      const mkIcon = (emoji, bg) => L.divIcon({
        html: `<div style="width:36px;height:36px;border-radius:50%;background:${bg};color:#fff;display:grid;place-items:center;font-size:18px;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);">${emoji}</div>`,
        className: '',
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });

      L.marker(ctx.ngoPos, { icon: mkIcon('🏢', '#2563eb') }).addTo(mapInstance).bindPopup('NGO Hub');
      L.marker(ctx.pickup, { icon: mkIcon('📍', '#16a34a') }).addTo(mapInstance).bindPopup('Donor Pickup Location');
      L.marker(ctx.dropPos, { icon: mkIcon('🏠', '#d97706') }).addTo(mapInstance).bindPopup(escapeHTML(ctx.dropLabel));

      L.polyline([ctx.ngoPos, ctx.pickup, ctx.dropPos], {
        color: '#64748b',
        weight: 4,
        dashArray: '8, 8',
        opacity: 0.75
      }).addTo(mapInstance);

      const startPos = stage === 0 ? ctx.ngoPos
        : stage === 1 ? interpolatePoint(ctx.ngoPos, ctx.pickup, currentProgress)
        : stage === 3 ? interpolatePoint(ctx.pickup, ctx.dropPos, currentProgress)
        : ctx.dropPos;

      bikeMarker = L.marker(startPos, { icon: mkIcon('🛵', '#15803d'), zIndexOffset: 500 }).addTo(mapInstance).bindPopup(`Volunteer: ${escapeHTML(ctx.volName)}`);
      travelledLine = L.polyline([stage >= 3 ? ctx.pickup : ctx.ngoPos, startPos], { color: '#16a34a', weight: 5 }).addTo(mapInstance);

      const bounds = L.latLngBounds([ctx.ngoPos, ctx.pickup, ctx.dropPos]);
      mapInstance.fitBounds(bounds.pad(0.22));
    }

    function startSimulationLoop(stage, ctx) {
      stopMovementTimer();
      const intervalMs = Math.max(300, Math.round(2000 / speedMultiplier));
      moveTimer = setInterval(() => {
        if (isPaused) return;
        currentProgress = Math.min(1, currentProgress + 0.10);

        const fresh = FoodWiseStorage.getDB();
        const d = fresh.donations.find(x => x.id === donId);
        if (d) {
          if (stage === 1) d.leg1Progress = currentProgress;
          if (stage === 3) d.leg2Progress = currentProgress;
          FoodWiseStorage.saveDB(fresh);
        }

        const pos = stage === 1
          ? interpolatePoint(ctx.ngoPos, ctx.pickup, currentProgress)
          : interpolatePoint(ctx.pickup, ctx.dropPos, currentProgress);

        if (bikeMarker) bikeMarker.setLatLng(pos);
        if (travelledLine) travelledLine.setLatLngs([stage === 1 ? ctx.ngoPos : ctx.pickup, pos]);

        const headEl = document.getElementById('eta-live-headline');
        if (headEl) {
          const totalLegKm = stage === 1 ? haversineKm(ctx.ngoPos, ctx.pickup) : haversineKm(ctx.pickup, ctx.dropPos);
          const remKm = Math.max(0.1, totalLegKm * (1 - currentProgress)).toFixed(1);
          const remMins = Math.max(1, Math.round((Number(remKm) / 18) * 60));
          headEl.textContent = stage === 1
            ? (currentProgress >= 1
                ? `🛵 Volunteer ${ctx.volName} has ARRIVED at Donor Pickup! Give Pickup OTP.`
                : `🛵 Volunteer ${ctx.volName} is ${remKm} km away, arriving in ${remMins} mins`)
            : (currentProgress >= 1
                ? `🏠 Food ARRIVED at ${ctx.dropLabel}! Confirm Receiver OTP to Finish.`
                : `🍱 Food is ${remKm} km from orphanage (${ctx.dropLabel}), reaching in ${remMins} mins`);
        }
        if (currentProgress >= 1) stopMovementTimer();
      }, intervalMs);
    }

    renderAll();
    window.addEventListener('beforeunload', stopMovementTimer);
  }

  global.FoodWiseTracking = {
    initTrackingPage,
    inferTrackingStage
  };
})(window);
