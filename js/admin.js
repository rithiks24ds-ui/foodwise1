/* ==========================================================================
   FoodWise — Admin Logic (View-Only Mode, Zero-Waste KPIs, References Card, Fake Reports)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    formatDateTime,
    renderStatusBadge,
    showToast,
    showPopup,
    validateWordsOnly,
    validatePositiveNumber,
    validateEmailField,
    validatePhoneField,
    getUserTrustInfo,
    requireAuth,
    renderDashboardChrome,
    openModal,
    closeModal,
    setupModalCloseHandlers
  } = FoodWiseApp;

  function computeMetrics(db) {
    const humanDelivered = db.donations.filter(d => d.status === 'Delivered' && d.donationTarget !== 'animal' && d.donationTarget !== 'compost');
    const animalSaved = db.donations.filter(d =>
      d.donationTarget === 'animal' || ['Donated to Animal Shelter', 'Delivered to Animal Shelter', 'Shelter Confirmed'].includes(d.status)
    );
    const composted = db.donations.filter(d => d.donationTarget === 'compost' || d.status === 'Composted');
    const pendingDons = db.donations.filter(d =>
      ['Available - Waiting for Receiver', 'Matched', 'Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery', 'Delivered to Animal Shelter'].includes(d.status)
    );

    const foodSavedHumansKg = humanDelivered.reduce((s, d) => s + Number(d.quantityKg || 0), 0);
    const foodSavedAnimalsKg = animalSaved.reduce((s, d) => s + Number(d.quantityKg || 0), 0);
    const foodCompostedKg = composted.reduce((s, d) => s + Number(d.quantityKg || 0), 0);
    const totalZeroWasteKg = foodSavedHumansKg + foodSavedAnimalsKg + foodCompostedKg;
    const peopleServed = humanDelivered.reduce((s, d) => s + Number(d.servings || 0), 0);

    const activeDonors = db.users.filter(u => (u.role === 'donor' || u.role === 'volunteer_helper') && !u.blocked).length;
    const activeReceivers = db.users.filter(u => u.role === 'receiver' && !u.blocked).length;
    const activeNGOs = db.users.filter(u => u.role === 'ngo' && !u.blocked).length;

    const volunteerTrips = db.donations.filter(d => d.volunteerName);
    const deliveryCostSavedRs = volunteerTrips.reduce((sum, d) => {
      const baseSaving = d.volunteerType === 'Paid Volunteer' ? 100 : 150;
      const petrolBonus = d.donorPetrolSupport ? 50 : 0;
      return sum + baseSaving + petrolBonus;
    }, 0);

    return {
      totalDonations: db.donations.length,
      deliveredCount: humanDelivered.length + animalSaved.filter(d => d.status === 'Shelter Confirmed').length,
      pendingCount: pendingDons.length,
      foodSavedHumansKg,
      foodSavedAnimalsKg,
      foodCompostedKg,
      totalZeroWasteKg,
      peopleServed,
      activeDonors,
      activeReceivers,
      activeNGOs,
      deliveryCostSavedRs
    };
  }

  function renderAdminChartsInto(catElId, statusElId, db) {
    const total = Math.max(1, db.donations.length);
    const categories = FoodWiseStorage.CATEGORIES;
    const catCounts = categories.map(cat => ({ label: cat, count: db.donations.filter(d => d.category === cat).length }));
    const maxCat = Math.max(1, ...catCounts.map(c => c.count));

    const catSlot = document.getElementById(catElId);
    if (catSlot) {
      catSlot.innerHTML = `<div class="bar-chart">${catCounts.map(c => {
        const pct = Math.round((c.count / maxCat) * 100);
        return `<div class="bar-row"><div class="bar-row-header"><span>${escapeHTML(c.label)}</span><span>${c.count} donation(s)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div></div>`;
      }).join('')}</div>`;
    }

    const statusBuckets = [
      { label: 'Available - Waiting for Receiver', color: '#eab308' },
      { label: 'Matched / Accepted / In Transit', match: ['Matched', 'Accepted', 'Volunteer Assigned', 'Picked Up', 'Out for Delivery'], color: '#2563eb' },
      { label: 'Delivered (Humans)', color: '#16a34a' },
      { label: 'Animal Shelter (Zero Waste)', match: ['Donated to Animal Shelter', 'Delivered to Animal Shelter', 'Shelter Confirmed'], color: '#d97706' },
      { label: 'Composted (Zero Waste)', color: '#059669' },
      { label: 'No Receiver / Unsuitable / Cancelled', match: ['No Receiver Found - Donor Action Required', 'Unsuitable', 'Disposed Safely', 'Cancelled', 'Expired'], color: '#dc2626' }
    ];

    const statusSlot = document.getElementById(statusElId);
    if (statusSlot) {
      statusSlot.innerHTML = `<div class="bar-chart">${statusBuckets.map(b => {
        const count = db.donations.filter(d => b.match ? b.match.includes(d.status) : d.status === b.label).length;
        const pct = Math.round((count / total) * 100);
        return `<div class="bar-row"><div class="bar-row-header"><span>${escapeHTML(b.label)}</span><span>${count} (${pct}%)</span></div><div class="bar-track"><div class="bar-fill" style="width:${pct}%; background:${b.color};"></div></div></div>`;
      }).join('')}</div>`;
    }
  }

  function initAdminDashboard() {
    const user = requireAuth('admin');
    if (!user) return;
    renderDashboardChrome(user, 'dashboard', 'Admin Control Center');

    let activeTab = 'all-donations';
    const searchEl = document.getElementById('admin-monitor-search');
    const wasteFilterEl = document.getElementById('admin-waste-filter');

    function render() {
      const db = FoodWiseStorage.getDB();
      const m = computeMetrics(db);

      document.getElementById('admin-stats').innerHTML = `
        <div class="stat-card"><div><div class="stat-label">Total Donations</div><div class="stat-value">${m.totalDonations}</div><div class="stat-sub">${m.deliveredCount} completed / ${m.pendingCount} pending</div></div><div class="stat-icon">🍱</div></div>
        <div class="stat-card"><div><div class="stat-label">Food Saved (Humans)</div><div class="stat-value">${m.foodSavedHumansKg} Kg</div><div class="stat-sub">${m.peopleServed} Servings delivered</div></div><div class="stat-icon">🏠</div></div>
        <div class="stat-card"><div><div class="stat-label">Food Saved (Animals)</div><div class="stat-value">${m.foodSavedAnimalsKg} Kg</div><div class="stat-sub">Pig Sheds &amp; Goshalas</div></div><div class="stat-icon">🐄</div></div>
        <div class="stat-card"><div><div class="stat-label">Food Composted</div><div class="stat-value">${m.foodCompostedKg} Kg</div><div class="stat-sub">Zero Waste: ${m.totalZeroWasteKg} Kg</div></div><div class="stat-icon">🌱</div></div>
        <div class="stat-card"><div><div class="stat-label">Active Stakeholders</div><div class="stat-value">${m.activeDonors} / ${m.activeReceivers}</div><div class="stat-sub">${m.activeNGOs} NGOs &bull; ${db.fakeReports.length} Fake Reports</div></div><div class="stat-icon">👥</div></div>
        <div class="stat-card"><div><div class="stat-label">Volunteer Cost Saved</div><div class="stat-value">Rs. ${m.deliveryCostSavedRs}</div><div class="stat-sub">Non-Profit Free Volunteers</div></div><div class="stat-icon">💰</div></div>
      `;

      // Admin References & Fake Reports Summary Card
      const refSlot = document.getElementById('admin-references-card');
      if (refSlot) {
        refSlot.innerHTML = `
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:16px;">
            <div class="card">
              <div class="card-header" style="margin-bottom:8px;">
                <h3 class="card-title">📚 AI &amp; Data References (2,27,790+ Photos)</h3>
                <a href="../references.html" class="btn btn-outline-green btn-sm">Open Full Page</a>
              </div>
              <div style="font-size:0.83rem; color:var(--text-secondary); display:flex; flex-direction:column; gap:5px;">
                <div>• <strong>Food-101:</strong> 101,000 Photos</div>
                <div>• <strong>Food Freshness:</strong> 70,000 Photos</div>
                <div>• <strong>Waste Segregation:</strong> 56,790 Photos (Total: <strong>2,27,790+ Photos</strong>)</div>
                <div>• <strong>APIs &amp; Media:</strong> India Post Pincode API (19,586 pincodes), NGO Darpan, Unsplash/Pexels</div>
              </div>
            </div>
            <div class="card">
              <div class="card-header" style="margin-bottom:8px;">
                <h3 class="card-title">🚩 Fake Donor Reports (${db.fakeReports.length})</h3>
              </div>
              ${db.fakeReports.length === 0
                ? `<div style="font-size:0.84rem; color:var(--text-muted);">No fake donor incidents reported yet.</div>`
                : `<div style="display:flex; flex-direction:column; gap:6px; max-height:130px; overflow-y:auto;">
                    ${db.fakeReports.map(r => `
                      <div style="font-size:0.8rem; background:#fef2f2; border:1px solid #fecaca; padding:6px 10px; border-radius:8px;">
                        <strong>${escapeHTML(r.donorName)}</strong> — ${escapeHTML(r.reason)} ${r.blocked ? '<span class="badge badge-red">BLOCKED</span>' : ''}
                      </div>
                    `).join('')}
                  </div>`
              }
            </div>
          </div>
        `;
      }

      const tabContent = document.getElementById('admin-tab-content');
      const q = (searchEl.value || '').trim().toLowerCase();
      const wFilter = wasteFilterEl ? wasteFilterEl.value : '';

      if (activeTab === 'ngo-messages') {
        let msgs = [...(db.ngoMessages || [])].sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
        if (q) {
          msgs = msgs.filter(msg =>
            (msg.foodName || '').toLowerCase().includes(q) ||
            (msg.ngoName || '').toLowerCase().includes(q) ||
            (msg.pincode || '').includes(q) ||
            (msg.volunteerName || '').toLowerCase().includes(q)
          );
        }
        tabContent.innerHTML = msgs.length === 0
          ? `<div class="empty-state"><h3>No Automated NGO Messages Yet</h3></div>`
          : `<div class="table-wrap"><table class="data-table">
              <thead><tr><th>Sent At</th><th>Food &amp; Servings</th><th>Pincode</th><th>Sent To NGO (SMS/WhatsApp)</th><th>Call / Reply Action</th><th>Volunteer</th><th>Pickup OTP</th></tr></thead>
              <tbody>
                ${msgs.map(msg => `
                  <tr>
                    <td>${formatDateTime(msg.sentAt)}</td>
                    <td><strong>${escapeHTML(msg.foodName)}</strong><br><small>${escapeHTML(msg.quantityKg)} Kg (${escapeHTML(msg.servings)} srv)</small></td>
                    <td>${escapeHTML(msg.pincode)}</td>
                    <td><strong>${escapeHTML(msg.ngoName)}</strong><br><small>📞 ${escapeHTML(msg.ngoPhone)}</small>${msg.escalated ? ' <span class="badge badge-yellow">Next Nearest</span>' : ''}</td>
                    <td>
                      <span class="badge ${msg.replyStatus.includes('YES') ? 'badge-green' : msg.replyStatus.includes('Rejected') ? 'badge-red' : 'badge-yellow'}">${escapeHTML(msg.replyStatus)}</span>
                      ${msg.replyStatus.includes('Calling') || msg.replyStatus.includes('Waiting') ? `
                        <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:6px;">
                          <button type="button" class="btn btn-primary btn-sm" data-admin-call-accept="${escapeHTML(msg.donationId)}">✅ Call Answered - Accept</button>
                          <button type="button" class="btn btn-outline-danger btn-sm" data-admin-call-reject="${escapeHTML(msg.donationId)}">❌ Call Not Answered - Reject</button>
                        </div>
                      ` : ''}
                    </td>
                    <td>${escapeHTML(msg.volunteerName || 'Assigning...')}</td>
                    <td><strong>${escapeHTML(msg.pickupOtp || '—')}</strong> <a href="../tracking.html?id=${encodeURIComponent(msg.donationId)}&viewAs=admin" class="btn btn-secondary btn-sm" style="margin-left:4px;">🛵 Track</a></td>
                  </tr>
                `).join('')}
              </tbody>
            </table></div>`;

        tabContent.querySelectorAll('[data-admin-call-accept]').forEach(btn => {
          btn.addEventListener('click', () => {
            const did = btn.getAttribute('data-admin-call-accept');
            const fresh = FoodWiseStorage.getDB();
            const d = fresh.donations.find(x => x.id === did);
            if (d) {
              d.ngoCallStatus = 'Call Answered - NGO Accepted';
              d.callCheckPassed = true;
              d.humanVerified = true;
              d.liveLocationShared = true;
              d.liveLocationStopped = false;
              d.trackingStage = 1;
              d.leg1Progress = 0.08;
              d.status = 'Accepted';
              d.statusHistory.push({ status: 'Accepted', timestamp: new Date().toISOString(), actor: d.ngoName || 'NGO Verification Call', note: 'Call answered — Live location shared with NGO volunteer.' });
            }
            const m = (fresh.ngoMessages || []).find(x => x.donationId === did);
            if (m) { m.replyStatus = 'YES - Accepted (Call Verified)'; m.repliedAt = new Date().toISOString(); }
            FoodWiseStorage.saveDB(fresh);
            showToast('NGO Accepted after call — Live location shared!');
            render();
          });
        });

        tabContent.querySelectorAll('[data-admin-call-reject]').forEach(btn => {
          btn.addEventListener('click', () => {
            const did = btn.getAttribute('data-admin-call-reject');
            const fresh = FoodWiseStorage.getDB();
            const d = fresh.donations.find(x => x.id === did);
            if (d) {
              d.ngoCallStatus = 'Call Not Answered - Rejected';
              d.liveLocationShared = false;
              d.status = 'Call Not Answered - Rejected';
              d.statusHistory.push({ status: 'Call Not Answered - Rejected', timestamp: new Date().toISOString(), actor: d.ngoName || 'NGO Verification Call', note: 'Call not answered — Live location NOT shared.' });
              const donorUser = fresh.users.find(u => u.id === d.donorId);
              if (donorUser) {
                donorUser.trustScore = Math.max(0, Number(donorUser.trustScore || 50) - 20);
                donorUser.fakeCount = Number(donorUser.fakeCount || 0) + 1;
              }
            }
            const m = (fresh.ngoMessages || []).find(x => x.donationId === did);
            if (m) { m.replyStatus = 'Rejected (Call Not Answered)'; m.repliedAt = new Date().toISOString(); }
            FoodWiseStorage.saveDB(fresh);
            showToast('Rejected — Call not answered, live location NOT shared.', 'warning');
            render();
          });
        });
        return;
      }

      if (activeTab === 'donors' || activeTab === 'receivers' || activeTab === 'ngos') {
        const targetRole = activeTab === 'donors' ? 'donor' : activeTab === 'receivers' ? 'receiver' : 'ngo';
        let users = db.users.filter(u => u.role === targetRole || (activeTab === 'donors' && u.role === 'volunteer_helper'));
        if (q) {
          users = users.filter(u =>
            u.fullName.toLowerCase().includes(q) ||
            (u.organizationName || '').toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q) ||
            (u.pincode || '').includes(q)
          );
        }
        tabContent.innerHTML = `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Name</th><th>Organization / Type</th><th>City &amp; Pincode</th><th>Trust Tier</th><th>Status</th></tr></thead>
              <tbody>
                ${users.slice(0, 60).map(u => {
                  const tr = getUserTrustInfo(u);
                  return `
                    <tr>
                      <td><strong>${escapeHTML(u.fullName)}</strong></td>
                      <td>${escapeHTML(u.organizationName)} <span class="badge badge-grey">${escapeHTML(u.organizationType || u.role.toUpperCase())}</span></td>
                      <td>${escapeHTML(u.city)} (${escapeHTML(u.pincode || '—')})</td>
                      <td><span class="badge ${tr.badgeCls}">${tr.category} (${tr.trustScore})</span></td>
                      <td><span class="badge ${u.blocked ? 'badge-red' : 'badge-green'}">${u.blocked ? 'Blocked' : 'Active'}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
        return;
      }

      if (activeTab === 'reports') {
        tabContent.innerHTML = `
          <div class="chart-grid">
            <div class="card"><h3 class="card-title" style="margin-bottom:12px;">Donations per Category</h3><div id="admin-inline-cat-chart"></div></div>
            <div class="card"><h3 class="card-title" style="margin-bottom:12px;">Zero-Waste &amp; Status Breakdown</h3><div id="admin-inline-status-chart"></div></div>
          </div>
        `;
        renderAdminChartsInto('admin-inline-cat-chart', 'admin-inline-status-chart', db);
        return;
      }

      let list = [...db.donations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      if (activeTab === 'animal-donations') {
        list = list.filter(d => d.donationTarget === 'animal' || ['Donated to Animal Shelter', 'Delivered to Animal Shelter', 'Shelter Confirmed'].includes(d.status));
      } else if (wFilter === 'human') {
        list = list.filter(d => d.donationTarget !== 'animal' && d.donationTarget !== 'compost' && d.status !== 'Composted');
      } else if (wFilter === 'animal') {
        list = list.filter(d => d.donationTarget === 'animal' || ['Donated to Animal Shelter', 'Delivered to Animal Shelter', 'Shelter Confirmed'].includes(d.status));
      } else if (wFilter === 'compost') {
        list = list.filter(d => d.donationTarget === 'compost' || d.status === 'Composted');
      }

      if (q) {
        list = list.filter(d =>
          d.foodName.toLowerCase().includes(q) ||
          (d.venueName || '').toLowerCase().includes(q) ||
          d.city.toLowerCase().includes(q) ||
          (d.pincode || '').includes(q) ||
          d.status.toLowerCase().includes(q)
        );
      }

      tabContent.innerHTML = list.length === 0
        ? `<div class="empty-state"><h3>No Donations Match Current Filter</h3></div>`
        : `<div class="table-wrap"><table class="data-table">
            <thead><tr><th>Food Item</th><th>Stream</th><th>Donor / Org</th><th>City / Pin</th><th>Kg &amp; Servings</th><th>Status</th><th>Details</th></tr></thead>
            <tbody>
              ${list.map(d => `
                <tr>
                  <td><strong>${escapeHTML(d.foodName)}</strong></td>
                  <td><span class="badge ${d.donationTarget === 'animal' ? 'badge-animal' : d.donationTarget === 'compost' ? 'badge-grey' : 'badge-green'}">${escapeHTML((d.donationTarget || 'human').toUpperCase())}</span></td>
                  <td>${escapeHTML(d.venueName || d.donorName)}</td>
                  <td>${escapeHTML(d.city)} (${escapeHTML(d.pincode || '—')})</td>
                  <td><strong>${escapeHTML(d.quantityKg)} Kg</strong> (${escapeHTML(d.servings)} srv)</td>
                  <td>${renderStatusBadge(d.status)}</td>
                  <td><a href="../tracking.html?id=${encodeURIComponent(d.id)}&viewAs=admin" class="btn btn-primary btn-sm">🛵 Track</a> <a href="../donation-details.html?id=${encodeURIComponent(d.id)}" class="btn btn-secondary btn-sm">View</a></td>
                </tr>
              `).join('')}
            </tbody>
          </table></div>`;
    }

    document.querySelectorAll('[data-admin-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-admin-tab');
        document.querySelectorAll('[data-admin-tab]').forEach(b => b.classList.toggle('active', b === btn));
        render();
      });
    });

    searchEl.addEventListener('input', render);
    if (wasteFilterEl) wasteFilterEl.addEventListener('change', render);
    render();
  }

  function initAdminUsersPage() {
    const user = requireAuth('admin');
    if (!user) return;
    renderDashboardChrome(user, 'users', 'Manage Users & Shelters');
    setupModalCloseHandlers();

    const searchEl = document.getElementById('admin-user-search');
    const roleEl = document.getElementById('admin-user-role');

    const addModalBtn = document.getElementById('open-add-user-modal-btn');
    const addRoleSel = document.getElementById('add-u-role');
    const addOrgTypeSel = document.getElementById('add-u-org-type');
    const addPinEl = document.getElementById('add-u-pincode');

    function syncAddModalFields() {
      const r = addRoleSel.value;
      document.getElementById('add-u-rec-fields').style.display = r === 'receiver' ? 'grid' : 'none';
      const isAnimal = r === 'receiver' && FoodWiseStorage.ANIMAL_SHELTER_TYPES.includes(addOrgTypeSel.value);
      document.getElementById('add-u-animal-food-wrap').style.display = isAnimal ? 'flex' : 'none';
    }

    if (addModalBtn) {
      addModalBtn.addEventListener('click', () => { syncAddModalFields(); openModal('add-user-modal'); });
      addRoleSel.addEventListener('change', syncAddModalFields);
      addOrgTypeSel.addEventListener('change', syncAddModalFields);

      async function lookupAddPin() {
        const pin = addPinEl.value.trim();
        if (!/^[1-8][0-9]{5}$/.test(pin)) return;
        const info = await FoodWisePincode.lookupPincode(pin);
        if (info.valid) {
          document.getElementById('add-u-area').value = info.area.replace(/[^A-Za-z ]/g, ' ').trim();
          document.getElementById('add-u-city').value = info.district.replace(/[^A-Za-z ]/g, ' ').trim();
          document.getElementById('add-u-district').value = info.district;
          document.getElementById('add-u-state').value = info.state;
          showToast(`Pincode resolved: ${info.district}, ${info.state}`);
        } else {
          showPopup(info.error, 'Invalid Pincode', 'error');
        }
      }

      document.getElementById('add-u-pin-lookup').addEventListener('click', lookupAddPin);
      addPinEl.addEventListener('blur', () => { if (addPinEl.value.trim().length === 6) lookupAddPin(); });

      document.getElementById('add-user-form').addEventListener('submit', e => {
        e.preventDefault();
        const nameEl = document.getElementById('add-u-name');
        const orgEl = document.getElementById('add-u-org');
        const phoneEl = document.getElementById('add-u-phone');
        const emailEl = document.getElementById('add-u-email');
        const cityEl = document.getElementById('add-u-city');
        const countEl = document.getElementById('add-u-count');

        if (!validateWordsOnly(nameEl, 'Person Name', 'Rithik')) return;
        if (!validateWordsOnly(orgEl, 'Orphanage / Organization Name', 'Halebidu Hope Home')) return;
        const cleanPhone = validatePhoneField(phoneEl);
        if (!cleanPhone) return;
        if (!validateEmailField(emailEl)) return;
        if (!validatePositiveNumber(addPinEl, 'Pincode', true)) return;
        if (!validateWordsOnly(cityEl, 'City / Village', 'Yelahanka')) return;

        const role = addRoleSel.value;
        if (role === 'receiver' && !validatePositiveNumber(countEl, 'Capacity', true)) return;

        const db = FoodWiseStorage.getDB();
        const email = emailEl.value.trim();
        if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
          showPopup('Email already exists.', 'Duplicate Email', 'error');
          return;
        }

        const orgType = addOrgTypeSel.value;
        const isAnimal = role === 'receiver' && FoodWiseStorage.ANIMAL_SHELTER_TYPES.includes(orgType);

        const newUser = {
          id: FoodWiseStorage.generateId(role),
          fullName: nameEl.value.trim(),
          email,
          password: document.getElementById('add-u-pass').value || 'demo123',
          phone: cleanPhone,
          role,
          organizationName: orgEl.value.trim(),
          address: document.getElementById('add-u-address').value.trim(),
          area: document.getElementById('add-u-area').value.trim(),
          city: cityEl.value.trim(),
          pincode: addPinEl.value.trim(),
          district: document.getElementById('add-u-district').value.trim(),
          state: document.getElementById('add-u-state').value.trim(),
          trustScore: 70,
          successCount: 1,
          fakeCount: 0,
          blocked: false,
          createdAt: new Date().toISOString()
        };

        if (role === 'donor') newUser.venueName = newUser.organizationName;
        else if (role === 'receiver') {
          newUser.organizationType = orgType;
          newUser.receiverCategory = isAnimal ? 'animal' : 'human';
          newUser.numberOfPeople = Number(countEl.value) || 40;
          if (isAnimal) {
            newUser.numberOfAnimals = newUser.numberOfPeople;
            newUser.foodAccepted = document.getElementById('add-u-animal-food').value;
          }
        }

        db.users.unshift(newUser);
        FoodWiseStorage.saveDB(db);
        closeModal('add-user-modal');
        e.target.reset();
        showToast('Added ' + newUser.organizationName + '!');
        render();
      });
    }

    function render() {
      const db = FoodWiseStorage.getDB();
      const q = (searchEl.value || '').trim().toLowerCase();
      const roleFilter = roleEl.value;

      let users = [...db.users];
      if (roleFilter) users = users.filter(u => u.role === roleFilter);
      if (q) {
        users = users.filter(u =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.organizationName || '').toLowerCase().includes(q) ||
          (u.pincode || '').includes(q) ||
          u.city.toLowerCase().includes(q)
        );
      }

      const container = document.getElementById('admin-users-table');
      if (users.length === 0) {
        container.innerHTML = `<div class="empty-state"><h3>No Users Match Filters</h3></div>`;
        return;
      }

      container.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Role / Type</th><th>Organization</th><th>City / Pincode</th><th>Trust</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${users.slice(0, 60).map(u => {
                const tr = getUserTrustInfo(u);
                return `
                  <tr>
                    <td><strong>${escapeHTML(u.fullName)}</strong><div style="font-size:0.75rem; color:var(--text-muted);">${escapeHTML(u.email)}</div></td>
                    <td><span class="badge ${u.role === 'admin' ? 'badge-purple' : u.role === 'ngo' ? 'badge-blue' : FoodWisePincode.isAnimalOrg(u) ? 'badge-animal' : u.role === 'receiver' ? 'badge-yellow' : 'badge-green'}">${escapeHTML(u.organizationType || u.role.toUpperCase())}</span></td>
                    <td>${escapeHTML(u.organizationName || u.venueName || '—')}</td>
                    <td>${escapeHTML(u.city)} (${escapeHTML(u.pincode || '—')})</td>
                    <td><span class="badge ${tr.badgeCls}">${tr.category} (${tr.trustScore})</span></td>
                    <td><span class="badge ${u.blocked ? 'badge-red' : 'badge-green'}">${u.blocked ? 'Blocked' : 'Active'}</span></td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="btn btn-secondary btn-sm" data-view-user="${escapeHTML(u.id)}">View</button>
                        ${u.id !== user.id && u.role !== 'admin' ? `
                          <button type="button" class="btn btn-warning btn-sm" data-block-user="${escapeHTML(u.id)}">${u.blocked ? 'Unblock' : 'Block'}</button>
                          <button type="button" class="btn btn-outline-danger btn-sm" data-delete-user="${escapeHTML(u.id)}">Delete</button>
                        ` : '<span class="badge badge-grey">Protected</span>'}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('[data-view-user]').forEach(btn => btn.addEventListener('click', () => {
        const u = db.users.find(x => x.id === btn.getAttribute('data-view-user'));
        if (!u) return;
        document.getElementById('view-user-body').innerHTML = `
          <div class="spec-list">
            <div class="spec-item"><div class="spec-item-label">Full Name</div><div class="spec-item-value">${escapeHTML(u.fullName)}</div></div>
            <div class="spec-item"><div class="spec-item-label">Role</div><div class="spec-item-value">${escapeHTML(u.role.toUpperCase())}</div></div>
            <div class="spec-item"><div class="spec-item-label">Email</div><div class="spec-item-value">${escapeHTML(u.email)}</div></div>
            <div class="spec-item"><div class="spec-item-label">Phone</div><div class="spec-item-value">${escapeHTML(u.phone)}</div></div>
            <div class="spec-item"><div class="spec-item-label">Organization</div><div class="spec-item-value">${escapeHTML(u.organizationName)}</div></div>
            <div class="spec-item"><div class="spec-item-label">Pincode / District</div><div class="spec-item-value">${escapeHTML(u.pincode || '—')} • ${escapeHTML(u.district || u.city)}, ${escapeHTML(u.state || '')}</div></div>
          </div>
        `;
        openModal('view-user-modal');
      }));

      container.querySelectorAll('[data-block-user]').forEach(btn => btn.addEventListener('click', () => {
        const freshDb = FoodWiseStorage.getDB();
        const target = freshDb.users.find(x => x.id === btn.getAttribute('data-block-user'));
        if (!target) return;
        target.blocked = !target.blocked;
        if (!target.blocked) target.fakeCount = 0;
        FoodWiseStorage.saveDB(freshDb);
        showToast(target.blocked ? `Blocked ${target.fullName}` : `Unblocked ${target.fullName}`);
        render();
      }));

      container.querySelectorAll('[data-delete-user]').forEach(btn => btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-delete-user');
        const target = db.users.find(x => x.id === targetId);
        if (!target || !confirm(`Delete user "${target.fullName}"?`)) return;
        const freshDb = FoodWiseStorage.getDB();
        freshDb.users = freshDb.users.filter(x => x.id !== targetId);
        FoodWiseStorage.saveDB(freshDb);
        showToast('User deleted.');
        render();
      }));
    }

    searchEl.addEventListener('input', render);
    roleEl.addEventListener('change', render);
    render();
  }

  function initAdminReportsPage() {
    const user = requireAuth('admin');
    if (!user) return;
    renderDashboardChrome(user, 'reports', 'Zero-Waste Reports & Analytics');

    const db = FoodWiseStorage.getDB();
    const m = computeMetrics(db);

    const kpiSlot = document.getElementById('admin-reports-kpis');
    if (kpiSlot) {
      kpiSlot.innerHTML = `
        <div class="stat-card"><div><div class="stat-label">Food Saved (Humans)</div><div class="stat-value">${m.foodSavedHumansKg} Kg</div></div><div class="stat-icon">🏠</div></div>
        <div class="stat-card"><div><div class="stat-label">Food Saved (Animals)</div><div class="stat-value">${m.foodSavedAnimalsKg} Kg</div></div><div class="stat-icon">🐄</div></div>
        <div class="stat-card"><div><div class="stat-label">Food Composted</div><div class="stat-value">${m.foodCompostedKg} Kg</div></div><div class="stat-icon">🌱</div></div>
        <div class="stat-card"><div><div class="stat-label">Total Zero Waste</div><div class="stat-value">${m.totalZeroWasteKg} Kg</div></div><div class="stat-icon">♻️</div></div>
        <div class="stat-card"><div><div class="stat-label">Delivery Cost Saved</div><div class="stat-value">Rs. ${m.deliveryCostSavedRs}</div></div><div class="stat-icon">💰</div></div>
      `;
    }

    renderAdminChartsInto('chart-category', 'chart-status', db);

    const expiredOrUnmatched = db.donations.filter(d =>
      ['No Receiver Found - Donor Action Required', 'Expired', 'Disposed Safely', 'Donated to Animal Shelter', 'Shelter Confirmed', 'Composted', 'Unsuitable'].includes(d.status)
    );

    const expSlot = document.getElementById('admin-expired-list');
    expSlot.innerHTML = expiredOrUnmatched.length === 0
      ? `<div class="empty-state"><h3>No Expired or Zero-Waste Redirected Donations</h3></div>`
      : `<div class="table-wrap"><table class="data-table">
          <thead><tr><th>Food Name</th><th>Donor / Venue</th><th>City / Pincode</th><th>Kg &amp; Servings</th><th>Deadline</th><th>Current Status</th><th>Details</th></tr></thead>
          <tbody>
            ${expiredOrUnmatched.map(d => `
              <tr>
                <td><strong>${escapeHTML(d.foodName)}</strong></td>
                <td>${escapeHTML(d.venueName)}</td>
                <td>${escapeHTML(d.city)} (${escapeHTML(d.pincode || '—')})</td>
                <td>${escapeHTML(d.quantityKg)} Kg (${escapeHTML(d.servings)} srv)</td>
                <td>${escapeHTML(formatDateTime(d.pickupDeadline))}</td>
                <td>${renderStatusBadge(d.status)}</td>
                <td><a href="../donation-details.html?id=${encodeURIComponent(d.id)}" class="btn btn-secondary btn-sm">View</a></td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>`;
  }

  global.FoodWiseAdmin = {
    initAdminDashboard,
    initAdminUsersPage,
    initAdminReportsPage
  };
})(window);
