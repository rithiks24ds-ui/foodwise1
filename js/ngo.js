/* ==========================================================================
   FoodWise — NGO Coordinator Logic (2-Tab Scam Guard, Call Check, Pickup OTP, Fake Donor Report)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    resolveAssetPath,
    formatDateTime,
    renderStatusBadge,
    showToast,
    showPopup,
    getUserTrustInfo,
    requireAuth,
    renderDashboardChrome,
    startCountdownUpdater,
    computeMatchScore,
    openModal,
    closeModal,
    setupModalCloseHandlers,
    isAdminViewOnly
  } = FoodWiseApp;

  const HUMAN_TIMELINE_STEPS = ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered'];
  const ANIMAL_TIMELINE_STEPS = ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Delivered to Animal Shelter', 'Shelter Confirmed'];

  function renderTimelineHTML(status, donationTarget) {
    const steps = donationTarget === 'animal' ? ANIMAL_TIMELINE_STEPS : HUMAN_TIMELINE_STEPS;
    let idx = steps.indexOf(status);
    if (status === 'Matched' || status === 'Donated to Animal Shelter') idx = 0;

    return `
      <div class="timeline-tracker">
        ${steps.map((step, i) => {
          let cls = '';
          if (status === 'Delivered' || status === 'Shelter Confirmed' || i < idx) cls = 'completed';
          else if (i === idx) cls = 'current';
          return `
            <div class="timeline-step ${cls}">
              <div class="timeline-dot">${cls === 'completed' ? '✓' : (i + 1)}</div>
              <div class="timeline-label">${escapeHTML(step)}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function getVolunteerOptionLabel(volName) {
    const db = FoodWiseStorage.getDB();
    const v = db.volunteers.find(x => x.name === volName);
    if (!v) return `${volName} (Free Volunteer)`;
    return `${v.name} (${v.volunteerType || 'Free Volunteer'}${v.stipendRs ? ' - Rs.' + v.stipendRs + ' stipend' : ''})`;
  }

  function getDonorTrustForDonation(db, don) {
    const donor = db.users.find(u => u.id === don.donorId);
    return { donor, trust: getUserTrustInfo(donor) };
  }

  function applyTrustPenalty(db, donorId, delta, incrementFake, reason, don) {
    const donor = db.users.find(u => u.id === donorId);
    if (!donor) return { blockedNow: false, newScore: 0 };
    const currentScore = donor.trustScore !== undefined ? Number(donor.trustScore) : 50;
    donor.trustScore = Math.max(0, currentScore + delta);
    if (incrementFake) {
      donor.fakeCount = Number(donor.fakeCount || 0) + 1;
    }
    if (donor.fakeCount >= 2 || donor.trustScore <= 0) {
      donor.blocked = true;
    }
    if (don) {
      don.status = 'Cancelled';
      don.statusHistory = don.statusHistory || [];
      don.statusHistory.push({
        status: 'Cancelled',
        timestamp: new Date().toISOString(),
        actor: 'NGO Anti-Scam Guard',
        note: `${reason} (Donor Trust ${delta}, Score: ${donor.trustScore}${donor.blocked ? ' - BLOCKED' : ''})`
      });
    }
    return { blockedNow: donor.blocked, newScore: donor.trustScore, donorName: donor.fullName };
  }

  function reportFakeDonor(donId, ngoUser, onComplete) {
    if (isAdminViewOnly()) return;
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donId);
    if (!don) return;
    if (!confirm(`Report "${don.donorName}" as Fake Donor to Admin? This deducts -50 Trust Score and auto-blocks after 2 fakes.`)) return;

    const res = applyTrustPenalty(db, don.donorId, -50, true, 'Reported Fake Donor by NGO', don);
    db.fakeReports = db.fakeReports || [];
    db.fakeReports.unshift({
      id: FoodWiseStorage.generateId('rep'),
      donationId: don.id,
      foodName: don.foodName,
      donorId: don.donorId,
      donorName: don.donorName,
      reportedBy: ngoUser.fullName + ' (' + ngoUser.organizationName + ')',
      reason: 'Fake / Non-responsive donor reported by NGO',
      blocked: res.blockedNow,
      createdAt: new Date().toISOString()
    });
    FoodWiseStorage.saveDB(db);
    showPopup(
      `Fake Donor reported to Admin! ${res.donorName} Trust Score: ${res.newScore}${res.blockedNow ? ' (AUTO-BLOCKED after 2 fakes)' : ''}.`,
      'Fake Donor Reported',
      'warning'
    );
    if (typeof onComplete === 'function') onComplete();
  }

  function injectNGOModalsIfNeeded() {
    if (document.getElementById('ngo-verify-modal')) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <div class="modal-backdrop" id="ngo-verify-modal">
        <div class="modal-dialog" style="max-width:600px;">
          <div class="modal-header">
            <h3>📞 Call Before Pickup &amp; Human Safety Verification</h3>
            <button type="button" class="modal-close" data-close-modal="ngo-verify-modal">&times;</button>
          </div>
          <div class="small-grey-disclaimer" style="margin-bottom:12px;">
            AI is for reference. Final decision by Human Verification. NGO must call donor before sending a volunteer.
          </div>
          <div id="verify-donation-summary" style="background:var(--bg-light); padding:12px; border-radius:8px; border:1px solid var(--border); margin-bottom:14px; font-size:0.85rem;"></div>
          <form id="ngo-verify-form">
            <input type="hidden" id="verify-don-id">
            <input type="hidden" id="verify-req-id">

            <div style="background:#eff6ff; border:1px solid #bfdbfe; padding:12px; border-radius:10px; margin-bottom:14px;">
              <div style="font-weight:700; margin-bottom:8px;">Did donor pick up your verification call?</div>
              <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-weight:600;">
                  <input type="radio" name="call_picked_up" value="yes" checked> ✅ Yes, Donor Confirmed on Call
                </label>
                <label style="display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-weight:600; color:#b91c1c;">
                  <input type="radio" name="call_picked_up" value="no"> ❌ No, Donor Did Not Pick Up (-20 Trust &amp; Cancel)
                </label>
              </div>
            </div>

            <div id="verify-yes-fields">
              <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
                <label style="display:flex; align-items:flex-start; gap:10px; font-size:0.875rem; font-weight:500; cursor:pointer;">
                  <input type="checkbox" id="chk-called-donor" style="margin-top:3px; width:18px; height:18px;">
                  <span>I have verified food details &amp; address with donor via call</span>
                </label>
                <label style="display:flex; align-items:flex-start; gap:10px; font-size:0.875rem; font-weight:500; cursor:pointer;">
                  <input type="checkbox" id="chk-looks-safe" style="margin-top:3px; width:18px; height:18px;">
                  <span>Food Photo + Location Photo look safe &amp; genuine</span>
                </label>
              </div>
              <div class="form-group" style="margin-bottom:12px;">
                <label class="form-label" for="verify-volunteer-select">Assign Pickup Volunteer (Optional)</label>
                <select id="verify-volunteer-select" class="form-select">
                  <option value="">-- Assign Later on Tracking Page --</option>
                  ${FoodWiseStorage.VOLUNTEER_OPTIONS.map(v => `<option value="${escapeHTML(v)}">${escapeHTML(getVolunteerOptionLabel(v))}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-close-modal="ngo-verify-modal">Cancel</button>
              <button type="submit" class="btn btn-primary" id="confirm-accept-btn">✅ Submit Verification</button>
            </div>
          </form>
        </div>
      </div>

      <div class="modal-backdrop" id="disposal-guidance-modal">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>🚫 Food Marked Unsuitable — Disposal Guidance</h3>
            <button type="button" class="modal-close" data-close-modal="disposal-guidance-modal">&times;</button>
          </div>
          <div class="alert alert-danger" style="margin-bottom:14px;">
            <span>🛑</span>
            <div><strong>Do NOT send this food to any human receiver.</strong></div>
          </div>
          <ul style="padding-left:20px; display:flex; flex-direction:column; gap:8px; color:var(--text-secondary); font-size:0.9rem;">
            <li><strong>Do not serve to humans:</strong> Isolate immediately.</li>
            <li><strong>Compost if veg:</strong> Route organic waste to compost pit.</li>
            <li><strong>Dispose in sealed bag:</strong> Follow local municipal rules.</li>
          </ul>
          <div class="modal-footer">
            <button type="button" class="btn btn-primary" data-close-modal="disposal-guidance-modal">Close</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);
    setupModalCloseHandlers();

    document.querySelectorAll('input[name="call_picked_up"]').forEach(r => {
      r.addEventListener('change', () => {
        const isYes = document.querySelector('input[name="call_picked_up"]:checked').value === 'yes';
        document.getElementById('verify-yes-fields').style.display = isYes ? 'block' : 'none';
        document.getElementById('confirm-accept-btn').textContent = isYes ? '✅ Accept Donation' : '🚫 Cancel & Deduct -20 Trust';
        document.getElementById('confirm-accept-btn').className = isYes ? 'btn btn-primary' : 'btn btn-danger';
      });
    });
  }

  function openVerifyModal(donId, reqId, user, onComplete) {
    if (isAdminViewOnly()) {
      showPopup('Disabled in Admin View-Only Mode.', 'View Only', 'warning');
      return;
    }
    injectNGOModalsIfNeeded();
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donId);
    if (!don) return;

    const { trust } = getDonorTrustForDonation(db, don);

    document.getElementById('verify-don-id').value = donId;
    document.getElementById('verify-req-id').value = reqId || '';
    document.getElementById('chk-called-donor').checked = false;
    document.getElementById('chk-looks-safe').checked = false;
    document.getElementById('verify-volunteer-select').value = '';
    const yesRadio = document.querySelector('input[name="call_picked_up"][value="yes"]');
    if (yesRadio) yesRadio.checked = true;
    document.getElementById('verify-yes-fields').style.display = 'block';
    document.getElementById('confirm-accept-btn').textContent = '✅ Accept Donation';
    document.getElementById('confirm-accept-btn').className = 'btn btn-primary';

    document.getElementById('verify-donation-summary').innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <strong>${escapeHTML(don.foodName)} (${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings)</strong>
        <span class="badge ${trust.badgeCls}">${trust.category} Donor (${trust.trustScore} pts)</span>
      </div>
      <div><strong>Donor:</strong> ${escapeHTML(don.donorName)} — ${escapeHTML(don.venueName)}</div>
      <div><strong>Call Donor:</strong> <a href="tel:${escapeHTML(don.contact)}"><strong>📞 ${escapeHTML(don.contact)}</strong></a></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px;">
        <div>
          <div style="font-size:0.72rem; font-weight:600; margin-bottom:3px;">Food Photo</div>
          <img src="${escapeHTML(resolveAssetPath(don.imageData))}" style="width:100%; height:90px; object-fit:cover; border-radius:8px; border:1px solid var(--border);">
        </div>
        <div>
          <div style="font-size:0.72rem; font-weight:600; margin-bottom:3px;">Location Photo</div>
          <img src="${escapeHTML(resolveAssetPath(don.locationImageData || 'images/donor.jpg'))}" style="width:100%; height:90px; object-fit:cover; border-radius:8px; border:1px solid var(--border);">
        </div>
      </div>
    `;

    const form = document.getElementById('ngo-verify-form');
    form.onsubmit = function (e) {
      e.preventDefault();
      const pickedUpCall = document.querySelector('input[name="call_picked_up"]:checked').value;
      const freshDb = FoodWiseStorage.getDB();
      const targetDon = freshDb.donations.find(d => d.id === donId);
      if (!targetDon) return;

      if (pickedUpCall === 'no') {
        const res = applyTrustPenalty(freshDb, targetDon.donorId, -20, false, 'Donor did not pick up NGO verification call', targetDon);
        FoodWiseStorage.saveDB(freshDb);
        closeModal('ngo-verify-modal');
        showPopup(`Cancelled! Donor did not pick up call. ${res.donorName} Trust Score -20 (Now: ${res.newScore}). NGO did not go.`, 'Call Check Failed', 'warning');
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      const c1 = document.getElementById('chk-called-donor').checked;
      const c2 = document.getElementById('chk-looks-safe').checked;
      if (!c1 || !c2) {
        showPopup('Please check BOTH human verification boxes before accepting.', 'Verification Required', 'error');
        return;
      }

      const selectedReqId = document.getElementById('verify-req-id').value;
      const volunteer = document.getElementById('verify-volunteer-select').value;

      targetDon.callCheckPassed = true;
      targetDon.humanVerified = true;
      targetDon.ngoId = user.id;
      targetDon.ngoName = user.organizationName || user.fullName;
      targetDon.highlightedForMatch = false;
      targetDon.status = 'Accepted';
      targetDon.statusHistory.push({
        status: 'Accepted',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (NGO)',
        note: 'Donor picked up call; Food & Location verified safe'
      });

      if (selectedReqId) {
        const req = freshDb.requests.find(r => r.id === selectedReqId);
        if (req) {
          targetDon.matchedRequestId = req.id;
          targetDon.matchedReceiverId = req.receiverId;
          targetDon.matchedReceiverName = req.organizationName;
          req.status = 'Matched';
          req.matchedDonationId = targetDon.id;
        }
      }

      if (volunteer) {
        const volObj = freshDb.volunteers.find(x => x.name === volunteer);
        targetDon.volunteerName = volunteer;
        targetDon.volunteerType = volObj ? volObj.volunteerType : 'Free Volunteer';
        targetDon.status = 'Volunteer Assigned';
        targetDon.statusHistory.push({
          status: 'Volunteer Assigned',
          timestamp: new Date().toISOString(),
          actor: user.fullName + ' (NGO)',
          note: `Assigned ${targetDon.volunteerType}: ${volunteer} (Pickup OTP: ${targetDon.pickupOtp || '1234'})`
        });
      }

      freshDb.ngoNotifications.forEach(n => { if (n.donationId === donId) n.read = true; });
      FoodWiseStorage.saveDB(freshDb);
      closeModal('ngo-verify-modal');
      showToast(volunteer ? `Accepted & assigned to ${volunteer}!` : 'Donation verified and Accepted!');
      if (typeof onComplete === 'function') onComplete();
    };

    openModal('ngo-verify-modal');
  }

  function markDonationUnsuitable(donId, user, onComplete) {
    if (isAdminViewOnly()) return;
    injectNGOModalsIfNeeded();
    if (!confirm('Mark this donation as Unsuitable for humans?')) return;
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donId);
    if (!don) return;
    don.status = 'Unsuitable';
    don.humanVerified = false;
    don.ngoId = user.id;
    don.ngoName = user.organizationName || user.fullName;
    don.statusHistory.push({
      status: 'Unsuitable',
      timestamp: new Date().toISOString(),
      actor: user.fullName + ' (NGO)',
      note: 'Marked unsuitable during NGO safety check'
    });
    FoodWiseStorage.saveDB(db);
    openModal('disposal-guidance-modal');
    if (typeof onComplete === 'function') onComplete();
  }

  function isSameCityOrPin(don, ngoUser) {
    const samePin = don.pincode && ngoUser.pincode && don.pincode === ngoUser.pincode;
    const sameCity = (don.city || '').trim().toLowerCase() === (ngoUser.city || '').trim().toLowerCase();
    return { samePin, sameCity, isNearby: samePin || sameCity };
  }

  function initNGODashboard() {
    const user = requireAuth('ngo');
    if (!user) return;
    renderDashboardChrome(user, 'dashboard', 'NGO Coordinator Dashboard');
    injectNGOModalsIfNeeded();

    let activeTrustTab = 'trusted'; // 'trusted' (Trusted/Regular) | 'new' (New Users - Verify Carefully)
    const nearbyOnlyEl = document.getElementById('ngo-nearby-only-chk');
    const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

    function render() {
      const db = FoodWiseStorage.getDB();
      let waitingAll = db.donations.filter(d =>
        d.status === 'Available - Waiting for Receiver' || d.status === 'Donated to Animal Shelter'
      );

      waitingAll.sort((a, b) => {
        const na = isSameCityOrPin(a, user);
        const nb = isSameCityOrPin(b, user);
        const sa = na.samePin ? 2 : na.sameCity ? 1 : 0;
        const sb = nb.samePin ? 2 : nb.sameCity ? 1 : 0;
        if (sb !== sa) return sb - sa;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      if (nearbyOnlyEl && nearbyOnlyEl.checked) {
        waitingAll = waitingAll.filter(d => isSameCityOrPin(d, user).isNearby);
      }

      const trustedQueue = waitingAll.filter(d => {
        const cat = getDonorTrustForDonation(db, d).trust.category;
        return cat === 'TRUSTED' || cat === 'REGULAR';
      });
      const newUsersQueue = waitingAll.filter(d => {
        const cat = getDonorTrustForDonation(db, d).trust.category;
        return cat === 'NEW' || cat === 'BLOCKED';
      });

      const tabCountEl1 = document.getElementById('tab-count-trusted');
      const tabCountEl2 = document.getElementById('tab-count-new');
      if (tabCountEl1) tabCountEl1.textContent = trustedQueue.length;
      if (tabCountEl2) tabCountEl2.textContent = newUsersQueue.length;

      const activeTransit = db.donations.filter(d => ['Accepted', 'Matched', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered to Animal Shelter'].includes(d.status));
      const delivered = db.donations.filter(d => d.status === 'Delivered' || d.status === 'Shelter Confirmed');
      const pendingReqs = db.requests.filter(r => r.status === 'Pending');
      const unreadNotifs = db.ngoNotifications.filter(n => !n.read);

      document.getElementById('ngo-stats').innerHTML = `
        <div class="stat-card"><div><div class="stat-label">Trusted/Regular Queue</div><div class="stat-value">${trustedQueue.length}</div><div class="stat-sub">Verified donors</div></div><div class="stat-icon">🛡️</div></div>
        <div class="stat-card"><div><div class="stat-label">New Users Queue</div><div class="stat-value">${newUsersQueue.length}</div><div class="stat-sub">Verify carefully</div></div><div class="stat-icon">⚠️</div></div>
        <div class="stat-card"><div><div class="stat-label">Active Pickups</div><div class="stat-value">${activeTransit.length}</div><div class="stat-sub">${pendingReqs.length} pending requests</div></div><div class="stat-icon">🚚</div></div>
        <div class="stat-card"><div><div class="stat-label">Delivered</div><div class="stat-value">${delivered.length}</div><div class="stat-sub">Confirmed receipts</div></div><div class="stat-icon">✅</div></div>
      `;

      const mapSlot = document.getElementById('ngo-demo-map-slot');
      if (mapSlot) {
        const areaName = user.area || user.city || 'Bengaluru';
        mapSlot.innerHTML = `
          <div class="card">
            <div class="card-header" style="margin-bottom:10px;">
              <div>
                <h2 class="card-title">🗺️ Map View (Demo) - NGOs near ${escapeHTML(areaName)} (${escapeHTML(user.pincode || '560001')})</h2>
                <p style="font-size:0.8rem; color:var(--text-secondary);">NGO gets funding from CSR and Donations, not from orphanages.</p>
              </div>
              <span class="badge badge-grey">Demo Map - City/Pincode Matching</span>
            </div>
            <div class="demo-map-card">
              <div class="demo-map-road" style="left:0; right:0; top:48%; height:14px;"></div>
              <div class="demo-map-road" style="top:0; bottom:0; left:42%; width:14px;"></div>
              <div class="demo-map-pin" style="top:34%; left:34%;">🛡️ ${escapeHTML(user.organizationName)}</div>
              <div class="demo-map-pin donor-pin" style="top:16%; left:62%;">🍲 Nearby Donor</div>
              <div class="demo-map-pin" style="bottom:18%; left:18%; background:#15803d;">🏠 Nearby Orphanage</div>
            </div>
          </div>
        `;
      }

      const notifSlot = document.getElementById('ngo-notifications-slot');
      if (unreadNotifs.length > 0) {
        notifSlot.innerHTML = `
          <div class="card" style="border-color: var(--green-500); background: var(--green-50);">
            <div class="card-header" style="margin-bottom:10px;">
              <h2 class="card-title">🔔 Smart Match Alerts (${unreadNotifs.length})</h2>
              <button type="button" class="btn btn-secondary btn-sm" id="mark-all-notifs-read">Mark All Read</button>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${unreadNotifs.map(n => `
                <div style="background:#fff; padding:10px 14px; border-radius:8px; border:1px solid var(--green-200); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <strong>${escapeHTML(n.message)}</strong>
                  <a href="matching.html?donId=${encodeURIComponent(n.donationId)}${viewSuffix}" class="btn btn-primary btn-sm">Open Matching &rarr;</a>
                </div>
              `).join('')}
            </div>
          </div>
        `;
        document.getElementById('mark-all-notifs-read').addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const freshDb = FoodWiseStorage.getDB();
          freshDb.ngoNotifications.forEach(x => { x.read = true; });
          FoodWiseStorage.saveDB(freshDb);
          render();
        });
      } else {
        notifSlot.innerHTML = '';
      }

      const waiting = activeTrustTab === 'trusted' ? trustedQueue : newUsersQueue;
      const listSlot = document.getElementById('ngo-available-list');
      if (waiting.length === 0) {
        listSlot.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">🍲</div>
            <h3>No Donations in "${activeTrustTab === 'trusted' ? 'Trusted / Regular' : 'New Users - Verify Carefully'}" Tab</h3>
          </div>
        `;
      } else {
        listSlot.innerHTML = `<div class="cards-grid">${waiting.map(don => {
          const prox = isSameCityOrPin(don, user);
          const { trust } = getDonorTrustForDonation(db, don);
          return `
            <div class="donation-card ${don.highlightedForMatch ? 'highlight-match' : ''}" style="${trust.category === 'NEW' ? 'border: 2px solid #eab308;' : ''}">
              <div class="donation-card-img-wrap">
                <img src="${escapeHTML(resolveAssetPath(don.imageData))}" alt="${escapeHTML(don.foodName)}" class="donation-card-img" loading="lazy">
                <span class="donation-card-category">${escapeHTML(don.category)}</span>
                ${don.pincode ? `<span class="donation-card-pin-badge">📮 ${escapeHTML(don.pincode)}</span>` : ''}
              </div>
              <div class="donation-card-body">
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  <span class="badge ${trust.badgeCls}">${trust.category} (${trust.trustScore} pts)</span>
                  ${don.addedByVolunteer ? `<span class="badge badge-purple">🙋 Added by Volunteer</span>` : ''}
                  ${prox.sameCity ? `<span class="badge badge-green">📍 Nearby</span>` : ''}
                </div>
                <div class="donation-card-top">
                  <h3 class="donation-card-title">${escapeHTML(don.foodName)}</h3>
                  ${renderStatusBadge(don.status)}
                </div>
                <div class="donation-meta">
                  <div>🏢 ${escapeHTML(don.venueName)}</div>
                  <div>📍 ${escapeHTML(don.city)} (${escapeHTML(don.pincode || '—')})</div>
                  <div>⚖️ <strong>${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings</strong></div>
                  <div>🧊 ${escapeHTML(don.storageInfo)}</div>
                </div>
                <div>
                  <span class="countdown-pill" data-countdown="${escapeHTML(don.pickupDeadline)}" data-status="${escapeHTML(don.status)}">⏱ Calculating...</span>
                </div>
                <div class="small-grey-disclaimer">AI is for reference. Final decision by Human Verification.</div>
                <div class="donation-card-actions">
                  <a href="tel:${escapeHTML(don.contact)}" class="btn btn-secondary btn-sm">📞 Call</a>
                  <button type="button" class="btn btn-outline-green btn-sm" data-verify-accept="${escapeHTML(don.id)}">✓ Call Check &amp; Accept</button>
                  <a href="matching.html?donId=${encodeURIComponent(don.id)}${viewSuffix}" class="btn btn-primary btn-sm">🔗 Match</a>
                  <button type="button" class="btn btn-outline-danger btn-sm" data-report-fake="${escapeHTML(don.id)}">🚩 Report Fake Donor</button>
                  <button type="button" class="btn btn-secondary btn-sm" data-mark-unsuitable="${escapeHTML(don.id)}">🚫 Unsuitable</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}</div>`;

        listSlot.querySelectorAll('[data-verify-accept]').forEach(b => {
          b.addEventListener('click', () => openVerifyModal(b.getAttribute('data-verify-accept'), null, user, render));
        });
        listSlot.querySelectorAll('[data-mark-unsuitable]').forEach(b => {
          b.addEventListener('click', () => markDonationUnsuitable(b.getAttribute('data-mark-unsuitable'), user, render));
        });
        listSlot.querySelectorAll('[data-report-fake]').forEach(b => {
          b.addEventListener('click', () => reportFakeDonor(b.getAttribute('data-report-fake'), user, render));
        });
      }

      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    document.querySelectorAll('[data-ngo-trust-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTrustTab = btn.getAttribute('data-ngo-trust-tab');
        document.querySelectorAll('[data-ngo-trust-tab]').forEach(b => b.classList.toggle('active', b === btn));
        render();
      });
    });

    if (nearbyOnlyEl) nearbyOnlyEl.addEventListener('change', render);
    render();
    startCountdownUpdater(render);
  }

  function initNGODonationsPage() {
    const user = requireAuth('ngo');
    if (!user) return;
    renderDashboardChrome(user, 'donations', 'All Food Donations');
    injectNGOModalsIfNeeded();

    const searchEl = document.getElementById('ngo-don-search');
    const catEl = document.getElementById('ngo-don-cat');
    const cityEl = document.getElementById('ngo-don-city');
    const statusEl = document.getElementById('ngo-don-status');
    const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

    function render() {
      const db = FoodWiseStorage.getDB();
      let list = [...db.donations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const cities = [...new Set(db.donations.map(d => d.city).filter(Boolean))];
      const prevCity = cityEl.value;
      cityEl.innerHTML = `<option value="">All Cities</option>` + cities.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
      if (cities.includes(prevCity)) cityEl.value = prevCity;

      const q = (searchEl.value || '').trim().toLowerCase();
      if (q) {
        list = list.filter(d =>
          d.foodName.toLowerCase().includes(q) ||
          (d.venueName || '').toLowerCase().includes(q) ||
          (d.pincode || '').includes(q) ||
          d.city.toLowerCase().includes(q)
        );
      }
      if (catEl.value) list = list.filter(d => d.category === catEl.value);
      if (cityEl.value) list = list.filter(d => d.city === cityEl.value);
      if (statusEl.value) list = list.filter(d => d.status === statusEl.value);

      const cardsSlot = document.getElementById('ngo-donations-cards');
      const tableSlot = document.getElementById('ngo-donations-table');

      if (list.length === 0) {
        cardsSlot.innerHTML = `<div class="empty-state"><h3>No Donations Match Filters</h3></div>`;
        tableSlot.innerHTML = '';
        return;
      }

      cardsSlot.innerHTML = `<div class="cards-grid">${list.map(don => {
        const canVerify = don.status === 'Available - Waiting for Receiver' || don.status === 'Donated to Animal Shelter';
        const { trust } = getDonorTrustForDonation(db, don);
        return `
          <div class="donation-card">
            <div class="donation-card-img-wrap">
              <img src="${escapeHTML(resolveAssetPath(don.imageData))}" alt="${escapeHTML(don.foodName)}" class="donation-card-img" loading="lazy">
              <span class="donation-card-category">${escapeHTML(don.category)}</span>
              ${don.pincode ? `<span class="donation-card-pin-badge">📮 ${escapeHTML(don.pincode)}</span>` : ''}
            </div>
            <div class="donation-card-body">
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <span class="badge ${trust.badgeCls}">${trust.category}</span>
                ${don.addedByVolunteer ? `<span class="badge badge-purple">🙋 Added by Volunteer</span>` : ''}
              </div>
              <div class="donation-card-top">
                <h3 class="donation-card-title">${escapeHTML(don.foodName)}</h3>
                ${renderStatusBadge(don.status)}
              </div>
              <div class="donation-meta">
                <div>🏢 ${escapeHTML(don.venueName)}</div>
                <div>📍 ${escapeHTML(don.city)}</div>
                <div>⚖️ ${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings</div>
                <div>🧊 ${escapeHTML(don.storageInfo)}</div>
              </div>
              <div class="donation-card-actions">
                <a href="tel:${escapeHTML(don.contact)}" class="btn btn-secondary btn-sm">📞 Call</a>
                <a href="../donation-details.html?id=${encodeURIComponent(don.id)}${viewSuffix}" class="btn btn-secondary btn-sm">Details</a>
                ${canVerify ? `
                  <button type="button" class="btn btn-outline-green btn-sm" data-verify-accept="${escapeHTML(don.id)}">✓ Accept</button>
                  <button type="button" class="btn btn-outline-danger btn-sm" data-report-fake="${escapeHTML(don.id)}">🚩 Fake</button>
                ` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('')}</div>`;

      tableSlot.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Food Item</th><th>Donor Trust</th><th>City / Pin</th><th>Kg &amp; Servings</th><th>Status</th><th>Receiver / Volunteer</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${list.map(don => {
                const { trust } = getDonorTrustForDonation(db, don);
                return `
                  <tr>
                    <td><strong>${escapeHTML(don.foodName)}</strong></td>
                    <td><span class="badge ${trust.badgeCls}">${trust.category}</span></td>
                    <td>${escapeHTML(don.city)} (${escapeHTML(don.pincode || '—')})</td>
                    <td><strong>${escapeHTML(don.quantityKg)} Kg</strong> (${escapeHTML(don.servings)} srv)</td>
                    <td>${renderStatusBadge(don.status)}</td>
                    <td>${escapeHTML(don.matchedReceiverName || 'Unmatched')} ${don.volunteerName ? '• ' + escapeHTML(don.volunteerName) : ''}</td>
                    <td><a href="../donation-details.html?id=${encodeURIComponent(don.id)}${viewSuffix}" class="btn btn-secondary btn-sm">View</a></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;

      cardsSlot.querySelectorAll('[data-verify-accept]').forEach(b => b.addEventListener('click', () => openVerifyModal(b.getAttribute('data-verify-accept'), null, user, render)));
      cardsSlot.querySelectorAll('[data-report-fake]').forEach(b => b.addEventListener('click', () => reportFakeDonor(b.getAttribute('data-report-fake'), user, render)));
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    [searchEl, catEl, cityEl, statusEl].forEach(el => { el.addEventListener('input', render); el.addEventListener('change', render); });
    render();
    startCountdownUpdater(render);
  }

  function initNGOReceiversPage() {
    const user = requireAuth('ngo');
    if (!user) return;
    renderDashboardChrome(user, 'receivers', 'Receivers & Animal Shelters');

    const searchEl = document.getElementById('ngo-rec-search');
    const statusEl = document.getElementById('ngo-rec-status');
    const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

    function render() {
      const db = FoodWiseStorage.getDB();
      const receivers = db.users.filter(u => u.role === 'receiver' && !u.blocked);
      let reqs = [...db.requests].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const q = (searchEl.value || '').trim().toLowerCase();
      const st = statusEl.value;

      const filteredReceivers = (q
        ? receivers.filter(r =>
            (r.organizationName || '').toLowerCase().includes(q) ||
            r.city.toLowerCase().includes(q) ||
            (r.pincode || '').includes(q) ||
            (r.organizationType || '').toLowerCase().includes(q)
          )
        : receivers).slice(0, 24);

      if (q) reqs = reqs.filter(r => (r.organizationName || '').toLowerCase().includes(q) || r.requiredFoodType.toLowerCase().includes(q) || r.city.toLowerCase().includes(q));
      if (st) reqs = reqs.filter(r => r.status === st);

      document.getElementById('ngo-receivers-list').innerHTML = `<div class="cards-grid">${filteredReceivers.map(rec => {
        const isAnimal = FoodWisePincode.isAnimalOrg(rec);
        return `
          <div class="card">
            <div class="card-header" style="margin-bottom:8px;">
              <h3 class="card-title">${escapeHTML(rec.organizationName)}</h3>
              <span class="badge ${isAnimal ? 'badge-animal' : 'badge-green'}">${escapeHTML(rec.organizationType)}</span>
            </div>
            <div style="font-size:0.84rem; color:var(--text-secondary);">
              <div>📞 <a href="tel:${escapeHTML(rec.phone)}">${escapeHTML(rec.phone)}</a></div>
              <div>👥 Capacity: <strong>${escapeHTML(rec.numberOfAnimals || rec.numberOfPeople)}</strong></div>
              <div>📍 ${escapeHTML(rec.city)} (${escapeHTML(rec.pincode)}) • ${escapeHTML(rec.taluk || '')}</div>
            </div>
          </div>
        `;
      }).join('')}</div>`;

      document.getElementById('ngo-requests-table').innerHTML = reqs.length === 0
        ? `<div class="empty-state"><h3>No Food Requests Match Filters</h3></div>`
        : `<div class="table-wrap"><table class="data-table"><thead><tr><th>Receiver</th><th>City / Pin</th><th>Food Type</th><th>Kg</th><th>Urgency</th><th>Status</th><th>Action</th></tr></thead><tbody>
            ${reqs.map(r => `<tr>
              <td><strong>${escapeHTML(r.organizationName)}</strong></td>
              <td>${escapeHTML(r.city)} (${escapeHTML(r.pincode || '—')})</td>
              <td>${escapeHTML(r.requiredFoodType)}</td>
              <td>${escapeHTML(r.quantityKg)} Kg</td>
              <td><span class="badge ${r.urgency === 'Urgent' ? 'badge-red' : 'badge-grey'}">${escapeHTML(r.urgency)}</span></td>
              <td>${renderStatusBadge(r.status)}</td>
              <td>${r.status === 'Pending' ? `<a href="matching.html" class="btn btn-primary btn-sm">Match</a>` : (r.matchedDonationId ? `<a href="../donation-details.html?id=${encodeURIComponent(r.matchedDonationId)}${viewSuffix}" class="btn btn-secondary btn-sm">View</a>` : '—')}</td>
            </tr>`).join('')}
          </tbody></table></div>`;
    }

    searchEl.addEventListener('input', render);
    statusEl.addEventListener('change', render);
    render();
  }

  function initNGOMatchingPage() {
    const user = requireAuth('ngo');
    if (!user) return;
    renderDashboardChrome(user, 'matching', 'Smart Donation & Receiver Matching');
    injectNGOModalsIfNeeded();

    const params = new URLSearchParams(window.location.search);
    let selectedDonId = params.get('donId') || null;

    function render() {
      const db = FoodWiseStorage.getDB();
      const matchableDons = db.donations.filter(
        d => d.status === 'Available - Waiting for Receiver' || (d.status === 'Accepted' && !d.matchedReceiverId)
      );
      if (!selectedDonId || !matchableDons.some(d => d.id === selectedDonId)) {
        selectedDonId = matchableDons[0] ? matchableDons[0].id : null;
      }

      const leftSlot = document.getElementById('matching-left-slot');
      const rightSlot = document.getElementById('matching-right-slot');

      if (matchableDons.length === 0) {
        leftSlot.innerHTML = `<div class="empty-state"><h3>No Unmatched Available Donations</h3></div>`;
        rightSlot.innerHTML = `<div class="empty-state"><h3>Pending Requests: ${db.requests.filter(r => r.status === 'Pending').length}</h3></div>`;
        return;
      }

      const selectedDon = matchableDons.find(d => d.id === selectedDonId);
      const { trust } = getDonorTrustForDonation(db, selectedDon);

      leftSlot.innerHTML = `
        <div class="card">
          <div class="card-header"><h2 class="card-title">1. Select Donation (${matchableDons.length})</h2></div>
          <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
            ${matchableDons.map(don => `
              <button type="button" data-select-don="${escapeHTML(don.id)}" class="btn ${don.id === selectedDonId ? 'btn-primary' : 'btn-secondary'}" style="justify-content:space-between; text-align:left; white-space:normal;">
                <span><strong>${escapeHTML(don.foodName)}</strong> (${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} srv • ${escapeHTML(don.city)})</span>
              </button>
            `).join('')}
          </div>
          <img src="${escapeHTML(resolveAssetPath(selectedDon.imageData))}" alt="${escapeHTML(selectedDon.foodName)}" style="width:100%; height:170px; object-fit:cover; border-radius:10px; margin-bottom:12px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
            <span class="badge ${trust.badgeCls}">${trust.category} Donor (${trust.trustScore} pts)</span>
            ${renderStatusBadge(selectedDon.status)}
          </div>
          <div class="spec-list">
            <div class="spec-item"><div class="spec-item-label">Quantity</div><div class="spec-item-value">${escapeHTML(selectedDon.quantityKg)} Kg (${escapeHTML(selectedDon.servings)} Servings)</div></div>
            <div class="spec-item"><div class="spec-item-label">City &amp; Pincode</div><div class="spec-item-value">${escapeHTML(selectedDon.city)} (${escapeHTML(selectedDon.pincode || '—')})</div></div>
          </div>
        </div>
      `;

      leftSlot.querySelectorAll('[data-select-don]').forEach(b => b.addEventListener('click', () => {
        selectedDonId = b.getAttribute('data-select-don');
        render();
      }));

      const pendingReqs = db.requests.filter(r => r.status === 'Pending');
      if (pendingReqs.length === 0) {
        rightSlot.innerHTML = `<div class="card"><div class="empty-state"><h3>No Pending Receiver Requests</h3></div></div>`;
      } else {
        const scored = pendingReqs.map(req => ({ req, match: computeMatchScore(selectedDon, req) })).sort((a, b) => b.match.score - a.match.score);
        rightSlot.innerHTML = `
          <div class="card">
            <div class="card-header"><h2 class="card-title">2. Matching Receiver Requests (${scored.length})</h2></div>
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${scored.map(({ req, match }) => `
                <div style="border:1px solid ${match.isStrongMatch ? 'var(--green-500)' : 'var(--border)'}; background:${match.isStrongMatch ? 'var(--green-50)' : '#fff'}; border-radius:12px; padding:14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
                    <strong>${escapeHTML(req.organizationName)}</strong>
                    <span class="match-score-badge">Match Score: ${match.score}%</span>
                  </div>
                  <div style="font-size:0.82rem; color:var(--text-secondary); margin-bottom:10px;">
                    Needs ${escapeHTML(req.requiredFoodType)} • ${escapeHTML(req.quantityKg)} Kg • ${escapeHTML(req.city)} (${escapeHTML(req.pincode || '—')})
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-match-pair="${escapeHTML(req.id)}">
                    ${selectedDon.humanVerified ? '🔗 Confirm Match' : '📞 Call Check & Match'}
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        rightSlot.querySelectorAll('[data-match-pair]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (isAdminViewOnly()) return;
            const reqId = btn.getAttribute('data-match-pair');
            if (!selectedDon.humanVerified) {
              openVerifyModal(selectedDon.id, reqId, user, render);
            } else {
              const freshDb = FoodWiseStorage.getDB();
              const don = freshDb.donations.find(d => d.id === selectedDon.id);
              const req = freshDb.requests.find(r => r.id === reqId);
              if (!don || !req) return;
              don.matchedRequestId = req.id;
              don.matchedReceiverId = req.receiverId;
              don.matchedReceiverName = req.organizationName;
              don.status = 'Matched';
              req.status = 'Matched';
              req.matchedDonationId = don.id;
              FoodWiseStorage.saveDB(freshDb);
              showToast('Matched!');
              render();
            }
          });
        });
      }
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    render();
    startCountdownUpdater(render);
  }

  function initNGOPickupTrackingPage() {
    const user = requireAuth('ngo');
    if (!user) return;
    renderDashboardChrome(user, 'pickup-tracking', 'Pickup & Delivery Tracking');
    const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

    function render() {
      const db = FoodWiseStorage.getDB();
      const tracked = db.donations.filter(d =>
        ['Matched', 'Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered', 'Donated to Animal Shelter', 'Delivered to Animal Shelter', 'Shelter Confirmed'].includes(d.status)
      ).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const container = document.getElementById('pickup-tracking-list');
      if (tracked.length === 0) {
        container.innerHTML = `<div class="empty-state"><h3>No Active Pickups Yet</h3><a href="matching.html" class="btn btn-primary">Go to Smart Matching</a></div>`;
        return;
      }

      container.innerHTML = tracked.map(don => {
        const isAnimal = don.donationTarget === 'animal';
        const { trust } = getDonorTrustForDonation(db, don);
        const canAssignVol = ['Accepted', 'Matched', 'Volunteer Assigned', 'Donated to Animal Shelter'].includes(don.status);
        const canPickUp = don.status === 'Volunteer Assigned';
        const canDispatchNext = don.status === 'Picked Up';
        const nextDispatchStatus = isAnimal ? 'Delivered to Animal Shelter' : 'Out for Delivery';
        const awaitingConfirm = don.status === 'Out for Delivery' || don.status === 'Delivered to Animal Shelter';
        const completed = don.status === 'Delivered' || don.status === 'Shelter Confirmed';

        return `
          <div class="card" style="margin-bottom:18px; ${isAnimal ? 'border-left: 5px solid #d97706;' : 'border-left: 5px solid #16a34a;'}">
            <div class="card-header">
              <div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                  <span class="badge ${isAnimal ? 'badge-animal' : 'badge-green'}">${isAnimal ? '🐄 Animal Shelter' : '🏠 Human Donation'}</span>
                  <span class="badge ${trust.badgeCls}">${trust.category} (${trust.trustScore} pts)</span>
                  ${don.volunteerType ? `<span class="badge badge-blue">🚴 ${escapeHTML(don.volunteerType)}</span>` : ''}
                  ${don.addedByVolunteer ? `<span class="badge badge-purple">🙋 Added by Volunteer</span>` : ''}
                </div>
                <h2 class="card-title">${escapeHTML(don.foodName)} <span style="font-weight:400; color:var(--text-muted);">(${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings)</span></h2>
                <div style="font-size:0.82rem; color:var(--text-secondary);">
                  From: <strong>${escapeHTML(don.venueName)}</strong> &rarr; To: <strong>${escapeHTML(don.matchedReceiverName || 'Pending Match')}</strong>
                </div>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                ${renderStatusBadge(don.status)}
                <a href="tel:${escapeHTML(don.contact)}" class="btn btn-secondary btn-sm">📞 Call Donor</a>
                <a href="../donation-details.html?id=${encodeURIComponent(don.id)}${viewSuffix}" class="btn btn-secondary btn-sm">Details</a>
              </div>
            </div>

            ${renderTimelineHTML(don.status, don.donationTarget)}

            <div style="display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; background:var(--bg-light); padding:12px 14px; border-radius:10px; border:1px solid var(--border);">
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <label style="font-size:0.84rem; font-weight:600;">Volunteer:</label>
                <select class="form-select" style="width:auto; min-width:210px;" data-vol-select="${escapeHTML(don.id)}" ${canAssignVol ? '' : 'disabled'}>
                  <option value="">-- Select Volunteer --</option>
                  ${FoodWiseStorage.VOLUNTEER_OPTIONS.map(v => `<option value="${escapeHTML(v)}" ${don.volunteerName === v ? 'selected' : ''}>${escapeHTML(getVolunteerOptionLabel(v))}</option>`).join('')}
                </select>
                ${canAssignVol ? `<button type="button" class="btn btn-outline-green btn-sm" data-assign-vol="${escapeHTML(don.id)}">Assign Volunteer</button>` : ''}
              </div>

              <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                ${canPickUp ? `
                  <input type="number" class="form-control" style="width:140px; min-height:40px;" placeholder="4-digit OTP" data-pickup-otp-input="${escapeHTML(don.id)}">
                  <button type="button" class="btn btn-primary btn-sm" data-verify-pickup-otp="${escapeHTML(don.id)}">🔑 Verify OTP &amp; Pick Up</button>
                  <button type="button" class="btn btn-outline-danger btn-sm" data-donor-missing="${escapeHTML(don.id)}">🚨 Donor Not Available (-50)</button>
                ` : ''}
                ${canDispatchNext ? `<button type="button" class="btn btn-primary btn-sm" data-step-status="${escapeHTML(nextDispatchStatus)}" data-don-id="${escapeHTML(don.id)}">🚚 Mark ${escapeHTML(nextDispatchStatus)}</button>` : ''}
                ${awaitingConfirm ? `<span class="badge badge-purple">⏳ Awaiting ${isAnimal ? 'Animal Shelter' : 'Receiver'} Confirmation</span>` : ''}
                ${completed ? `<span class="badge ${isAnimal ? 'badge-animal' : 'badge-green'}">✅ ${escapeHTML(don.status)}</span>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');

      container.querySelectorAll('[data-assign-vol]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const donId = btn.getAttribute('data-assign-vol');
          const sel = container.querySelector(`[data-vol-select="${donId}"]`);
          const volName = sel ? sel.value : '';
          if (!volName) { showPopup('Select a volunteer (Arjun, Priya, or Rohan).', 'Volunteer Required', 'error'); return; }
          const freshDb = FoodWiseStorage.getDB();
          const don = freshDb.donations.find(d => d.id === donId);
          if (!don) return;
          const volObj = freshDb.volunteers.find(x => x.name === volName);
          don.volunteerName = volName;
          don.volunteerType = volObj ? volObj.volunteerType : 'Free Volunteer';
          if (!don.pickupOtp) don.pickupOtp = String(1000 + Math.floor(Math.random() * 9000));
          don.status = 'Volunteer Assigned';
          don.statusHistory.push({
            status: 'Volunteer Assigned',
            timestamp: new Date().toISOString(),
            actor: user.fullName + ' (NGO)',
            note: `${don.volunteerType} ${volName} assigned; Pickup OTP: ${don.pickupOtp}`
          });
          FoodWiseStorage.saveDB(freshDb);
          showToast(`Assigned ${volName}! Pickup OTP: ${don.pickupOtp}`);
          render();
        });
      });

      // Pickup OTP Verification (Volunteer enters 4-digit OTP from donor)
      container.querySelectorAll('[data-verify-pickup-otp]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const donId = btn.getAttribute('data-verify-pickup-otp');
          const otpInput = container.querySelector(`[data-pickup-otp-input="${donId}"]`);
          const entered = String(otpInput ? otpInput.value : '').trim();
          const num = Number(entered);
          if (!entered || Number.isNaN(num) || num <= 0) {
            FoodWiseApp.flagInvalidField(otpInput, 'No Negative Values! Enter valid 4-digit positive Pickup OTP.', true);
            return;
          }
          const freshDb = FoodWiseStorage.getDB();
          const don = freshDb.donations.find(d => d.id === donId);
          if (!don) return;
          const expectedOtp = String(don.pickupOtp || '1234');
          if (entered !== expectedOtp) {
            FoodWiseApp.flagInvalidField(otpInput, `Wrong Pickup OTP! Ask donor for 4-digit OTP (Demo: ${expectedOtp}).`, true);
            return;
          }
          don.status = 'Picked Up';
          don.statusHistory.push({
            status: 'Picked Up',
            timestamp: new Date().toISOString(),
            actor: (don.volunteerName || user.fullName) + ' (Volunteer)',
            note: `Pickup OTP ${expectedOtp} verified at donor location; food collected`
          });
          FoodWiseStorage.saveDB(freshDb);
          showToast('Pickup OTP verified! Food marked Picked Up.');
          render();
        });
      });

      // Donor Not Available (-50 points, 2 fakes = Blocked)
      container.querySelectorAll('[data-donor-missing]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const donId = btn.getAttribute('data-donor-missing');
          if (!confirm('Donor not available at pickup? This deducts -50 Trust Score and records a fake pickup strike.')) return;
          const freshDb = FoodWiseStorage.getDB();
          const don = freshDb.donations.find(d => d.id === donId);
          if (!don) return;
          const res = applyTrustPenalty(freshDb, don.donorId, -50, true, 'Donor not available when volunteer arrived', don);
          freshDb.fakeReports = freshDb.fakeReports || [];
          freshDb.fakeReports.unshift({
            id: FoodWiseStorage.generateId('rep'),
            donationId: don.id,
            foodName: don.foodName,
            donorId: don.donorId,
            donorName: don.donorName,
            reportedBy: user.fullName + ' (Volunteer/NGO)',
            reason: 'Donor not available at pickup (-50 Trust)',
            blocked: res.blockedNow,
            createdAt: new Date().toISOString()
          });
          FoodWiseStorage.saveDB(freshDb);
          showPopup(
            `Pickup cancelled! ${res.donorName} received -50 Trust Score (Now: ${res.newScore}).${res.blockedNow ? ' Donor is now BLOCKED (2 fakes).' : ''}`,
            'Donor Unavailable',
            'warning'
          );
          render();
        });
      });

      container.querySelectorAll('[data-step-status]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const donId = btn.getAttribute('data-don-id');
          const nextStatus = btn.getAttribute('data-step-status');
          if (nextStatus === 'Delivered' || nextStatus === 'Shelter Confirmed') return;

          const freshDb = FoodWiseStorage.getDB();
          const don = freshDb.donations.find(d => d.id === donId);
          if (!don) return;
          if (!don.matchedReceiverId) {
            showPopup('Please match a receiver before dispatch.', 'Match Required', 'warning');
            return;
          }
          don.status = nextStatus;
          don.statusHistory.push({
            status: nextStatus,
            timestamp: new Date().toISOString(),
            actor: (don.volunteerName || user.fullName) + ' (Volunteer)',
            note: 'En route to ' + don.matchedReceiverName
          });
          FoodWiseStorage.saveDB(freshDb);
          showToast('Status updated to: ' + nextStatus);
          render();
        });
      });

      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    render();
  }

  global.FoodWiseNGO = {
    initNGODashboard,
    initNGODonationsPage,
    initNGOReceiversPage,
    initNGOMatchingPage,
    initNGOPickupTrackingPage,
    renderTimelineHTML
  };
})(window);
