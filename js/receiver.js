/* ==========================================================================
   FoodWise — Receiver Logic (+20 Donor Trust on Confirm, Positive Validation, KG+Servings)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    resolveAssetPath,
    renderStatusBadge,
    showToast,
    showPopup,
    validatePositiveNumber,
    requireAuth,
    renderDashboardChrome,
    startCountdownUpdater,
    checkAndNotifyNewMatchesForRequest,
    isAdminViewOnly,
    shareContent
  } = FoodWiseApp;

  // NEVER mark food as Delivered before actual Receiver / Shelter confirmation.
  function confirmDeliveryReceipt(donationId, user, onDone) {
    if (isAdminViewOnly()) {
      showPopup('Disabled in Admin View-Only Mode.', 'View Only', 'warning');
      return;
    }
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donationId && d.matchedReceiverId === user.id);
    if (!don) return;

    const isAnimalFlow = don.donationTarget === 'animal';
    const requiredStatus = isAnimalFlow ? 'Delivered to Animal Shelter' : 'Out for Delivery';
    if (don.status !== requiredStatus) {
      showPopup(`Can only confirm once status is "${requiredStatus}".`, 'Not Ready', 'warning');
      return;
    }

    const finalStatus = isAnimalFlow ? 'Shelter Confirmed' : 'Delivered';
    don.status = finalStatus;
    don.receiverConfirmed = true;
    don.statusHistory.push({
      status: finalStatus,
      timestamp: new Date().toISOString(),
      actor: user.fullName + (isAnimalFlow ? ' (Animal Shelter)' : ' (Receiver)'),
      note: isAnimalFlow
        ? 'Animal shelter completed final check and confirmed receipt'
        : 'Receiver confirmed physical receipt of food delivery'
    });

    // +20 Trust Score & +1 successCount for Donor on successful delivery
    const donor = db.users.find(u => u.id === don.donorId);
    if (donor) {
      donor.successCount = Number(donor.successCount || 0) + 1;
      donor.trustScore = Number(donor.trustScore !== undefined ? donor.trustScore : 50) + 20;
    }

    if (don.matchedRequestId) {
      const req = db.requests.find(r => r.id === don.matchedRequestId);
      if (req) req.status = 'Delivered';
    }

    FoodWiseStorage.saveDB(db);
    showToast(isAnimalFlow ? 'Animal Shelter Receipt Confirmed!' : 'Receipt confirmed! Donor earned +20 Trust Score.');
    if (typeof onDone === 'function') onDone();
  }

  function requestAvailableDonation(donationId, user, onDone) {
    if (isAdminViewOnly()) return;
    const db = FoodWiseStorage.getDB();
    const don = db.donations.find(d => d.id === donationId && d.status === 'Available - Waiting for Receiver');
    if (!don) {
      showPopup('This donation is no longer available.', 'Unavailable', 'error');
      return;
    }

    don.interestedReceivers = don.interestedReceivers || [];
    const orgLabel = user.organizationName || user.fullName;
    if (!don.interestedReceivers.includes(orgLabel)) don.interestedReceivers.push(orgLabel);
    don.highlightedForMatch = true;

    const newReq = {
      id: FoodWiseStorage.generateId('req'),
      receiverId: user.id,
      receiverName: user.fullName,
      organizationName: user.organizationName || user.fullName,
      organizationType: user.organizationType || 'Shelter',
      city: user.city,
      pincode: user.pincode || '560001',
      contact: user.phone,
      requiredFoodType: don.category,
      quantityKg: Number(don.quantityKg),
      numberOfPeople: Number(user.numberOfPeople || don.servings || 25),
      requiredDate: new Date(don.pickupDeadline).toISOString().slice(0, 10),
      urgency: 'Urgent',
      notes: 'Requested directly from Available Donations: ' + don.foodName,
      status: 'Pending',
      matchedDonationId: null,
      createdAt: new Date().toISOString()
    };
    db.requests.unshift(newReq);

    db.ngoNotifications.unshift({
      id: FoodWiseStorage.generateId('notif'),
      donationId: don.id,
      requestId: newReq.id,
      message: `New suitable receiver found for ${don.foodName}`,
      read: false,
      createdAt: new Date().toISOString()
    });

    FoodWiseStorage.saveDB(db);
    showToast('Request submitted & NGO notified!');
    if (typeof onDone === 'function') onDone();
  }

  function initReceiverDashboard() {
    const user = requireAuth('receiver');
    if (!user) return;
    renderDashboardChrome(user, 'dashboard', 'Receiver My Page');

    const searchEl = document.getElementById('rec-search');
    const catEl = document.getElementById('rec-cat-filter');
    const cityEl = document.getElementById('rec-city-filter');

    function renderProfileAndPendingDeliveries() {
      const db = FoodWiseStorage.getDB();
      const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

      document.getElementById('receiver-profile-card').innerHTML = `
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title">🏠 Organization Profile</h2>
          <a href="request-food.html${isAdminViewOnly() ? '?viewAs=admin' : ''}" class="btn btn-primary btn-sm">+ Create Food Request</a>
        </div>
        <div class="spec-list">
          <div class="spec-item"><div class="spec-item-label">Organization Name</div><div class="spec-item-value">${escapeHTML(user.organizationName)}</div></div>
          <div class="spec-item"><div class="spec-item-label">Organization Type</div><div class="spec-item-value">${escapeHTML(user.organizationType || 'Community Care')}</div></div>
          <div class="spec-item"><div class="spec-item-label">People / Capacity</div><div class="spec-item-value">${escapeHTML(user.numberOfPeople || '—')}</div></div>
          <div class="spec-item"><div class="spec-item-label">Contact</div><div class="spec-item-value"><a href="tel:${escapeHTML(user.phone)}">${escapeHTML(user.phone)}</a></div></div>
          <div class="spec-item" style="grid-column:1 / -1;"><div class="spec-item-label">Address &amp; Pincode</div><div class="spec-item-value">${escapeHTML(user.address)}, ${escapeHTML(user.city)} ${user.pincode ? '- ' + escapeHTML(user.pincode) : ''}</div></div>
        </div>
      `;

      const incoming = isAdminViewOnly()
        ? db.donations.filter(d => ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered to Animal Shelter'].includes(d.status))
        : db.donations.filter(
            d => d.matchedReceiverId === user.id && ['Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered to Animal Shelter', 'Donated to Animal Shelter'].includes(d.status)
          );

      const incomingSlot = document.getElementById('receiver-incoming-slot');
      if (incoming.length === 0) {
        incomingSlot.innerHTML = '';
      } else {
        incomingSlot.innerHTML = `
          <div class="card" style="border-color: var(--green-500); background: var(--green-50);">
            <div class="card-header" style="margin-bottom:10px;">
              <h2 class="card-title">🚚 Incoming Matched Deliveries (${incoming.length})</h2>
            </div>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${incoming.map(d => {
                const canConfirm = d.status === 'Out for Delivery' || d.status === 'Delivered to Animal Shelter';
                return `
                  <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div>
                      <div style="font-weight:600;">${escapeHTML(d.foodName)} (${escapeHTML(d.quantityKg)} Kg = ${escapeHTML(d.servings)} Servings)</div>
                      <div style="font-size:0.82rem; color:var(--text-secondary);">NGO: ${escapeHTML(d.ngoName || 'Assigned')} • Volunteer: <strong>${escapeHTML(d.volunteerName || 'Pending')}</strong></div>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      ${renderStatusBadge(d.status)}
                      <a href="tel:${escapeHTML(d.contact)}" class="btn btn-outline-green btn-sm">📞 Call Donor</a>
                      <a href="../tracking.html?id=${encodeURIComponent(d.id)}${viewSuffix}" class="btn btn-blue btn-sm">🛵 Track Live</a>
                      <a href="../donation-details.html?id=${encodeURIComponent(d.id)}${viewSuffix}" class="btn btn-secondary btn-sm">Details</a>
                      ${canConfirm ? `<button type="button" class="btn btn-primary btn-sm" data-confirm-receipt="${escapeHTML(d.id)}">✅ Confirm Receipt</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;

        incomingSlot.querySelectorAll('[data-confirm-receipt]').forEach(btn => {
          btn.addEventListener('click', () => confirmDeliveryReceipt(btn.getAttribute('data-confirm-receipt'), user, renderAll));
        });
      }
    }

    function renderAvailableDonations() {
      const db = FoodWiseStorage.getDB();
      let available = db.donations.filter(d => d.status === 'Available - Waiting for Receiver');
      const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';

      const cities = [...new Set(available.map(d => d.city).filter(Boolean))];
      const currentCity = cityEl.value;
      cityEl.innerHTML = `<option value="">All Cities</option>` + cities.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
      if (cities.includes(currentCity)) cityEl.value = currentCity;

      const q = (searchEl.value || '').trim().toLowerCase();
      if (q) available = available.filter(d => d.foodName.toLowerCase().includes(q) || (d.venueName || '').toLowerCase().includes(q) || (d.pincode || '').includes(q) || d.city.toLowerCase().includes(q));
      if (catEl.value) available = available.filter(d => d.category === catEl.value);
      if (cityEl.value) available = available.filter(d => d.city === cityEl.value);

      const container = document.getElementById('available-donations-grid');
      if (available.length === 0) {
        container.innerHTML = `<div class="empty-state"><h3>No Available Donations Right Now</h3><a href="request-food.html" class="btn btn-primary">+ Create Food Request</a></div>`;
        return;
      }

      const orgLabel = user.organizationName || user.fullName;
      container.innerHTML = `<div class="cards-grid">${available.map(don => {
        const alreadyRequested = Array.isArray(don.interestedReceivers) && don.interestedReceivers.includes(orgLabel);
        return `
          <div class="donation-card">
            <div class="donation-card-img-wrap">
              <img src="${escapeHTML(resolveAssetPath(don.imageData))}" alt="${escapeHTML(don.foodName)}" class="donation-card-img" loading="lazy">
              <span class="donation-card-category">${escapeHTML(don.category)}</span>
              ${don.pincode ? `<span class="donation-card-pin-badge">📮 ${escapeHTML(don.pincode)}</span>` : ''}
            </div>
            <div class="donation-card-body">
              <div class="donation-card-top">
                <h3 class="donation-card-title">${escapeHTML(don.foodName)}</h3>
                ${renderStatusBadge(don.status)}
              </div>
              <div class="donation-meta">
                <div>🏢 ${escapeHTML(don.venueName)}</div>
                <div>📍 ${escapeHTML(don.city)}</div>
                <div>⚖️ <strong>${escapeHTML(don.quantityKg)} Kg = ${escapeHTML(don.servings)} Servings</strong></div>
                <div>🧊 ${escapeHTML(don.storageInfo)}</div>
              </div>
              <div><span class="countdown-pill" data-countdown="${escapeHTML(don.pickupDeadline)}" data-status="${escapeHTML(don.status)}">⏱ Calculating...</span></div>
              <div class="small-grey-disclaimer">AI is for reference. Final decision by Human Verification.</div>
              <div class="donation-card-actions">
                <a href="tel:${escapeHTML(don.contact)}" class="btn btn-outline-green btn-sm">📞 Call</a>
                <a href="../donation-details.html?id=${encodeURIComponent(don.id)}${viewSuffix}" class="btn btn-secondary btn-sm">Details</a>
                <button type="button" class="btn btn-secondary btn-sm" data-share-rec="${escapeHTML(don.id)}">📤 Share</button>
                ${alreadyRequested
                  ? `<button type="button" class="btn btn-outline-green btn-sm" disabled>✓ Requested</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" data-request-don="${escapeHTML(don.id)}">🙋 Request Food</button>`
                }
              </div>
            </div>
          </div>
        `;
      }).join('')}</div>`;

      container.querySelectorAll('[data-request-don]').forEach(btn => btn.addEventListener('click', () => requestAvailableDonation(btn.getAttribute('data-request-don'), user, renderAll)));
      container.querySelectorAll('[data-share-rec]').forEach(btn => btn.addEventListener('click', () => {
        const don = db.donations.find(d => d.id === btn.getAttribute('data-share-rec'));
        if (don) shareContent(`FoodWise Available Food: ${don.foodName}`, `${don.quantityKg} Kg = ${don.servings} Servings in ${don.city}`);
      }));
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    function renderAll() { renderProfileAndPendingDeliveries(); renderAvailableDonations(); }
    [searchEl, catEl, cityEl].forEach(el => { el.addEventListener('input', renderAvailableDonations); el.addEventListener('change', renderAvailableDonations); });
    renderAll();
    startCountdownUpdater(renderAll);
  }

  function initRequestFoodPage() {
    const user = requireAuth('receiver');
    if (!user) return;
    renderDashboardChrome(user, 'request-food', 'Create Food Request');

    document.getElementById('req-people').value = user.numberOfPeople || 30;
    document.getElementById('req-date').value = new Date().toISOString().slice(0, 10);

    document.getElementById('create-request-form').addEventListener('submit', function (e) {
      e.preventDefault();
      if (isAdminViewOnly()) return;
      const qtyEl = document.getElementById('req-qty');
      const pplEl = document.getElementById('req-people');
      if (!validatePositiveNumber(qtyEl, 'Quantity (Kg)', false)) return;
      if (!validatePositiveNumber(pplEl, 'Number of People', true)) return;

      const db = FoodWiseStorage.getDB();
      const newReq = {
        id: FoodWiseStorage.generateId('req'),
        receiverId: user.id,
        receiverName: user.fullName,
        organizationName: user.organizationName || user.fullName,
        organizationType: user.organizationType || 'Shelter',
        city: user.city,
        pincode: user.pincode || '560001',
        contact: user.phone,
        requiredFoodType: document.getElementById('req-food-type').value,
        quantityKg: Number(qtyEl.value),
        numberOfPeople: Number(pplEl.value),
        requiredDate: document.getElementById('req-date').value,
        urgency: document.getElementById('req-urgency').value,
        notes: document.getElementById('req-notes').value.trim(),
        status: 'Pending',
        matchedDonationId: null,
        createdAt: new Date().toISOString()
      };

      db.requests.unshift(newReq);
      FoodWiseStorage.saveDB(db);
      const matchesFound = checkAndNotifyNewMatchesForRequest(newReq);
      showToast(matchesFound > 0 ? `Request created! ${matchesFound} match(es) alerted to NGO.` : 'Food Request Created!');
      setTimeout(() => { window.location.href = 'my-requests.html'; }, 300);
    });
  }

  function initMyRequestsPage() {
    const user = requireAuth('receiver');
    if (!user) return;
    renderDashboardChrome(user, 'my-requests', 'My Food Requests');

    const statusFilter = document.getElementById('req-status-filter');
    const searchEl = document.getElementById('req-search');

    function render() {
      const db = FoodWiseStorage.getDB();
      let mine = isAdminViewOnly() ? [...db.requests] : db.requests.filter(r => r.receiverId === user.id);

      const st = statusFilter.value;
      const q = (searchEl.value || '').trim().toLowerCase();
      if (st) mine = mine.filter(r => r.status === st);
      if (q) mine = mine.filter(r => r.requiredFoodType.toLowerCase().includes(q) || (r.organizationName || '').toLowerCase().includes(q) || (r.notes || '').toLowerCase().includes(q));
      mine.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const container = document.getElementById('my-requests-container');
      if (mine.length === 0) {
        container.innerHTML = `<div class="empty-state"><h3>No Food Requests Found</h3><a href="request-food.html" class="btn btn-primary">+ Create Food Request</a></div>`;
        return;
      }

      const viewSuffix = isAdminViewOnly() ? '&viewAs=admin' : '';
      container.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Food Type</th><th>Kg</th><th>People</th><th>Date</th><th>Urgency</th><th>Status</th><th>Matched Delivery</th></tr></thead>
            <tbody>
              ${mine.map(req => {
                const matchedDon = req.matchedDonationId ? db.donations.find(d => d.id === req.matchedDonationId) : null;
                const canConfirm = matchedDon && (matchedDon.status === 'Out for Delivery' || matchedDon.status === 'Delivered to Animal Shelter');
                return `
                  <tr>
                    <td><strong>${escapeHTML(req.requiredFoodType)}</strong><div style="font-size:0.76rem; color:var(--text-muted);">${escapeHTML(req.notes || '—')}</div></td>
                    <td>${escapeHTML(req.quantityKg)} Kg</td>
                    <td>${escapeHTML(req.numberOfPeople)}</td>
                    <td>${escapeHTML(req.requiredDate)}</td>
                    <td><span class="badge ${req.urgency === 'Urgent' ? 'badge-red' : 'badge-grey'}">${escapeHTML(req.urgency)}</span></td>
                    <td>${renderStatusBadge(req.status)}</td>
                    <td>
                      ${matchedDon ? `
                        <div style="display:flex; flex-direction:column; gap:6px; align-items:flex-start;">
                          <span style="font-size:0.8rem;"><strong>${escapeHTML(matchedDon.foodName)}</strong> (${matchedDon.quantityKg} Kg = ${matchedDon.servings} srv)</span>
                          <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <a href="../donation-details.html?id=${encodeURIComponent(matchedDon.id)}${viewSuffix}" class="btn btn-secondary btn-sm">Track</a>
                            ${canConfirm ? `<button type="button" class="btn btn-primary btn-sm" data-confirm-don="${escapeHTML(matchedDon.id)}">✅ Confirm Receipt</button>` : ''}
                          </div>
                        </div>
                      ` : '<span style="color:var(--text-muted); font-size:0.8rem;">Awaiting NGO match</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('[data-confirm-don]').forEach(btn => btn.addEventListener('click', () => confirmDeliveryReceipt(btn.getAttribute('data-confirm-don'), user, render)));
      if (isAdminViewOnly()) FoodWiseApp.enforceAdminViewOnlyLocks();
    }

    statusFilter.addEventListener('change', render);
    searchEl.addEventListener('input', render);
    render();
  }

  global.FoodWiseReceiver = {
    initReceiverDashboard,
    initRequestFoodPage,
    initMyRequestsPage,
    confirmDeliveryReceipt
  };
})(window);
