/* ==========================================================================
   FoodWise — Donor Logic (1Kg=4 Servings, Words-Only, Positive-Only, New-User Limits, Camera)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    resolveAssetPath,
    formatDateTime,
    toLocalInputValue,
    renderStatusBadge,
    showToast,
    showPopup,
    flagInvalidField,
    validateWordsOnly,
    validatePositiveNumber,
    validatePhoneField,
    getUserTrustInfo,
    requireAuth,
    renderDashboardChrome,
    startCountdownUpdater,
    openModal,
    closeModal,
    setupModalCloseHandlers,
    readImageAsCompressedBase64,
    isAdminViewOnly,
    shareContent
  } = FoodWiseApp;

  function getDefaultCategoryImage(category) {
    switch (category) {
      case 'Bakery':
      case 'Fruits': return 'images/fresh-2.jpg';
      default: return 'images/fresh-1.jpg';
    }
  }

  function buildInterestSummary(don) {
    const interests = [];
    if (don.ngoName) interests.push('NGO: ' + don.ngoName);
    if (don.matchedReceiverName) interests.push('Matched: ' + don.matchedReceiverName);
    if (Array.isArray(don.interestedReceivers) && don.interestedReceivers.length > 0) {
      interests.push('Interested: ' + don.interestedReceivers.join(', '));
    }
    return interests.length === 0 ? 'Waiting for NGO / Receiver match' : interests.join(' • ');
  }

  function injectAnimalModalIfNeeded() {
    if (document.getElementById('animal-shelter-modal')) return;
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="modal-backdrop" id="animal-shelter-modal">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>🐄 Donate to Animal Shelter? (Zero Waste)</h3>
            <button type="button" class="modal-close" data-close-modal="animal-shelter-modal">&times;</button>
          </div>
          <div class="alert alert-warning" style="margin-bottom:12px;">
            <span>⚠️</span>
            <div><strong>Disclaimer:</strong> Donor must confirm food type. Shelter will do final check. Food is NEVER auto-sent to animal shelters.</div>
          </div>
          <form id="animal-shelter-form">
            <input type="hidden" id="animal-don-id">
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label" for="animal-condition-check">Food Condition &amp; Ingredients Check <span class="required">*</span></label>
              <select id="animal-condition-check" class="form-select" required>
                <option value="mild_veg">Veg Rice / Vegetables / Fruits / Bread / Roti (Slightly Old, No Fungus)</option>
                <option value="spicy_oily">Very Spicy / Oily / Chocolate / Onion-Garlic Heavy / Non-Veg with Bones</option>
                <option value="fungus_spoiled">Fungus Visible / Very Spoiled</option>
              </select>
            </div>
            <div id="animal-safety-feedback" style="margin-bottom:12px;"></div>
            <div class="form-group" id="animal-shelter-select-group" style="margin-bottom:12px;">
              <label class="form-label" for="animal-shelter-select">Select Nearby Animal Shelter (Sorted by Pincode) <span class="required">*</span></label>
              <select id="animal-shelter-select" class="form-select"></select>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" id="animal-compost-instead-btn">🌱 No, Compost / Dispose Safely</button>
              <button type="submit" class="btn btn-primary" id="animal-confirm-btn">✅ Yes, Donate to Animal Shelter</button>
            </div>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    setupModalCloseHandlers();
  }

  function openAnimalShelterModal(donId, user, onRefresh, draftDonationObj) {
    if (isAdminViewOnly()) {
      showPopup('Disabled in Admin View-Only Mode.', 'View Only', 'warning');
      return;
    }
    injectAnimalModalIfNeeded();
    const db = FoodWiseStorage.getDB();
    const don = draftDonationObj || db.donations.find(d => d.id === donId);
    if (!don) return;

    document.getElementById('animal-don-id').value = donId || '';
    const condEl = document.getElementById('animal-condition-check');
    const feedbackEl = document.getElementById('animal-safety-feedback');
    const selectGroup = document.getElementById('animal-shelter-select-group');
    const selectEl = document.getElementById('animal-shelter-select');
    const confirmBtn = document.getElementById('animal-confirm-btn');

    if (don.cameraCheck && (don.cameraCheck.look === 'Fungus' || don.cameraCheck.look === 'Fungus Visible' || don.cameraCheck.look === 'Spoiled')) {
      condEl.value = 'fungus_spoiled';
    } else if (don.category === 'Non-Veg') {
      condEl.value = 'spicy_oily';
    } else {
      condEl.value = 'mild_veg';
    }

    const pinInfo = {
      pincode: don.pincode || user.pincode || '560001',
      taluk: don.taluk || user.taluk || '',
      district: don.district || user.district || '',
      state: don.state || user.state || 'Karnataka'
    };
    const nearbyAnimals = FoodWisePincode.findNearbyReceivers(pinInfo, { category: 'animal', includeAll: true });

    selectEl.innerHTML = nearbyAnimals.map(({ org, match }) => `
      <option value="${escapeHTML(org.id)}">
        ${escapeHTML(org.organizationName)} (${escapeHTML(org.organizationType)} • ${escapeHTML(org.pincode)} • ${escapeHTML(match.label)})
      </option>
    `).join('');

    function evaluateAnimalSafety() {
      const v = condEl.value;
      if (v === 'fungus_spoiled') {
        feedbackEl.innerHTML = `<div class="alert alert-danger">🚫 <strong>Not Safe Even for Animals - Compost Only.</strong> Animal shelter donation is BLOCKED.</div>`;
        selectGroup.style.display = 'none';
        confirmBtn.disabled = true;
      } else if (v === 'spicy_oily') {
        feedbackEl.innerHTML = `<div class="alert alert-warning">⚠️ <strong>Not Recommended for Animals - Check with Shelter.</strong> Call the shelter before sending spicy, oily, chocolate, or bone items.</div>`;
        selectGroup.style.display = 'flex';
        confirmBtn.disabled = false;
      } else {
        feedbackEl.innerHTML = `<div class="alert alert-success">✅ <strong>ALLOW:</strong> Veg Rice / Vegetables / Fruits / Bread / Roti with no fungus is suitable for Animal Shelters.</div>`;
        selectGroup.style.display = 'flex';
        confirmBtn.disabled = false;
      }
    }

    condEl.onchange = evaluateAnimalSafety;
    evaluateAnimalSafety();

    document.getElementById('animal-compost-instead-btn').onclick = () => {
      if (draftDonationObj) {
        const freshDb = FoodWiseStorage.getDB();
        draftDonationObj.donationTarget = 'compost';
        draftDonationObj.status = 'Composted';
        draftDonationObj.statusHistory.push({
          status: 'Composted',
          timestamp: new Date().toISOString(),
          actor: user.fullName + ' (Donor)',
          note: 'Marked Compost / Dispose (Zero Waste)'
        });
        freshDb.donations.unshift(draftDonationObj);
        FoodWiseStorage.saveDB(freshDb);
        closeModal('animal-shelter-modal');
        showToast('Saved as Composted!');
        window.location.href = 'my-donations.html';
        return;
      }
      handleDonorAction(donId, 'compost', user, () => {
        closeModal('animal-shelter-modal');
        onRefresh();
      });
    };

    document.getElementById('animal-shelter-form').onsubmit = e => {
      e.preventDefault();
      if (condEl.value === 'fungus_spoiled') {
        showPopup('Not Safe Even for Animals - Compost Only.', 'Blocked', 'error');
        return;
      }
      const shelterId = selectEl.value;
      const freshDb = FoodWiseStorage.getDB();
      const shelter = freshDb.users.find(u => u.id === shelterId);
      if (!shelter) return;

      if (draftDonationObj) {
        draftDonationObj.donationTarget = 'animal';
        draftDonationObj.matchedReceiverId = shelter.id;
        draftDonationObj.matchedReceiverName = `${shelter.organizationName} (${shelter.organizationType})`;
        draftDonationObj.status = 'Donated to Animal Shelter';
        draftDonationObj.statusHistory.push({
          status: 'Donated to Animal Shelter',
          timestamp: new Date().toISOString(),
          actor: user.fullName + ' (Donor)',
          note: `Donor chose Animal Shelter (${shelter.organizationName}). Shelter will do final check.`
        });
        freshDb.donations.unshift(draftDonationObj);
        FoodWiseStorage.saveDB(freshDb);
        closeModal('animal-shelter-modal');
        showToast('Donated to Animal Shelter: ' + shelter.organizationName);
        window.location.href = 'my-donations.html';
        return;
      }

      const targetDon = freshDb.donations.find(d => d.id === donId);
      if (!targetDon) return;
      targetDon.donationTarget = 'animal';
      targetDon.matchedReceiverId = shelter.id;
      targetDon.matchedReceiverName = `${shelter.organizationName} (${shelter.organizationType})`;
      targetDon.status = 'Donated to Animal Shelter';
      targetDon.statusHistory.push({
        status: 'Donated to Animal Shelter',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (Donor)',
        note: `Donor explicitly chose Animal Shelter (${shelter.organizationName}). Shelter will do final check.`
      });
      FoodWiseStorage.saveDB(freshDb);
      closeModal('animal-shelter-modal');
      showToast('Donated to Animal Shelter: ' + shelter.organizationName);
      onRefresh();
    };

    openModal('animal-shelter-modal');
  }

  function renderDonationCard(don) {
    const isAvailable = don.status === 'Available - Waiting for Receiver';
    const isActionRequired = don.status === 'No Receiver Found - Donor Action Required';
    const isYellowCaution = don.cameraCheck && don.cameraCheck.status === 'YELLOW';
    const viewSuffix = isAdminViewOnly() ? '?viewAs=admin' : '';

    return `
      <div class="donation-card">
        <div class="donation-card-img-wrap">
          <img src="${escapeHTML(resolveAssetPath(don.imageData))}" alt="${escapeHTML(don.foodName)}" class="donation-card-img" loading="lazy">
          <span class="donation-card-category">${escapeHTML(don.category)}</span>
          ${don.pincode ? `<span class="donation-card-pin-badge">📮 ${escapeHTML(don.pincode)}</span>` : ''}
        </div>
        <div class="donation-card-body">
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            ${don.addedByVolunteer ? `<span class="badge badge-purple">🙋 Added by Volunteer</span>` : ''}
            ${don.pickupOtp ? `<span class="badge badge-blue">🔑 Pickup OTP: ${escapeHTML(don.pickupOtp)}</span>` : ''}
          </div>
          <div class="donation-card-top">
            <h3 class="donation-card-title">${escapeHTML(don.foodName)}</h3>
            ${renderStatusBadge(don.status)}
          </div>

          <div class="donation-meta">
            <div>⚖️ <strong>${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings</strong></div>
            <div>🕒 <strong>Prepared:</strong> ${escapeHTML(formatDateTime(don.prepTime))}</div>
            <div>📍 <strong>Pickup:</strong> ${escapeHTML(don.pickupAddress)}${don.pickupLandmark ? ' (' + escapeHTML(don.pickupLandmark) + ')' : ''}, ${escapeHTML(don.city)}</div>
            <div>📅 <strong>Expiry:</strong> ${escapeHTML(formatDateTime(don.pickupDeadline))}</div>
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
            <span class="countdown-pill" data-countdown="${escapeHTML(don.pickupDeadline)}" data-status="${escapeHTML(don.status)}">⏱ Calculating...</span>
            ${don.donorPetrolSupport ? `<span class="badge badge-green">⛽ Rs.50 Petrol</span>` : ''}
            ${don.liveLocationShared ? `<span class="badge badge-green">📡 Live Location Shared</span>` : don.liveLocationStopped ? `<span class="badge badge-grey">⏹️ Location sharing stopped</span>` : `<span class="badge badge-yellow">🔒 GPS Private until NGO Call</span>`}
          </div>

          ${don.status === 'Message Sent - Waiting NGO Call' ? `
            <div class="alert alert-warning" style="padding:10px; flex-direction:column; gap:8px;">
              <div style="font-weight:700; font-size:0.84rem;">📞 NGO is calling you for verification... Please pick up call</div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-primary btn-sm" data-card-call-accept="${escapeHTML(don.id)}">✅ Call Answered - NGO Accepted</button>
                <button type="button" class="btn btn-outline-danger btn-sm" data-card-call-reject="${escapeHTML(don.id)}">❌ Call Not Answered - Reject</button>
              </div>
            </div>
          ` : ''}

          ${don.donationTarget !== 'animal' && don.donationTarget !== 'compost' ? `
            <div class="ngo-live-tracker" aria-label="Rapido Delivery Progress">
              <div class="ngo-step-pill ${don.trackingStage >= 1 || ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered'].includes(don.status) ? 'done' : 'active'}">✅ Accepted</div>
              <div class="ngo-step-pill ${don.trackingStage >= 2 || ['Picked Up', 'Out for Delivery', 'Delivered'].includes(don.status) ? 'done' : don.trackingStage === 1 ? 'active' : ''}">🛵 Coming</div>
              <div class="ngo-step-pill ${don.trackingStage >= 2 || ['Picked Up', 'Out for Delivery', 'Delivered'].includes(don.status) ? 'done' : ''}">📦 Picked Up</div>
              <div class="ngo-step-pill ${don.trackingStage >= 4 || don.status === 'Delivered' ? 'done' : don.trackingStage === 3 || don.status === 'Out for Delivery' ? 'active' : ''}">🛣️ On The Way</div>
              <div class="ngo-step-pill ${don.trackingStage >= 4 || don.status === 'Delivered' ? 'done' : ''}">🏠 Delivered</div>
            </div>
          ` : ''}

          <div style="font-size: 0.78rem; color: var(--text-secondary); background: var(--bg-light); padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border);">
            <strong>Status Info:</strong> ${escapeHTML(buildInterestSummary(don))}
            ${don.ngoName ? `<br><strong>Dispatched NGO:</strong> ${escapeHTML(don.ngoName)} (${escapeHTML(don.ngoPhone || '—')})${don.volunteerName ? ` • Volunteer: ${escapeHTML(don.volunteerName)} (${escapeHTML(don.volunteerPhone || '—')})` : ''}` : ''}
          </div>

          <div class="small-grey-disclaimer">
            AI is for reference. Final decision by Human Verification.
          </div>

          ${isActionRequired ? `
            <div class="donor-action-panel">
              <div style="font-size: 0.84rem; font-weight: 700; color: #991b1b;">
                🚨 No Receiver Found — Food Remained With You. Choose Action:
              </div>
              <div class="donor-action-buttons">
                <button type="button" class="btn btn-primary btn-sm" data-action="extend2h" data-id="${escapeHTML(don.id)}">⏱ Extend Deadline by 2 hours</button>
                <button type="button" class="btn btn-warning btn-sm" data-action="animal-modal" data-id="${escapeHTML(don.id)}">🐄 Donate to Animal Shelter</button>
                <button type="button" class="btn btn-secondary btn-sm" data-action="compost" data-id="${escapeHTML(don.id)}">🌱 Compost / Safe Disposal</button>
              </div>
            </div>
          ` : ''}

          ${!isActionRequired && isYellowCaution && isAvailable ? `
            <div class="alert alert-warning" style="padding:10px;">
              <span>🐄</span>
              <div style="font-size:0.8rem;">
                <strong>Donate to Animal Shelter?</strong>
                <div style="margin-top:6px;">
                  <button type="button" class="btn btn-warning btn-sm" data-action="animal-modal" data-id="${escapeHTML(don.id)}">Yes, Donate to Animal Shelter</button>
                </div>
              </div>
            </div>
          ` : ''}

          <div class="donation-card-actions">
            <a href="../tracking.html?id=${encodeURIComponent(don.id)}${viewSuffix ? '&viewAs=admin' : ''}" class="btn btn-primary btn-sm">🛵 Live Track</a>
            <a href="../donation-details.html?id=${encodeURIComponent(don.id)}${viewSuffix ? '&viewAs=admin' : ''}" class="btn btn-secondary btn-sm">Details</a>
            <button type="button" class="btn btn-outline-green btn-sm" data-share-don="${escapeHTML(don.id)}">📤 Share</button>
            ${isAvailable && !don.donorPetrolSupport ? `
              <button type="button" class="btn btn-outline-green btn-sm" data-petrol-support="${escapeHTML(don.id)}">⛽ Pay Rs.50 Petrol</button>
            ` : ''}
            ${isAvailable ? `
              <a href="add-donation.html?edit=${encodeURIComponent(don.id)}${viewSuffix ? '&viewAs=admin' : ''}" class="btn btn-secondary btn-sm">✏️ Edit</a>
              <button type="button" class="btn btn-outline-danger btn-sm" data-action="cancel" data-id="${escapeHTML(don.id)}">✖ Cancel</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function handleDonorAction(donId, action, user, onRefresh) {
    if (isAdminViewOnly()) {
      showPopup('Disabled in Admin View-Only Mode.', 'View Only', 'warning');
      return;
    }
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donId && d.donorId === user.id);
    if (!don) return;

    if (action === 'cancel') {
      if (don.status !== 'Available - Waiting for Receiver') {
        showPopup('Only Available donations can be cancelled.', 'Error', 'error');
        return;
      }
      if (!confirm('Cancel this surplus food donation?')) return;
      don.status = 'Cancelled';
      don.statusHistory.push({
        status: 'Cancelled',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (Donor)',
        note: 'Cancelled by donor while still available'
      });
      FoodWiseStorage.saveDB(db);
      showToast('Donation cancelled.');
      onRefresh();
      return;
    }

    if (action === 'extend2h') {
      const newDeadline = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
      don.pickupDeadline = newDeadline;
      don.status = 'Available - Waiting for Receiver';
      don.statusHistory.push({
        status: 'Available - Waiting for Receiver',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (Donor)',
        note: 'Donor extended pickup deadline by 2 hours to ' + formatDateTime(newDeadline)
      });
      FoodWiseStorage.saveDB(db);
      showToast('Pickup deadline extended by 2 hours!');
      onRefresh();
      return;
    }

    if (action === 'animal-modal') {
      openAnimalShelterModal(donId, user, onRefresh);
      return;
    }

    if (action === 'compost') {
      don.donationTarget = 'compost';
      don.status = 'Composted';
      don.statusHistory.push({
        status: 'Composted',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (Donor)',
        note: 'Donor chose Compost / Safe Disposal (Zero Waste)'
      });
      FoodWiseStorage.saveDB(db);
      showToast('Marked as Composted!');
      onRefresh();
    }
  }

  function bindCardButtons(container, user, renderFn) {
    container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        handleDonorAction(btn.getAttribute('data-id'), btn.getAttribute('data-action'), user, renderFn);
      });
    });

    container.querySelectorAll('[data-petrol-support]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAdminViewOnly()) return;
        const donId = btn.getAttribute('data-petrol-support');
        const db = FoodWiseStorage.getDB();
        const don = db.donations.find(d => d.id === donId);
        if (!don) return;
        don.donorPetrolSupport = true;
        don.statusHistory.push({
          status: don.status,
          timestamp: new Date().toISOString(),
          actor: user.fullName + ' (Donor)',
          note: 'Donor opted to pay Rs.50 for delivery petrol (Optional)'
        });
        FoodWiseStorage.saveDB(db);
        showToast('Thank you! Rs.50 delivery petrol support recorded.');
        renderFn();
      });
    });

    container.querySelectorAll('[data-share-don]').forEach(btn => {
      btn.addEventListener('click', () => {
        const don = FoodWiseStorage.getDB().donations.find(d => d.id === btn.getAttribute('data-share-don'));
        if (!don) return;
        shareContent(
          `FoodWise Surplus Food: ${don.foodName}`,
          `${don.quantityKg} Kg (${don.servings} Servings) in ${don.city} (${don.pincode || ''}). Status: ${don.status}`
        );
      });
    });

    container.querySelectorAll('[data-card-call-accept]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAdminViewOnly()) return;
        const donId = btn.getAttribute('data-card-call-accept');
        const db = FoodWiseStorage.getDB();
        const don = db.donations.find(d => d.id === donId);
        if (!don) return;
        don.ngoCallStatus = 'Call Answered - NGO Accepted';
        don.callCheckPassed = true;
        don.humanVerified = true;
        don.liveLocationShared = true;
        don.liveLocationStopped = false;
        don.trackingStage = 1;
        don.leg1Progress = 0.08;
        don.status = 'Accepted';
        don.volunteerName = don.volunteerName || 'Arjun';
        don.volunteerPhone = don.volunteerPhone || '9811122001';
        don.statusHistory.push({
          status: 'Accepted',
          timestamp: new Date().toISOString(),
          actor: don.ngoName || 'NGO Verification Call',
          note: `✅ NGO Accepted after call. Live GPS shared with ${don.volunteerName}.`
        });
        const msg = (db.ngoMessages || []).find(m => m.donationId === don.id);
        if (msg) { msg.replyStatus = 'YES - Accepted (Call Verified)'; msg.repliedAt = new Date().toISOString(); }
        FoodWiseStorage.saveDB(db);
        showPopup('✅ NGO Accepted after call. Your live location is now shared with NGO volunteer for pickup.', 'Live Location Shared', 'success');
        renderFn();
      });
    });

    container.querySelectorAll('[data-card-call-reject]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAdminViewOnly()) return;
        const donId = btn.getAttribute('data-card-call-reject');
        const db = FoodWiseStorage.getDB();
        const don = db.donations.find(d => d.id === donId);
        if (!don) return;
        don.ngoCallStatus = 'Call Not Answered - Rejected';
        don.liveLocationShared = false;
        don.status = 'Call Not Answered - Rejected';
        don.statusHistory.push({
          status: 'Call Not Answered - Rejected',
          timestamp: new Date().toISOString(),
          actor: don.ngoName || 'NGO Verification Call',
          note: 'Call not answered — donation rejected. Live location NOT shared.'
        });
        const donorUser = db.users.find(u => u.id === don.donorId);
        if (donorUser) {
          donorUser.trustScore = Math.max(0, Number(donorUser.trustScore || 50) - 20);
          donorUser.fakeCount = Number(donorUser.fakeCount || 0) + 1;
        }
        const msg = (db.ngoMessages || []).find(m => m.donationId === don.id);
        if (msg) { msg.replyStatus = 'Rejected (Call Not Answered)'; msg.repliedAt = new Date().toISOString(); }
        FoodWiseStorage.saveDB(db);
        showPopup('Call Not Answered — Donation Rejected. Live location was NOT shared.', 'Rejected', 'error');
        renderFn();
      });
    });
  }

  function initDonorDashboard() {
    const user = requireAuth('donor');
    if (!user) return;
    renderDashboardChrome(user, 'dashboard', 'Donor My Page');

    const trust = getUserTrustInfo(user);
    const trustBanner = document.getElementById('donor-trust-banner');
    if (trustBanner) {
      trustBanner.innerHTML = `
        <div class="card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong>Donor Trust Tier:</strong>
            <span class="badge ${trust.badgeCls}" style="margin-left:6px;">${trust.category} (${trust.trustScore} Points)</span>
            <span style="font-size:0.82rem; color:var(--text-secondary); margin-left:8px;">Successful Deliveries: <strong>${trust.successCount}</strong></span>
          </div>
          ${trust.category === 'TRUSTED' ? `<span class="badge badge-green">🌿 Zero-Waste Bulk Donor • No Kg Limit</span>` : `<span class="badge badge-green">🌿 No Quantity Limit • 50kg+ Welcome</span>`}
        </div>
      `;
    }

    function render() {
      const db = FoodWiseStorage.getDB();
      const mine = isAdminViewOnly()
        ? db.donations
        : db.donations.filter(d => d.donorId === user.id);

      const availableCount = mine.filter(d => d.status === 'Available - Waiting for Receiver').length;
      const deliveredCount = mine.filter(d => d.status === 'Delivered' || d.status === 'Shelter Confirmed').length;
      const totalServings = mine.reduce((sum, d) => sum + Number(d.servings || 0), 0);
      const totalKg = mine.reduce((sum, d) => sum + Number(d.quantityKg || 0), 0);

      document.getElementById('donor-stats').innerHTML = `
        <div class="stat-card">
          <div><div class="stat-label">Donations</div><div class="stat-value">${mine.length}</div><div class="stat-sub">${totalKg} Kg = ${totalServings} Servings</div></div>
          <div class="stat-icon">🍱</div>
        </div>
        <div class="stat-card">
          <div><div class="stat-label">Waiting for Receiver</div><div class="stat-value">${availableCount}</div><div class="stat-sub">Stays with donor</div></div>
          <div class="stat-icon">⏳</div>
        </div>
        <div class="stat-card">
          <div><div class="stat-label">Delivered</div><div class="stat-value">${deliveredCount}</div><div class="stat-sub">+20 Trust Score each</div></div>
          <div class="stat-icon">✅</div>
        </div>
        <div class="stat-card">
          <div><div class="stat-label">Trust Score</div><div class="stat-value">${trust.trustScore}</div><div class="stat-sub">${trust.category} Tier</div></div>
          <div class="stat-icon">🛡️</div>
        </div>
      `;

      const container = document.getElementById('donor-recent-list');
      if (mine.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">🍲</div>
            <h3>No Donations Listed Yet</h3>
            <p>Add your surplus food and check freshness with Live Camera inside the donation form.</p>
            <a href="add-donation.html" class="btn btn-primary">+ Add Surplus Food</a>
          </div>
        `;
      } else {
        const sorted = [...mine].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        container.innerHTML = `<div class="cards-grid">${sorted.map(renderDonationCard).join('')}</div>`;
        bindCardButtons(container, user, render);
      }
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    render();
    startCountdownUpdater(render);
    window.addEventListener('fw-lang-changed', render);
  }

  function initMyDonationsPage() {
    const user = requireAuth('donor');
    if (!user) return;
    renderDashboardChrome(user, 'my-donations', 'My Donations');

    const searchInput = document.getElementById('donor-search');
    const catFilter = document.getElementById('donor-cat-filter');
    const statusFilter = document.getElementById('donor-status-filter');

    function render() {
      const db = FoodWiseStorage.getDB();
      let mine = isAdminViewOnly()
        ? [...db.donations]
        : db.donations.filter(d => d.donorId === user.id);

      const q = (searchInput.value || '').trim().toLowerCase();
      const cat = catFilter.value;
      const st = statusFilter.value;

      if (q) {
        mine = mine.filter(d =>
          d.foodName.toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          (d.pincode || '').includes(q) ||
          (d.venueName || '').toLowerCase().includes(q)
        );
      }
      if (cat) mine = mine.filter(d => d.category === cat);
      if (st) mine = mine.filter(d => d.status === st);

      mine.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const container = document.getElementById('my-donations-container');
      if (mine.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <h3>No Matching Donations Found</h3>
            <a href="add-donation.html" class="btn btn-primary">+ Add New Donation</a>
          </div>
        `;
      } else {
        container.innerHTML = `<div class="cards-grid">${mine.map(renderDonationCard).join('')}</div>`;
        bindCardButtons(container, user, render);
      }
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    [searchInput, catFilter, statusFilter].forEach(el => {
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });

    render();
    startCountdownUpdater(render);
    window.addEventListener('fw-lang-changed', render);
  }

  function initAddDonationPage() {
    const user = requireAuth('donor');
    if (!user) return;

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    renderDashboardChrome(user, 'add-donation', editId ? 'Edit Donation' : 'Donate Food');

    const trust = getUserTrustInfo(user);
    const limitBanner = document.getElementById('new-user-limit-banner');
    if (limitBanner) {
      const tr = (k, fb) => (global.FoodWiseI18n && global.FoodWiseI18n.t) ? global.FoodWiseI18n.t(k) : fb;
      limitBanner.innerHTML = `
        <div class="alert alert-success" style="flex-direction:column; gap:6px;">
          <div style="display:flex; justify-content:space-between; align-items:center; width:100%; flex-wrap:wrap; gap:8px;">
            <strong data-i18n="donor_rules_title">${escapeHTML(tr('donor_rules_title', '🌿 Donor Rules - No Waste'))}</strong>
            <span class="badge badge-green">${trust.category} • ${trust.trustScore} pts</span>
          </div>
          <div style="font-size:0.83rem; line-height:1.5;" data-i18n="donor_rules_body">
            ${escapeHTML(tr('donor_rules_body', 'No quantity limit (50kg+ allowed & bulk split across multiple orphanages) • Enter correct food details • Prepared before 5:00 PM • Keep phone ON for NGO verification call (live location shared only after accept) • Pack food ready & cancel early if unavailable • Verified via Pickup OTP, Receiver OTP & Trust Score.'))}
          </div>
        </div>
      `;
    }

    const locTag = document.getElementById('loc-photo-req-tag');
    if (locTag) {
      locTag.textContent = 'Optional';
      locTag.className = 'badge badge-green';
    }

    const db = FoodWiseStorage.getDB();
    let editingDon = null;
    if (editId) {
      editingDon = db.donations.find(d => d.id === editId && d.donorId === user.id);
      if (!editingDon || editingDon.status !== 'Available - Waiting for Receiver') {
        showPopup('Only Available donations can be edited.', 'Error', 'error');
        window.location.href = 'my-donations.html';
        return;
      }
    }

    const foodNameEl = document.getElementById('don-food-name');
    const categoryEl = document.getElementById('don-category');
    const presetEl = document.getElementById('don-serving-preset');
    const qtyEl = document.getElementById('don-qty');
    const servingsEl = document.getElementById('don-servings');
    const servingBannerText = document.getElementById('serving-live-text');
    const availTimeEl = document.getElementById('don-avail-time');
    const deadlineEl = document.getElementById('don-deadline');
    const kitchenPrepEl = document.getElementById('don-kitchen-prep-time');
    const prepFmtEl = document.getElementById('prep-formatted-display');
    const deadlineFmtEl = document.getElementById('deadline-formatted-display');
    const addressEl = document.getElementById('don-address');
    const landmarkEl = document.getElementById('don-landmark');
    const useGpsBtn = document.getElementById('btn-use-gps');
    const gpsStatusEl = document.getElementById('gps-coords-status');
    const pickupLatEl = document.getElementById('don-pickup-lat');
    const pickupLngEl = document.getElementById('don-pickup-lng');
    const citySelectEl = document.getElementById('don-city-select');
    const mobileQrBtn = document.getElementById('add-btn-mobile-qr');
    const mobileScanBanner = document.getElementById('mobile-scan-banner');
    const cityOtherEl = document.getElementById('don-city-other');
    const areaEl = document.getElementById('don-area');
    const pincodeEl = document.getElementById('don-pincode');
    const districtEl = document.getElementById('don-district');
    const stateEl = document.getElementById('don-state');
    const contactEl = document.getElementById('don-contact');
    const volBehalfChk = document.getElementById('don-volunteer-behalf-chk');
    const petrolChkEl = document.getElementById('don-petrol-chk');
    const notesEl = document.getElementById('don-notes');
    const nearbyPreviewEl = document.getElementById('don-nearby-preview');
    const goStep2Btn = document.getElementById('btn-go-step2');

    // Step 2 Camera elements
    const step2Section = document.getElementById('step2-camera-section');
    const videoEl = document.getElementById('add-cam-video');
    const camImgEl = document.getElementById('add-cam-img');
    const camPlaceholderEl = document.getElementById('add-cam-placeholder');
    const scanOverlayEl = document.getElementById('add-cam-scan-overlay');
    const scanLineEl = document.getElementById('add-cam-scan-line');
    const analyzingOverlayEl = document.getElementById('add-cam-analyzing');
    const camErrorEl = document.getElementById('add-cam-error');

    const openCamBtn = document.getElementById('add-btn-open-cam');
    const switchCamBtn = document.getElementById('add-btn-switch-cam');
    const captureBtn = document.getElementById('add-btn-capture');
    const retakeBtn = document.getElementById('add-btn-retake');
    const imageInput = document.getElementById('don-image-input');
    const locImageInput = document.getElementById('don-location-input');
    const locPreviewEl = document.getElementById('don-location-preview');

    const prepTimeEl = document.getElementById('don-prep-time');
    const storageEl = document.getElementById('don-storage');
    const smellEl = document.getElementById('don-smell');
    const lookEl = document.getElementById('don-look');
    const tasteEl = document.getElementById('don-taste');
    const analyzeBtn = document.getElementById('add-btn-analyze');
    const aiResultBox = document.getElementById('add-ai-result-box');
    const humanVerifyBox = document.getElementById('add-human-verify-box');
    const humanSafeChk = document.getElementById('don-human-safe-chk');
    const submitActionsRow = document.getElementById('add-submit-actions');
    const submitBtn = document.getElementById('don-submit-btn');
    const redAnimalBtn = document.getElementById('don-red-animal-btn');
    const redCompostBtn = document.getElementById('don-red-compost-btn');

    let mediaStream = null;
    let facingMode = 'environment';
    let currentImageData = '';
    let currentLocationImageData = '';
    let currentAiEvaluation = null;

    if (user.role === 'volunteer_helper') {
      volBehalfChk.checked = true;
    }

    // Live 1KG Serving Calculation
    function updateServingsCalculation() {
      const rawKg = String(qtyEl.value).trim();
      const kg = Number(rawKg);
      if (rawKg && (Number.isNaN(kg) || kg <= 0)) {
        flagInvalidField(qtyEl, 'No Negative Values! Only Positive Values Allowed. Example: 5', true);
        servingBannerText.textContent = 'Enter a positive KG value to calculate servings.';
        servingsEl.value = '';
        return false;
      }
      if (!rawKg) {
        servingBannerText.textContent = 'Enter KG to see servings.';
        return true;
      }
      const multiplier = Number(presetEl.value) || 4;
      const calcServings = Math.round(kg * multiplier);
      servingsEl.value = calcServings;
      const dishLabel = (foodNameEl.value.trim() || 'Food');
      servingBannerText.textContent = `${kg} Kg ${dishLabel} = ${calcServings} Servings - Can feed ${calcServings} people`;
      return true;
    }

    categoryEl.addEventListener('change', () => {
      if (categoryEl.value === 'Bakery' || categoryEl.value === 'Fruits') {
        presetEl.selectedIndex = 1; // 5x
      } else if (categoryEl.value === 'Packaged') {
        presetEl.selectedIndex = 2; // 8x raw rice/packaged
      } else {
        presetEl.selectedIndex = 0; // 4x
      }
      updateServingsCalculation();
    });

    qtyEl.addEventListener('input', updateServingsCalculation);
    qtyEl.addEventListener('change', updateServingsCalculation);
    presetEl.addEventListener('change', updateServingsCalculation);
    foodNameEl.addEventListener('input', updateServingsCalculation);

    servingsEl.addEventListener('change', () => {
      if (servingsEl.value) validatePositiveNumber(servingsEl, 'Servings', true);
    });

    function setCityValue(val) {
      if (FoodWiseStorage.MAJOR_CITIES.includes(val)) {
        citySelectEl.value = val;
        cityOtherEl.style.display = 'none';
      } else {
        citySelectEl.value = 'Other';
        cityOtherEl.style.display = 'block';
        cityOtherEl.value = val || '';
      }
    }

    function getCityValue() {
      return citySelectEl.value === 'Other' ? cityOtherEl.value.trim() : citySelectEl.value;
    }

    citySelectEl.addEventListener('change', () => {
      cityOtherEl.style.display = citySelectEl.value === 'Other' ? 'block' : 'none';
      refreshNearbyPreview();
    });

    async function refreshNearbyPreview() {
      const pin = pincodeEl.value.trim();
      const city = getCityValue();
      if (!/^[1-8][0-9]{5}$/.test(pin)) {
        nearbyPreviewEl.innerHTML = `<div class="form-hint">Enter any valid 6-digit Indian Pincode to preview Nearby Receivers &amp; NGOs.</div>`;
        return;
      }
      const info = await FoodWisePincode.lookupPincode(pin);
      if (!info.valid) {
        nearbyPreviewEl.innerHTML = `<div class="alert alert-danger">${escapeHTML(info.error)}</div>`;
        return;
      }
      if (!districtEl.value) districtEl.value = info.district;
      if (!stateEl.value) stateEl.value = info.state;
      if (!areaEl.value) areaEl.value = info.area.replace(/[^A-Za-z ]/g, ' ').trim();

      const nearbyReceivers = FoodWisePincode.findNearbyReceivers(info, { category: 'human', includeAll: false }).slice(0, 4);
      const nearbyNGOs = FoodWisePincode.findNearbyNGOs(info, city).slice(0, 3);

      nearbyPreviewEl.innerHTML = `
        <div class="card" style="background:var(--green-50); border-color:var(--green-200);">
          <div style="font-weight:700; margin-bottom:8px;">📍 Nearby Receivers &amp; NGOs for Pincode ${escapeHTML(info.pincode)} (${escapeHTML(info.district)}, ${escapeHTML(info.state)})</div>
          <div style="font-size:0.84rem; margin-bottom:8px;">
            <strong>Nearby NGOs:</strong>
            ${nearbyNGOs.map(n => `<span class="badge badge-blue" style="margin:2px;">${escapeHTML(n.ngo.organizationName)} (${escapeHTML(n.match.label)})</span>`).join('')}
          </div>
          <div style="font-size:0.84rem;">
            <strong>Nearby Receivers:</strong>
            ${nearbyReceivers.length === 0
              ? '<span>No exact local receiver yet — food will stay safely with you as "Waiting for Receiver".</span>'
              : nearbyReceivers.map(r => `<span class="badge ${r.match.badgeCls}" style="margin:2px;">${escapeHTML(r.org.organizationName)} (${escapeHTML(r.match.label)})</span>`).join('')
            }
          </div>
        </div>
      `;
    }

    pincodeEl.addEventListener('blur', refreshNearbyPreview);

    function stopCameraStream() {
      if (mediaStream) {
        mediaStream.getTracks().forEach(t => t.stop());
        mediaStream = null;
      }
    }

    async function startLiveCamera() {
      camErrorEl.style.display = 'none';
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        camErrorEl.style.display = 'flex';
        camErrorEl.textContent = 'Camera permission denied. Please Upload Photo.';
        return;
      }
      stopCameraStream();
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode }, audio: false });
        videoEl.srcObject = mediaStream;
        videoEl.style.display = 'block';
        camImgEl.style.display = 'none';
        camPlaceholderEl.style.display = 'none';
        scanOverlayEl.style.display = 'block';
        scanLineEl.style.display = 'block';
        captureBtn.disabled = false;
        switchCamBtn.disabled = false;
        retakeBtn.style.display = 'none';
      } catch (err) {
        camErrorEl.style.display = 'flex';
        camErrorEl.textContent = 'Camera permission denied. Please Upload Photo.';
      }
    }

    openCamBtn.addEventListener('click', startLiveCamera);
    switchCamBtn.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startLiveCamera();
    });

    captureBtn.addEventListener('click', () => {
      if (!videoEl.srcObject) return;
      const canvas = document.createElement('canvas');
      const w = videoEl.videoWidth || 640;
      const h = videoEl.videoHeight || 480;
      const scale = w > 720 ? 720 / w : 1;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      currentImageData = canvas.toDataURL('image/jpeg', 0.8);

      stopCameraStream();
      videoEl.style.display = 'none';
      camImgEl.src = currentImageData;
      camImgEl.style.display = 'block';
      scanOverlayEl.style.display = 'none';
      scanLineEl.style.display = 'none';
      captureBtn.disabled = true;
      retakeBtn.style.display = 'inline-flex';
      showToast('Food photo captured!');
    });

    retakeBtn.addEventListener('click', () => {
      currentImageData = '';
      startLiveCamera();
    });

    imageInput.addEventListener('change', function () {
      const file = this.files && this.files[0];
      if (!file) return;
      readImageAsCompressedBase64(file, base64 => {
        stopCameraStream();
        currentImageData = base64;
        videoEl.style.display = 'none';
        camPlaceholderEl.style.display = 'none';
        camImgEl.src = base64;
        camImgEl.style.display = 'block';
        scanOverlayEl.style.display = 'none';
        scanLineEl.style.display = 'none';
        retakeBtn.style.display = 'inline-flex';
        camErrorEl.style.display = 'none';
        showToast('Food photo uploaded!');
      });
    });

    locImageInput.addEventListener('change', function () {
      const file = this.files && this.files[0];
      if (!file) return;
      readImageAsCompressedBase64(file, base64 => {
        currentLocationImageData = base64;
        locPreviewEl.src = base64;
        locPreviewEl.style.display = 'block';
        showToast('Location photo attached!');
      });
    });

    async function runStep2PixelAnalysis() {
      const prepIso = new Date(prepTimeEl.value).toISOString();
      const hoursElapsed = Math.max(0, (Date.now() - new Date(prepTimeEl.value).getTime()) / 3600000);
      const storage = storageEl.value;
      const smell = smellEl.value;
      const look = lookEl.value;
      const taste = tasteEl.value;

      const px = await global.FoodWiseAnalyzer.analyzeImageSource(currentImageData);
      const r = px.reasons;
      const score = px.score;
      const humanUnsafe = (look === 'Fungus' || look === 'Spoiled' || smell === 'Bad Smell' || taste === 'Sour');
      const suitableBool = px.suitable && !humanUnsafe;
      const status = (!suitableBool && px.status === 'GREEN') ? 'RED' : px.status;
      const label = suitableBool
        ? px.label
        : (humanUnsafe ? 'HUMAN CHECK UNSAFE — DIVERT' : px.label);
      const decision = suitableBool
        ? `Suitable for Orphan: Yes (Score ${score}/100 - ${px.rank}). Pending Human Verification.`
        : `Suitable for Orphan: No (Score ${score}/100, Mould ${r.mouldSpots}/30). Divert to Animal Shelter / Compost.`;

      return {
        status,
        label,
        headline: label,
        rank: px.rank,
        suitable: suitableBool,
        reasons: r,
        reasonSummary: px.reasonSummary,
        decision,
        confidence: score,
        score,
        prepTime: prepIso,
        hoursElapsed: hoursElapsed.toFixed(1),
        storage,
        smell,
        look,
        taste,
        imageData: currentImageData,
        checkedAt: new Date().toISOString()
      };
    }

    function renderStep2Result(res) {
      currentAiEvaluation = res;
      const score = Number(res.score != null ? res.score : res.confidence);
      const r = res.reasons || { colourFreshness: 0, mouldSpots: 0, brightness: 0, textureDryness: 0 };
      const isSuitable = typeof res.suitable === 'boolean' ? res.suitable : (res.status !== 'RED' && score >= 70 && r.mouldSpots >= 18);
      const isRed = res.status === 'RED' || !isSuitable;
      const badgeCls = res.status === 'GREEN' && isSuitable ? 'badge-green' : res.status === 'YELLOW' ? 'badge-yellow' : 'badge-red';
      const boxBorder = res.status === 'GREEN' && isSuitable ? '#16a34a' : res.status === 'YELLOW' ? '#eab308' : '#dc2626';
      const boxBg = res.status === 'GREEN' && isSuitable ? '#f0fdf4' : res.status === 'YELLOW' ? '#fffbeb' : '#fef2f2';

      aiResultBox.innerHTML = `
        <div class="card" style="border:2px solid ${boxBorder}; background:${boxBg};">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
            <div>
              <span class="badge ${badgeCls}" style="font-size:0.86rem; padding:6px 12px;">${escapeHTML(res.status)} = ${escapeHTML(res.label)}</span>
              <h3 style="margin-top:8px; font-size:1.06rem;">Pixel Freshness Score: ${score}/100 (${escapeHTML(res.rank || res.label)}) &bull; Suitable for Orphan: ${isSuitable ? 'Yes' : 'No'}</h3>
              <p style="font-size:0.88rem; margin-top:4px; color:var(--text-secondary);">${escapeHTML(res.decision)}</p>
            </div>
          </div>
          <div class="breakdown-grid" style="margin-bottom:12px;">
            <div class="breakdown-item"><div style="font-size:0.72rem; color:var(--text-muted);">COLOUR FRESHNESS</div><strong>${r.colourFreshness}/30</strong></div>
            <div class="breakdown-item"><div style="font-size:0.72rem; color:var(--text-muted);">MOULD SPOTS</div><strong>${r.mouldSpots}/30</strong></div>
            <div class="breakdown-item"><div style="font-size:0.72rem; color:var(--text-muted);">BRIGHTNESS</div><strong>${r.brightness}/20</strong></div>
            <div class="breakdown-item"><div style="font-size:0.72rem; color:var(--text-muted);">TEXTURE / DRYNESS</div><strong>${r.textureDryness}/20</strong></div>
          </div>
          <div style="font-size:0.82rem; font-weight:600; color:var(--text-secondary); margin-bottom:8px;">
            Total = ${r.colourFreshness} + ${r.mouldSpots} + ${r.brightness} + ${r.textureDryness} = ${score}/100
          </div>
          <div class="small-grey-disclaimer">
            Measured from actual captured photo pixels (browser Canvas). Final decision by Human Verification.
          </div>
        </div>
      `;

      humanVerifyBox.style.display = 'block';
      humanSafeChk.checked = false;
      submitActionsRow.style.display = 'flex';

      if (isRed) {
        submitBtn.disabled = true;
        submitBtn.style.display = 'none';
        redAnimalBtn.style.display = 'inline-flex';
        redCompostBtn.style.display = 'inline-flex';
      } else {
        submitBtn.style.display = 'inline-flex';
        submitBtn.disabled = true;
        redAnimalBtn.style.display = 'none';
        redCompostBtn.style.display = 'none';
      }
    }

    humanSafeChk.addEventListener('change', () => {
      if (!currentAiEvaluation || !currentAiEvaluation.suitable || currentAiEvaluation.status === 'RED') {
        submitBtn.disabled = true;
        return;
      }
      submitBtn.disabled = !humanSafeChk.checked;
    });

    analyzeBtn.addEventListener('click', () => {
      if (!prepTimeEl.value) {
        showPopup('Please enter Preparation Time.', 'Validation Error', 'error');
        return;
      }
      if (!currentImageData) {
        showPopup('Please capture or upload a real food photo first.', 'Photo Required', 'warning');
        return;
      }
      analyzingOverlayEl.classList.add('active');
      analyzeBtn.disabled = true;
      setTimeout(async () => {
        try {
          const result = await runStep2PixelAnalysis();
          renderStep2Result(result);
        } catch (err) {
          showPopup(err.message || 'Could not analyse photo pixels.', 'Analysis Error', 'error');
        } finally {
          analyzingOverlayEl.classList.remove('active');
          analyzeBtn.disabled = false;
        }
      }, 900);
    });

    function validateTimeRules() {
      const prepVal = kitchenPrepEl.value || prepTimeEl.value;
      if (!prepVal) {
        return flagInvalidField(kitchenPrepEl, 'Please enter Food Prepared Time.', false);
      }
      const prepDate = new Date(prepVal);
      if (Number.isNaN(prepDate.getTime())) {
        return flagInvalidField(kitchenPrepEl, 'Please enter a valid Food Prepared Time.', false);
      }
      const prepMins = prepDate.getHours() * 60 + prepDate.getMinutes();
      if (prepMins > 17 * 60) {
        return flagInvalidField(
          kitchenPrepEl,
          'Food Prepared Time should be before 5:00 PM only. After 5 PM donation not accepted for human food.',
          false
        );
      }

      if (!availTimeEl.value) {
        return flagInvalidField(availTimeEl, 'Please enter Available Time.', false);
      }
      const availDate = new Date(availTimeEl.value);
      if (Number.isNaN(availDate.getTime())) {
        return flagInvalidField(availTimeEl, 'Please enter a valid Available Time.', false);
      }

      if (!deadlineEl.value) {
        return flagInvalidField(deadlineEl, 'Please enter Expiry / Pickup Deadline.', false);
      }
      const deadlineDate = new Date(deadlineEl.value);
      if (Number.isNaN(deadlineDate.getTime())) {
        return flagInvalidField(deadlineEl, 'Please enter a valid Expiry / Pickup Deadline.', false);
      }
      if (deadlineDate.getTime() <= Date.now()) {
        return flagInvalidField(
          deadlineEl,
          'Pickup deadline must be a future time within 4 hours.',
          false
        );
      }
      const maxDeadlineMs = availDate.getTime() + 4 * 60 * 60 * 1000;
      if (deadlineDate.getTime() > maxDeadlineMs) {
        return flagInvalidField(
          deadlineEl,
          'Pickup deadline cannot be more than 4 hours. Food safety issue.',
          false
        );
      }
      return true;
    }

    function validateStep1Fields() {
      if (!validateWordsOnly(foodNameEl, 'Food Name', 'Veg Biryani')) return false;
      if (!validatePositiveNumber(qtyEl, 'Quantity (Kg)', false)) return false;
      if (!validatePositiveNumber(servingsEl, 'Servings', true)) return false;
      if (!validateTimeRules()) return false;
      if (!addressEl.value.trim()) {
        return flagInvalidField(addressEl, 'Please enter Pickup Address (where donor is now).', false);
      }
      if (!landmarkEl.value.trim()) {
        return flagInvalidField(landmarkEl, 'Please enter a nearby Landmark for volunteer pickup.', false);
      }
      if (!validatePositiveNumber(pincodeEl, 'Pincode', true)) return false;
      if (!validateWordsOnly(areaEl, 'Village / Area', 'Yelahanka')) return false;
      if (citySelectEl.value === 'Other' && !validateWordsOnly(cityOtherEl, 'City / Village', 'Halebidu')) return false;
      const cleanPhone = validatePhoneField(contactEl);
      if (!cleanPhone) return false;

      // No quantity or daily donation limits (50kg+ allowed — scam prevention uses OTP & post-delivery Trust Score)
      return true;
    }

    goStep2Btn.addEventListener('click', () => {
      if (!validateStep1Fields()) return;
      step2Section.style.display = 'block';
      step2Section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    async function buildDonationPayload() {
      const category = categoryEl.value;
      const city = getCityValue();
      const pincode = pincodeEl.value.trim();
      const pinInfo = await FoodWisePincode.lookupPincode(pincode);
      const finalImg = currentImageData || getDefaultCategoryImage(category);
      const evalRes = currentAiEvaluation;
      const finalAi = evalRes
        ? `Pixel Freshness Score: ${evalRes.score != null ? evalRes.score : evalRes.confidence}/100 (${evalRes.rank || evalRes.label})${evalRes.reasonSummary ? ' | ' + evalRes.reasonSummary : ''}`
        : `Human Checked Donation (No automated pixel scan attached)`;

      const pickupOtp = editingDon && editingDon.pickupOtp
        ? editingDon.pickupOtp
        : String(1000 + Math.floor(Math.random() * 9000));

      const prepValueIso = kitchenPrepEl.value ? new Date(kitchenPrepEl.value).toISOString() : new Date(prepTimeEl.value).toISOString();
      return {
        id: editingDon ? editingDon.id : FoodWiseStorage.generateId('don'),
        donorId: user.id,
        donorName: user.fullName,
        venueName: user.organizationName || user.fullName,
        foodName: foodNameEl.value.trim(),
        category,
        servingPreset: presetEl.options[presetEl.selectedIndex].getAttribute('data-label'),
        quantityKg: Number(qtyEl.value),
        servings: Number(servingsEl.value),
        prepTime: prepValueIso,
        availableTime: new Date(availTimeEl.value).toISOString(),
        pickupDeadline: new Date(deadlineEl.value).toISOString(),
        storageInfo: storageEl.value,
        pickupAddress: addressEl.value.trim(),
        pickupLandmark: landmarkEl.value.trim(),
        pickupSameAsKitchen: Boolean(sameAsKitchenChk.checked),
        pickupLat: Number(pickupLatEl.value) || 13.1007,
        pickupLng: Number(pickupLngEl.value) || 77.5963,
        area: areaEl.value.trim() || (pinInfo.valid ? pinInfo.area : city),
        city,
        pincode,
        taluk: (pinInfo.valid && pinInfo.taluk) ? pinInfo.taluk : '',
        district: districtEl.value.trim() || (pinInfo.valid ? pinInfo.district : city),
        state: stateEl.value.trim() || (pinInfo.valid ? pinInfo.state : 'Karnataka'),
        contact: contactEl.value.trim(),
        imageData: finalImg,
        locationImageData: currentLocationImageData || 'images/donor.jpg',
        aiPreview: finalAi,
        cameraCheck: evalRes ? { ...evalRes, donorConfirmedSafe: humanSafeChk.checked } : null,
        notes: notesEl.value.trim(),
        donationTarget: 'human',
        donorPetrolSupport: petrolChkEl.checked,
        addedByVolunteer: volBehalfChk.checked || user.role === 'volunteer_helper',
        pickupOtp,
        deliveryOtp: '5678',
        callCheckPassed: false,
        ngoCallStatus: 'Waiting for NGO Call',
        liveLocationShared: false,
        liveLocationStopped: false,
        trackingStage: 0,
        status: 'Message Sent - Waiting NGO Call',
        humanVerified: false,
        ngoId: null,
        ngoName: null,
        matchedRequestId: null,
        matchedReceiverId: null,
        matchedReceiverName: null,
        volunteerName: null,
        volunteerType: null,
        receiverConfirmed: false,
        interestedReceivers: [],
        highlightedForMatch: false,
        statusHistory: editingDon ? editingDon.statusHistory : [
          {
            status: 'Message Sent - Waiting NGO Call',
            timestamp: new Date().toISOString(),
            actor: user.fullName + (volBehalfChk.checked ? ' (Added by Volunteer)' : ' (Donor)'),
            note: `${Number(qtyEl.value)} Kg ${foodNameEl.value.trim()} = ${Number(servingsEl.value)} Servings posted (Live location private pending NGO call); Pickup OTP ${pickupOtp}`
          }
        ],
        createdAt: editingDon ? editingDon.createdAt : new Date().toISOString()
      };
    }

    submitBtn.addEventListener('click', async () => {
      if (isAdminViewOnly()) {
        showPopup('Disabled in Admin View-Only Mode.', 'View Only', 'warning');
        return;
      }
      if (!validateStep1Fields()) return;
      if (!humanSafeChk.checked) {
        showPopup('Please tick: "I have personally checked this food and it is safe."', 'Human Verification Required', 'error');
        return;
      }
      if (currentAiEvaluation && currentAiEvaluation.status === 'RED') {
        showPopup('RED result food cannot be donated to humans.', 'Safety Block', 'error');
        return;
      }

      const payload = await buildDonationPayload();
      const currentDb = FoodWiseStorage.getDB();

      if (editingDon) {
        const idx = currentDb.donations.findIndex(d => d.id === editingDon.id);
        if (idx !== -1) {
          currentDb.donations[idx] = payload;
          FoodWiseStorage.saveDB(currentDb);
          showToast('Donation Updated Successfully!');
          window.location.href = 'my-donations.html';
          return;
        }
      }

      currentDb.donations.unshift(payload);
      FoodWiseStorage.saveDB(currentDb);
      FoodWiseStorage.clearCameraDraft();
      showToast('Donation Submitted! Pickup OTP: ' + payload.pickupOtp);

      const nearbyNGOs = FoodWisePincode.findNearbyNGOs(
        { pincode: payload.pincode, taluk: payload.taluk, district: payload.district, state: payload.state },
        payload.city
      );
      const nearbyRecs = FoodWisePincode.findNearbyReceivers(
        { pincode: payload.pincode, taluk: payload.taluk, district: payload.district, state: payload.state },
        { category: 'human', includeAll: false }
      ).slice(0, 4);

      const postBodyEl = document.getElementById('post-submit-nearby-body');

      function dispatchAutomatedNgoAlert(ngoIdx) {
        const ngoList = nearbyNGOs.length > 0 ? nearbyNGOs : [{
          ngo: { id: 'ngo_1', organizationName: 'FeedForward Bengaluru NGO', phone: '9980088990', area: payload.area || 'Local', pincode: payload.pincode }
        }];
        const targetEntry = ngoList[ngoIdx % ngoList.length];
        const ngo = targetEntry.ngo;
        const freshDb = FoodWiseStorage.getDB();
        const vols = freshDb.volunteers && freshDb.volunteers.length > 0 ? freshDb.volunteers : [{ name: 'Arjun', phone: '9811122001' }];
        const vol = vols[ngoIdx % vols.length];
        const matchedRec = nearbyRecs[0] ? nearbyRecs[0].org : null;
        const isBulkSplit = Number(payload.quantityKg) >= 20 && nearbyRecs.length > 1;
        const splitNames = isBulkSplit ? nearbyRecs.slice(0, 3).map(r => r.org.organizationName) : [];

        const deadlineClock = new Date(payload.pickupDeadline).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
        const smsText = `New Food Donation! ${payload.quantityKg}kg ${payload.foodName} (${payload.servings} servings)${isBulkSplit ? ' [Bulk Split to ' + splitNames.join(', ') + ']' : ''}, ${payload.area || payload.city} ${payload.pincode}, Donor: ${payload.donorName}, Pickup before ${deadlineClock}. Reply YES after call.`;
        const msgId = FoodWiseStorage.generateId('msg');

        const donRef = freshDb.donations.find(d => d.id === payload.id);
        if (donRef) {
          donRef.status = 'Message Sent - Waiting NGO Call';
          donRef.ngoId = ngo.id;
          donRef.ngoName = ngo.organizationName;
          donRef.ngoPhone = ngo.phone;
          donRef.volunteerName = vol.name;
          donRef.volunteerPhone = vol.phone;
          donRef.liveLocationShared = false;
          donRef.trackingStage = 0;
          if (matchedRec) {
            donRef.matchedReceiverId = matchedRec.id;
            donRef.matchedReceiverName = isBulkSplit ? splitNames.join(' + ') : matchedRec.organizationName;
          }
          donRef.statusHistory.push({
            status: 'Message Sent - Waiting NGO Call',
            timestamp: new Date().toISOString(),
            actor: 'FoodWise Auto-Dispatch',
            note: `Message sent to ${ngo.organizationName} (${ngo.phone}). Waiting for NGO verification call before sharing live GPS.`
          });
        }

        if (!Array.isArray(freshDb.ngoMessages)) freshDb.ngoMessages = [];
        freshDb.ngoMessages.unshift({
          id: msgId,
          donationId: payload.id,
          foodName: payload.foodName,
          quantityKg: payload.quantityKg,
          servings: payload.servings,
          pincode: payload.pincode,
          area: payload.area || payload.city,
          donorName: payload.donorName,
          ngoId: ngo.id,
          ngoName: ngo.organizationName,
          ngoPhone: ngo.phone,
          messageText: smsText,
          replyStatus: '📞 Calling Donor...',
          volunteerName: vol.name,
          volunteerPhone: vol.phone,
          pickupOtp: payload.pickupOtp,
          escalated: ngoIdx > 0,
          sentAt: new Date().toISOString(),
          repliedAt: null
        });
        FoodWiseStorage.saveDB(freshDb);

        if (FoodWiseApp.showSmsAlertPopup) {
          FoodWiseApp.showSmsAlertPopup(
            `📩 FoodWise Auto-Alert to ${ngo.organizationName}`,
            `📩 Message sent to ${ngo.organizationName}, ${ngo.phone}. Live location stays private until NGO calls & accepts.`
          );
        }

        const hasNext = ngoIdx + 1 < ngoList.length;
        postBodyEl.innerHTML = `
          <div class="alert alert-warning" style="margin-bottom:12px;">
            <span>📞</span>
            <div>
              <strong>📞 NGO is calling you for verification... Please pick up call</strong><br>
              <span style="font-size:0.82rem;">🔒 Privacy Protection: Your live GPS location is <strong>NOT shared</strong> until NGO calls &amp; accepts.</span>
              ${isBulkSplit ? `<br><span style="font-size:0.82rem; color:#15803d;"><strong>🍱 Bulk Food Split:</strong> Sharing ${payload.quantityKg}kg across ${escapeHTML(splitNames.join(', '))}</span>` : ''}
            </div>
          </div>

          <div class="ngo-live-tracker" id="modal-live-tracker">
            <div class="ngo-step-pill done">✅ Submitted</div>
            <div class="ngo-step-pill done">📩 Sent to NGO</div>
            <div class="ngo-step-pill active" id="m-step-call">📞 NGO Calling</div>
            <div class="ngo-step-pill" id="m-step-accept">📡 GPS Shared</div>
            <div class="ngo-step-pill" id="m-step-vol">🛵 Rapido Track</div>
          </div>

          <div class="wa-proof-card" style="margin-bottom:14px;">
            <div class="wa-header">
              <span>💬 Auto-Dispatch to ${escapeHTML(ngo.organizationName)}</span>
              <span>📞 ${escapeHTML(ngo.phone)}</span>
            </div>
            <div class="wa-bubble-out">${escapeHTML(smsText)}</div>
            <div class="wa-bubble-in" id="wa-ngo-reply-box">
              📞 <strong>${escapeHTML(ngo.organizationName)}</strong> is calling <strong>+91 ${escapeHTML(payload.contact)}</strong> for verification...
            </div>
            <div id="call-sim-buttons" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
              <button type="button" id="btn-call-answered" class="btn btn-primary btn-sm">✅ Call Answered - NGO Accepted</button>
              <button type="button" id="btn-call-rejected" class="btn btn-outline-danger btn-sm">❌ Call Not Answered - Reject</button>
              ${hasNext ? `<button type="button" id="btn-escalate-next-ngo" class="btn btn-warning btn-sm">Next Nearest NGO &rarr;</button>` : ''}
            </div>
          </div>

          <div id="track-now-cta-slot"></div>
        `;

        document.getElementById('btn-call-answered').addEventListener('click', () => {
          const latestDb = FoodWiseStorage.getDB();
          const d2 = latestDb.donations.find(d => d.id === payload.id);
          if (d2) {
            d2.ngoCallStatus = 'Call Answered - NGO Accepted';
            d2.callCheckPassed = true;
            d2.humanVerified = true;
            d2.liveLocationShared = true;
            d2.liveLocationStopped = false;
            d2.trackingStage = 1;
            d2.leg1Progress = 0.08;
            d2.status = 'Accepted';
            d2.acceptedAt = new Date().toISOString();
            d2.statusHistory.push({
              status: 'Accepted',
              timestamp: new Date().toISOString(),
              actor: ngo.organizationName,
              note: `✅ NGO Accepted after call. Donor live location shared with ${vol.name} (${vol.phone}). Pickup OTP: ${payload.pickupOtp}`
            });
          }
          const m2 = (latestDb.ngoMessages || []).find(m => m.id === msgId);
          if (m2) {
            m2.replyStatus = 'YES - Accepted (Call Verified)';
            m2.repliedAt = new Date().toISOString();
          }
          FoodWiseStorage.saveDB(latestDb);

          document.getElementById('wa-ngo-reply-box').innerHTML =
            `✅ <strong>${escapeHTML(ngo.organizationName)} Accepted after Call!</strong><br>📡 Live location shared with Volunteer <strong>${escapeHTML(vol.name)}</strong> (${escapeHTML(vol.phone)}), Pickup OTP: <strong>${escapeHTML(payload.pickupOtp)}</strong>`;
          document.getElementById('call-sim-buttons').style.display = 'none';
          document.getElementById('m-step-call').className = 'ngo-step-pill done';
          document.getElementById('m-step-accept').className = 'ngo-step-pill done';
          document.getElementById('m-step-vol').className = 'ngo-step-pill active';
          document.getElementById('track-now-cta-slot').innerHTML = `
            <a href="../tracking.html?id=${encodeURIComponent(payload.id)}" class="btn btn-primary btn-block btn-lg">🛵 Open Rapido Live Tracking Map &rarr;</a>
          `;
          showPopup('✅ NGO Accepted after call. Your live location is now shared with NGO volunteer for pickup.', 'Live Location Shared', 'success');
        });

        document.getElementById('btn-call-rejected').addEventListener('click', () => {
          const latestDb = FoodWiseStorage.getDB();
          const d2 = latestDb.donations.find(d => d.id === payload.id);
          if (d2) {
            d2.ngoCallStatus = 'Call Not Answered - Rejected';
            d2.liveLocationShared = false;
            d2.status = 'Call Not Answered - Rejected';
            d2.statusHistory.push({
              status: 'Call Not Answered - Rejected',
              timestamp: new Date().toISOString(),
              actor: ngo.organizationName,
              note: 'Call not answered — donation rejected. Live location NOT shared.'
            });
          }
          const m2 = (latestDb.ngoMessages || []).find(m => m.id === msgId);
          if (m2) {
            m2.replyStatus = 'Rejected (Call Not Answered)';
            m2.repliedAt = new Date().toISOString();
          }
          const donorUser = latestDb.users.find(u => u.id === user.id);
          if (donorUser) {
            donorUser.trustScore = Math.max(0, Number(donorUser.trustScore || 50) - 20);
            donorUser.fakeCount = Number(donorUser.fakeCount || 0) + 1;
          }
          FoodWiseStorage.saveDB(latestDb);

          document.getElementById('wa-ngo-reply-box').innerHTML =
            `❌ <strong>Call Not Answered — Donation Rejected.</strong> 🔒 Live GPS location was NOT shared. Trust Score reduced by -20.`;
          showPopup('Call Not Answered — Donation rejected. Live location was NOT shared and Trust Score reduced by -20.', 'Verification Failed', 'error');
        });

        const escBtn = document.getElementById('btn-escalate-next-ngo');
        if (escBtn) {
          escBtn.addEventListener('click', () => dispatchAutomatedNgoAlert(ngoIdx + 1));
        }
      }

      dispatchAutomatedNgoAlert(0);
      setupModalCloseHandlers();
      openModal('post-submit-nearby-modal');
    });

    redAnimalBtn.addEventListener('click', async () => {
      if (!validateStep1Fields()) return;
      const payload = await buildDonationPayload();
      openAnimalShelterModal(null, user, () => {}, payload);
    });

    redCompostBtn.addEventListener('click', async () => {
      if (!validateStep1Fields()) return;
      const payload = await buildDonationPayload();
      payload.donationTarget = 'compost';
      payload.status = 'Composted';
      payload.statusHistory.push({
        status: 'Composted',
        timestamp: new Date().toISOString(),
        actor: user.fullName + ' (Donor)',
        note: 'RED camera check — donor marked as Compost / Safe Disposal'
      });
      const currentDb = FoodWiseStorage.getDB();
      currentDb.donations.unshift(payload);
      FoodWiseStorage.saveDB(currentDb);
      showToast('Marked as Composted!');
      window.location.href = 'my-donations.html';
    });

    const cameraDraft = FoodWiseStorage.getCameraDraft();
    if (editingDon) {
      document.getElementById('form-heading').textContent = 'Edit Surplus Food Donation';
      submitBtn.textContent = 'Save Donation Changes';
      foodNameEl.value = editingDon.foodName;
      categoryEl.value = editingDon.category;
      qtyEl.value = editingDon.quantityKg;
      servingsEl.value = editingDon.servings;
      const pIso = toLocalInputValue(new Date(editingDon.prepTime));
      prepTimeEl.value = pIso;
      kitchenPrepEl.value = pIso;
      availTimeEl.value = toLocalInputValue(new Date(editingDon.availableTime));
      deadlineEl.value = toLocalInputValue(new Date(editingDon.pickupDeadline));
      storageEl.value = editingDon.storageInfo === 'Hot' ? 'Kept Hot' : editingDon.storageInfo;
      addressEl.value = editingDon.pickupAddress;
      landmarkEl.value = editingDon.pickupLandmark || '';
      if (editingDon.pickupLat) pickupLatEl.value = editingDon.pickupLat;
      if (editingDon.pickupLng) pickupLngEl.value = editingDon.pickupLng;
      setCityValue(editingDon.city);
      areaEl.value = editingDon.area || '';
      pincodeEl.value = editingDon.pincode || '';
      districtEl.value = editingDon.district || '';
      stateEl.value = editingDon.state || '';
      contactEl.value = String(editingDon.contact || '').replace(/\D/g, '').slice(-10);
      petrolChkEl.checked = Boolean(editingDon.donorPetrolSupport);
      notesEl.value = editingDon.notes || '';
      currentImageData = editingDon.imageData;
      if (currentImageData) {
        camPlaceholderEl.style.display = 'none';
        camImgEl.src = resolveAssetPath(currentImageData);
        camImgEl.style.display = 'block';
      }
      step2Section.style.display = 'block';
    } else {
      const todayAt = (h, m) => {
        const d = new Date();
        d.setHours(h, m, 0, 0);
        return d;
      };
      const nowD = new Date();
      const safePrep = (nowD.getHours() * 60 + nowD.getMinutes() > 16 * 60)
        ? todayAt(16, 0)
        : new Date(Date.now() - 45 * 60 * 1000);
      const safeDeadline = new Date(Date.now() + 2 * 3600000);
      const defaultPrep = toLocalInputValue(safePrep);
      prepTimeEl.value = defaultPrep;
      kitchenPrepEl.value = defaultPrep;
      availTimeEl.value = toLocalInputValue(new Date());
      deadlineEl.value = toLocalInputValue(safeDeadline);
      addressEl.value = user.address || '';
      landmarkEl.value = 'Near Main Bus Stand';
      setCityValue(user.city || 'Bengaluru');
      areaEl.value = user.area || 'MG Road';
      pincodeEl.value = user.pincode || '560001';
      districtEl.value = user.district || 'Bengaluru Urban';
      stateEl.value = user.state || 'Karnataka';
      contactEl.value = String(user.phone || '').replace(/\D/g, '').slice(-10) || '9845011223';

      if (cameraDraft) {
        const cPrep = toLocalInputValue(new Date(cameraDraft.prepTime));
        prepTimeEl.value = cPrep;
        kitchenPrepEl.value = cPrep;
        storageEl.value = cameraDraft.storage || 'Kept Hot';
        smellEl.value = cameraDraft.smell || 'Normal';
        lookEl.value = cameraDraft.look === 'Fungus Visible' ? 'Fungus' : (cameraDraft.look || 'Fresh');
        tasteEl.value = cameraDraft.taste || 'Normal';
        currentImageData = cameraDraft.imageData;
        if (currentImageData) {
          camPlaceholderEl.style.display = 'none';
          camImgEl.src = resolveAssetPath(currentImageData);
          camImgEl.style.display = 'block';
        }
        step2Section.style.display = 'block';
        renderStep2Result({
          status: cameraDraft.status,
          label: cameraDraft.headline || cameraDraft.status,
          decision: cameraDraft.decision,
          confidence: cameraDraft.confidence,
          hoursElapsed: cameraDraft.hoursElapsed || '1.5',
          storage: storageEl.value,
          look: lookEl.value,
          smell: smellEl.value,
          taste: tasteEl.value,
          prepTime: cameraDraft.prepTime,
          imageData: currentImageData
        });
      }
    }

    // Prep & Deadline 12h AM/PM DD-MM-YYYY formatting + strict time enforcement + Mobile QR Scan Sync
    function refreshFormattedDates() {
      if (prepFmtEl && kitchenPrepEl.value) prepFmtEl.textContent = 'Formatted: ' + formatDateTime(new Date(kitchenPrepEl.value).toISOString());
      if (deadlineFmtEl && deadlineEl.value) deadlineFmtEl.textContent = 'Formatted: ' + formatDateTime(new Date(deadlineEl.value).toISOString());
    }

    kitchenPrepEl.addEventListener('change', () => {
      prepTimeEl.value = kitchenPrepEl.value;
      refreshFormattedDates();
      validateTimeRules();
    });
    prepTimeEl.addEventListener('change', () => {
      kitchenPrepEl.value = prepTimeEl.value;
      refreshFormattedDates();
      validateTimeRules();
    });
    deadlineEl.addEventListener('change', () => {
      refreshFormattedDates();
      validateTimeRules();
    });
    refreshFormattedDates();

    // Real QR Mobile Scanner (QRCode.js + Full Online URL + Firebase Realtime Sync)
    let stopScanListener = null;

    function buildFullMobileScannerUrl(sessionCode) {
      return new URL('../scan.html?session=' + encodeURIComponent(sessionCode), window.location.href).href;
    }

    const LAPTOP_CACHE_VERSION = (global.FoodWiseFirebase && global.FoodWiseFirebase.cacheVersion) || 'foodwise-pwa-v16';

    function appendQrDebugLog(source, message, payload) {
      const box = document.getElementById('qr-listener-debug');
      if (!box) return;
      const t = new Date().toLocaleTimeString('en-IN', { hour12: true });
      let jsonLine = '';
      if (payload != null) {
        try { jsonLine = ' | data: ' + JSON.stringify(payload); } catch (e) {}
      }
      const line = document.createElement('div');
      line.style.borderTop = '1px solid rgba(148,163,184,0.22)';
      line.style.padding = '3px 0';
      line.textContent = `[${t}] [${source}] ${message}${jsonLine}`;
      box.appendChild(line);
      while (box.children.length > 8) {
        box.removeChild(box.firstChild);
      }
      box.scrollTop = box.scrollHeight;
    }

    function applyMobileScanPayload(data) {
      if (!data) {
        appendQrDebugLog('popup', 'Blocked: data is empty/null', null);
        return;
      }
      const statusNorm = String(data.status || '').trim().toLowerCase();
      if (statusNorm !== 'completed') {
        const why = `Popup not shown: status="${String(data.status || '')}" (expected "completed")`;
        console.warn('[FoodWise Laptop]', why, data);
        appendQrDebugLog('popup', why, data);
        return;
      }

      // Stop onValue listener + 2s polling and close waiting modal immediately
      if (stopScanListener) { stopScanListener(); stopScanListener = null; }
      closeModal('mobile-qr-modal');

      const rawScore = data.score != null && data.score !== '' ? data.score : data.freshnessScore;
      const score = Number(rawScore);
      const safeScore = Number.isNaN(score) ? 0 : score;
      const ranking = data.rank || data.ranking || (safeScore >= 85 ? 'Excellent' : safeScore >= 70 ? 'Good' : safeScore >= 50 ? 'Fair / Dull' : 'Spoiled');
      const isSuitable = typeof data.suitable === 'boolean'
        ? data.suitable
        : (String(data.suitable).toLowerCase() === 'true'
            ? true
            : (String(data.suitable).toLowerCase() === 'false' ? false : safeScore >= 70));
      const suitableYesNo = isSuitable ? 'Yes' : 'No';
      const summaryMsg = `Scan Completed - Freshness ${safeScore}/100 - Suitable for Orphan Donation: ${suitableYesNo}`;

      console.log('[FoodWise Laptop] Showing popup:', summaryMsg, data);
      if (FoodWiseApp.playNotificationChime) FoodWiseApp.playNotificationChime();
      showPopup(summaryMsg, 'Scan Completed', isSuitable ? 'success' : 'warning');

      try {
        if (data.foodName && !foodNameEl.value.trim()) {
          foodNameEl.value = String(data.foodName).trim();
        }

        const photoVal = data.foodPhotoResult || data.imageData || getDefaultCategoryImage(categoryEl.value);
        currentImageData = photoVal.startsWith('data:') ? photoVal : photoVal.replace(/^\.\.\//, '');
        camPlaceholderEl.style.display = 'none';
        camImgEl.src = resolveAssetPath(currentImageData);
        camImgEl.style.display = 'block';
        if (data.storage) storageEl.value = data.storage;
        if (data.smell) smellEl.value = data.smell;
        if (data.look) lookEl.value = data.look;
        if (data.taste) tasteEl.value = data.taste;

        const reasonsObj = (data.reasons && typeof data.reasons === 'object') ? data.reasons : {
          colourFreshness: Number(data.colourFreshness || 0),
          mouldSpots: Number(data.mouldSpots || 0),
          brightness: Number(data.brightness || 0),
          textureDryness: Number(data.textureDryness || 0)
        };
        const evalStatus = data.freshnessStatus || (isSuitable ? 'GREEN' : (safeScore >= 50 ? 'YELLOW' : 'RED'));
        const hasReasonPts = (reasonsObj.colourFreshness + reasonsObj.mouldSpots + reasonsObj.brightness + reasonsObj.textureDryness) > 0;
        const reasonSummary = hasReasonPts
          ? `Colour freshness: ${reasonsObj.colourFreshness}/30, Mould spots: ${reasonsObj.mouldSpots}/30, Brightness: ${reasonsObj.brightness}/20, Texture/dryness: ${reasonsObj.textureDryness}/20`
          : `Synced Score: ${safeScore}/100 (${ranking})`;

        let safePrepIso = new Date().toISOString();
        try {
          if (kitchenPrepEl.value) safePrepIso = new Date(kitchenPrepEl.value).toISOString();
        } catch (e) {}

        const evalObj = {
          status: evalStatus,
          rank: ranking,
          suitable: isSuitable,
          reasons: reasonsObj,
          reasonSummary,
          label: data.label || (isSuitable ? 'LIKELY FRESH' : (safeScore >= 50 ? 'OLD / DULL FOOD' : 'NOT SUITABLE FOR HUMANS')),
          decision: data.decision || `Freshness Score ${safeScore}/100 — ${ranking} — Suitable for Orphans: ${suitableYesNo}${hasReasonPts ? ' | ' + reasonSummary : ''}`,
          confidence: safeScore,
          score: safeScore,
          hoursElapsed: '1.0',
          storage: storageEl.value,
          look: lookEl.value,
          smell: smellEl.value,
          taste: tasteEl.value,
          prepTime: safePrepIso,
          imageData: currentImageData
        };
        renderStep2Result(evalObj);

        if (mobileScanBanner) {
          mobileScanBanner.style.display = 'flex';
          mobileScanBanner.innerHTML = `<span>📱</span><div><strong>${escapeHTML(summaryMsg)}</strong></div>`;
        }
      } catch (renderErr) {
        console.error('[FoodWise Laptop] Step 2 UI update warning after popup:', renderErr);
      }
    }

    if (mobileQrBtn) {
      mobileQrBtn.addEventListener('click', () => {
        if (window.location.protocol === 'file:') {
          showPopup(
            'Open website from GitHub Pages link first, then QR will work in phone. File opening will not work in phone.',
            'GitHub Pages HTTPS Required',
            'warning'
          );
        }

        const activeSessionId = 'FW' + Math.random().toString(36).slice(2, 6).toUpperCase();
        try { localStorage.setItem('foodwise_scan_session', activeSessionId); } catch (e) {}
        const fullUrl = buildFullMobileScannerUrl(activeSessionId);
        console.log('[FoodWise Laptop] Generated activeSessionId:', activeSessionId);
        console.log('[FoodWise Laptop] Saved in localStorage key foodwise_scan_session:', activeSessionId);
        console.log('[FoodWise Laptop] QR URL:', fullUrl);
        console.log('[FoodWise Laptop] Cache Version:', LAPTOP_CACHE_VERSION);

        const qrBody = document.getElementById('mobile-qr-body');
        qrBody.innerHTML = `
          <div style="margin-bottom:10px;"><span class="badge badge-green">Session ID: ${escapeHTML(activeSessionId)}</span></div>
          <div id="fw-real-qrcode-box" style="display:inline-block; padding:12px; background:#ffffff; border:3px solid #16a34a; border-radius:16px; margin:0 auto;"></div>
          <div style="margin-top:10px; font-size:0.84rem; font-weight:700; color:var(--green-800);">
            Session ID: <span id="qr-visible-session-id">${escapeHTML(activeSessionId)}</span> &bull; Cache: <span id="qr-cache-version">${escapeHTML(LAPTOP_CACHE_VERSION)}</span>
          </div>
          <div style="font-size:0.84rem; color:var(--text-secondary); margin:8px 0 10px;">
            Point your mobile phone camera at this QR code to open the live food scanner, then click <strong>Submit Scan to Laptop</strong>.
          </div>
          <div style="font-size:0.75rem; word-break:break-all; background:var(--bg-light); padding:8px; border-radius:8px; margin-bottom:10px; color:var(--text-secondary);">
            ${escapeHTML(fullUrl)}
          </div>
          <a href="${escapeHTML(fullUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-block" style="margin-bottom:10px; white-space:normal;">
            📱 Open Mobile Camera Page
          </a>
          <div class="alert alert-info" style="font-size:0.82rem; text-align:left; margin-bottom:10px;">
            <span>⏳</span>
            <div>Waiting for scan from mobile phone... (Listening via Firebase onValue + 2s get() polling)</div>
          </div>
          <div id="qr-listener-debug" style="text-align:left; font-family:monospace; font-size:0.72rem; background:#0f172a; color:#cbd5e1; border-radius:10px; padding:8px 10px; max-height:130px; overflow-y:auto;">
            <div style="color:#86efac; font-weight:700;">Listener Debug • scanSessions/${escapeHTML(activeSessionId)} • ${escapeHTML(LAPTOP_CACHE_VERSION)}</div>
          </div>
        `;
        setupModalCloseHandlers();
        document.querySelectorAll('[data-close-modal="mobile-qr-modal"]').forEach(btn => {
          if (!btn.dataset.stopBound) {
            btn.dataset.stopBound = '1';
            btn.addEventListener('click', () => {
              if (stopScanListener) { stopScanListener(); stopScanListener = null; }
            });
          }
        });
        openModal('mobile-qr-modal');

        const qrTarget = document.getElementById('fw-real-qrcode-box');
        if (qrTarget && typeof global.QRCode !== 'undefined') {
          new global.QRCode(qrTarget, {
            text: fullUrl,
            width: 210,
            height: 210,
            colorDark: '#0f172a',
            colorLight: '#ffffff',
            correctLevel: global.QRCode.CorrectLevel.H
          });
        } else if (qrTarget) {
          qrTarget.innerHTML = `<div style="padding:16px; font-weight:700; color:#dc2626;">Connect internet to load QRCode generator library.</div>`;
        }

        if (stopScanListener) { stopScanListener(); stopScanListener = null; }
        if (global.FoodWiseFirebase) {
          stopScanListener = global.FoodWiseFirebase.listenMobileScan(
            activeSessionId,
            applyMobileScanPayload,
            err => {
              const errMsg = ((err && err.code) ? err.code + ': ' : '') + ((err && err.message) || err);
              appendQrDebugLog('error', errMsg, null);
              showPopup('Firebase Listen Error: ' + errMsg, 'Firebase Sync Error', 'error');
            },
            appendQrDebugLog
          );
        }
      });
    }

    let miniMap = null;
    let miniMarker = null;
    function setMiniMapPin(lat, lng, labelText) {
      pickupLatEl.value = Number(lat).toFixed(5);
      pickupLngEl.value = Number(lng).toFixed(5);
      gpsStatusEl.textContent = `${labelText || 'Pin set'}: ${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}`;
      if (miniMap && miniMarker) {
        miniMarker.setLatLng([lat, lng]);
        miniMap.setView([lat, lng], 15);
      }
    }

    (function initPickupMiniMap() {
      const box = document.getElementById('pickup-map-preview');
      const coords = FoodWisePincode.getCoordsForPincode(pincodeEl.value || '560064');
      const startLat = editingDon && editingDon.pickupLat ? editingDon.pickupLat : coords[0];
      const startLng = editingDon && editingDon.pickupLng ? editingDon.pickupLng : coords[1];
      pickupLatEl.value = startLat;
      pickupLngEl.value = startLng;

      if (!box || typeof L === 'undefined') {
        if (box) box.innerHTML = `<div style="padding:18px; text-align:center;">📍 Pickup Coordinates: ${startLat}, ${startLng}</div>`;
        return;
      }
      miniMap = L.map('pickup-map-preview').setView([startLat, startLng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(miniMap);
      miniMarker = L.marker([startLat, startLng], { draggable: true }).addTo(miniMap);
      miniMarker.on('dragend', () => {
        const pos = miniMarker.getLatLng();
        setMiniMapPin(pos.lat, pos.lng, 'Custom dragged pin');
      });
      miniMap.on('click', e => {
        setMiniMapPin(e.latlng.lat, e.latlng.lng, 'Selected map pin');
      });
    })();

    useGpsBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        const fallback = FoodWisePincode.getCoordsForPincode(pincodeEl.value || '560064');
        setMiniMapPin(fallback[0], fallback[1], 'Pin set from Pincode');
        showToast('Pincode GPS coordinates pinned on map!');
        return;
      }
      gpsStatusEl.textContent = '📡 Detecting your live GPS location...';
      navigator.geolocation.getCurrentPosition(
        pos => {
          setMiniMapPin(pos.coords.latitude, pos.coords.longitude, 'Live GPS captured');
          showToast('Live GPS location pinned! (Remains private until NGO call & accept)');
        },
        () => {
          const fallback = FoodWisePincode.getCoordsForPincode(pincodeEl.value || '560064');
          setMiniMapPin(fallback[0] + 0.002, fallback[1] + 0.002, 'Approx location pinned');
          showToast('Location pinned from Pincode (drag pin to fine-tune).');
        },
        { timeout: 6000 }
      );
    });

    pincodeEl.addEventListener('change', () => {
      const coords = FoodWisePincode.getCoordsForPincode(pincodeEl.value);
      setMiniMapPin(coords[0], coords[1], 'Pincode pin');
    });

    updateServingsCalculation();
    refreshNearbyPreview();
    window.addEventListener('beforeunload', stopCameraStream);
  }

  global.FoodWiseDonor = {
    initDonorDashboard,
    initMyDonationsPage,
    initAddDonationPage
  };
})(window);
