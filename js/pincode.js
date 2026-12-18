/* ==========================================================================
   FoodWise — All-India Pincode Search (19,586 India Post Pincodes)
   Search Order: 1. Exact Pincode/Village -> 2. Taluk -> 3. District -> 4. State
   ========================================================================== */

(function (global) {
  'use strict';

  const QUICK_PINCODES = [
    { label: 'Yelahanka 560064', pincode: '560064' },
    { label: 'Mandya 571401', pincode: '571401' },
    { label: 'Halebidu 562114', pincode: '562114' },
    { label: 'Madurai 625001', pincode: '625001' },
    { label: 'Chennai 600001', pincode: '600001' },
    { label: 'Mumbai 400001', pincode: '400001' },
    { label: 'Delhi 110001', pincode: '110001' }
  ];

  const INVALID_PIN_MSG = 'Invalid Pincode. India has 19,586 pincodes. Please enter valid 6-digit pincode.';

  function normalizeDistrict(d) {
    const clean = String(d || '').trim().toLowerCase().replace(/\s+district$/i, '');
    if (!clean) return '';
    if (clean.includes('bengaluru rural') || clean.includes('bangalore rural')) return 'bengaluru rural';
    if (clean.includes('bengaluru') || clean.includes('bangalore')) return 'bengaluru urban';
    if (clean.includes('mumbai')) return 'mumbai';
    if (clean.includes('delhi')) return 'delhi';
    if (clean.includes('chennai')) return 'chennai';
    if (clean.includes('madurai')) return 'madurai';
    if (clean.includes('coimbatore')) return 'coimbatore';
    if (clean.includes('tiruchirappalli') || clean.includes('trichy')) return 'tiruchirappalli';
    if (clean.includes('hyderabad')) return 'hyderabad';
    if (clean.includes('hassan')) return 'hassan';
    if (clean.includes('mandya')) return 'mandya';
    if (clean.includes('mysuru') || clean.includes('mysore')) return 'mysuru';
    if (clean.includes('hubballi') || clean.includes('dharwad')) return 'dharwad';
    if (clean.includes('belagavi') || clean.includes('belgaum')) return 'belagavi';
    if (clean.includes('kalaburagi') || clean.includes('gulbarga')) return 'kalaburagi';
    if (clean.includes('vijayapura') || clean.includes('bijapur')) return 'vijayapura';
    if (clean.includes('shivamogga') || clean.includes('shimoga')) return 'shivamogga';
    if (clean.includes('tumakuru') || clean.includes('tumkur')) return 'tumakuru';
    if (clean.includes('mangaluru') || clean.includes('dakshina kannada')) return 'dakshina kannada';
    if (clean.includes('pune')) return 'pune';
    if (clean.includes('kolkata')) return 'kolkata';
    return clean;
  }

  function normalizeTaluk(t) {
    return String(t || '')
      .trim()
      .toLowerCase()
      .replace(/\s+(taluk|taluka|tehsil|mandal|block)$/i, '')
      .trim();
  }

  // Background fallback when India Post API is slow or unreachable
  function silentFallbackRegion(pincode) {
    if (FoodWiseStorage.OFFLINE_PINCODES[pincode]) {
      return { ...FoodWiseStorage.OFFLINE_PINCODES[pincode], valid: true };
    }
    const db = FoodWiseStorage.getDB();
    const matchedUser = db.users.find(u => String(u.pincode || '').trim() === pincode);
    if (matchedUser) {
      return {
        valid: true,
        pincode,
        area: matchedUser.area || matchedUser.city,
        areas: [matchedUser.area || matchedUser.city],
        taluk: matchedUser.taluk || '',
        district: matchedUser.district || matchedUser.city,
        state: matchedUser.state || 'Karnataka',
        country: matchedUser.country || 'India'
      };
    }

    if (pincode.startsWith('9') || pincode.startsWith('0')) {
      return { valid: false, error: INVALID_PIN_MSG };
    }

    const first = pincode[0];
    const firstTwo = pincode.slice(0, 2);
    let state = 'Karnataka';
    let district = 'Bengaluru Urban';
    let taluk = '';
    if (first === '1') { state = 'Delhi'; district = 'Central Delhi'; }
    else if (first === '2') { state = 'Uttar Pradesh'; district = 'Lucknow'; }
    else if (first === '3') { state = 'Gujarat'; district = 'Ahmedabad'; }
    else if (firstTwo === '40' || firstTwo === '41' || firstTwo === '42' || firstTwo === '43' || firstTwo === '44') {
      state = 'Maharashtra';
      district = firstTwo === '41' ? 'Pune' : firstTwo === '44' ? 'Nagpur' : 'Mumbai';
    } else if (firstTwo === '50') { state = 'Telangana'; district = 'Hyderabad'; }
    else if (firstTwo === '56') {
      state = 'Karnataka';
      district = pincode.startsWith('562') ? 'Bengaluru Rural' : 'Bengaluru Urban';
      if (pincode.startsWith('56006')) taluk = 'Yelahanka Taluk';
    } else if (firstTwo === '57') {
      state = 'Karnataka';
      district = pincode.startsWith('573') ? 'Hassan' : pincode.startsWith('5714') ? 'Mandya' : 'Mysuru';
    } else if (firstTwo === '58' || firstTwo === '59') {
      state = 'Karnataka';
      district = firstTwo === '59' ? 'Belagavi' : 'Dharwad';
    } else if (first === '6') {
      if (firstTwo === '68' || firstTwo === '67' || firstTwo === '69') { state = 'Kerala'; district = 'Ernakulam'; }
      else {
        state = 'Tamil Nadu';
        district = firstTwo === '62' ? 'Madurai' : firstTwo === '64' ? 'Coimbatore' : 'Chennai';
      }
    } else if (first === '7') { state = 'West Bengal'; district = 'Kolkata'; }
    else if (first === '8') { state = 'Bihar'; district = 'Patna'; }

    return {
      valid: true,
      pincode,
      area: 'Post Office ' + pincode,
      areas: ['Post Office ' + pincode],
      taluk,
      district,
      state,
      country: 'India'
    };
  }

  async function lookupPincode(rawPin) {
    const pincode = String(rawPin || '').trim();
    if (!/^[1-8][0-9]{5}$/.test(pincode)) {
      return { valid: false, error: INVALID_PIN_MSG };
    }

    const cache = FoodWiseStorage.getPincodeCache();
    const cached = cache.find(c => c.pincode === pincode);
    if (cached) {
      const known = FoodWiseStorage.OFFLINE_PINCODES[pincode];
      const mergedAreas = known && known.areas ? known.areas : (cached.areas || [cached.area]);
      return {
        valid: true,
        fromCache: true,
        pincode: cached.pincode,
        area: cached.area,
        areas: mergedAreas,
        taluk: (known && known.taluk) || cached.taluk || '',
        district: cached.district,
        state: cached.state,
        country: cached.country || 'India'
      };
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!resp.ok) throw new Error('API HTTP ' + resp.status);
      const data = await resp.json();
      const firstEntry = Array.isArray(data) ? data[0] : null;
      if (
        !firstEntry ||
        firstEntry.Status !== 'Success' ||
        !Array.isArray(firstEntry.PostOffice) ||
        firstEntry.PostOffice.length === 0
      ) {
        return { valid: false, error: INVALID_PIN_MSG };
      }

      const po = firstEntry.PostOffice[0];
      const areas = [...new Set(firstEntry.PostOffice.map(p => p.Name))];
      const known = FoodWiseStorage.OFFLINE_PINCODES[pincode];
      const apiTaluk = po.Block && po.Block !== 'NA' ? `${po.Block} Taluk` : '';
      const result = {
        valid: true,
        pincode,
        area: po.Name,
        areas: known && known.areas ? [...new Set([...areas, ...known.areas])] : areas,
        taluk: (known && known.taluk) || apiTaluk,
        district: po.District,
        state: po.State,
        country: 'India'
      };
      FoodWiseStorage.savePincodeToCache(result);
      return result;
    } catch (err) {
      return silentFallbackRegion(pincode);
    }
  }

  async function lookupCityOrVillage(query) {
    const q = String(query || '').trim();
    const qLower = q.toLowerCase();
    const db = FoodWiseStorage.getDB();
    const receivers = db.users.filter(u => u.role === 'receiver' && !u.blocked);

    const localHits = receivers.filter(u =>
      (u.city || '').toLowerCase().includes(qLower) ||
      (u.area || '').toLowerCase().includes(qLower) ||
      (u.taluk || '').toLowerCase().includes(qLower) ||
      (u.district || '').toLowerCase().includes(qLower) ||
      (u.state || '').toLowerCase().includes(qLower) ||
      (u.country || '').toLowerCase().includes(qLower) ||
      (u.address || '').toLowerCase().includes(qLower)
    );

    if (localHits.length > 0) {
      const top = localHits[0];
      return {
        valid: true,
        isVillageSearch: true,
        villageQuery: q,
        pincode: top.pincode || '',
        area: top.area || q,
        areas: [...new Set(localHits.slice(0, 12).map(h => h.area || h.city))],
        taluk: top.taluk || '',
        district: top.district || top.city,
        state: top.state || top.city,
        country: top.country || 'India'
      };
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const resp = await fetch(`https://api.postalpincode.in/postoffice/${encodeURIComponent(q)}`, { signal: controller.signal });
      clearTimeout(timer);
      if (resp.ok) {
        const data = await resp.json();
        const entry = Array.isArray(data) ? data[0] : null;
        if (entry && entry.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
          const po = entry.PostOffice[0];
          const taluk = po.Block && po.Block !== 'NA' ? `${po.Block} Taluk` : '';
          return {
            valid: true,
            isVillageSearch: true,
            villageQuery: q,
            pincode: po.Pincode,
            area: po.Name,
            areas: entry.PostOffice.slice(0, 12).map(p => p.Name),
            taluk,
            district: po.District,
            state: po.State,
            country: 'India'
          };
        }
      }
    } catch (err) {}

    return {
      valid: false,
      error: `No city, village, or pincode match found for "${q}". Try entering a 6-digit Pincode or city name.`
    };
  }

  function getMatchLevel(targetInfo, org) {
    const tPin = String(targetInfo.pincode || '').trim();
    const tTaluk = normalizeTaluk(targetInfo.taluk);
    const tDist = normalizeDistrict(targetInfo.district);
    const tState = String(targetInfo.state || '').trim().toLowerCase();
    const tCountry = String(targetInfo.country || '').trim().toLowerCase();
    const vQuery = String(targetInfo.villageQuery || '').trim().toLowerCase();

    const oPin = String(org.pincode || '').trim();
    const oTaluk = normalizeTaluk(org.taluk);
    const oDist = normalizeDistrict(org.district || org.city);
    const oState = String(org.state || '').trim().toLowerCase();
    const oCountry = String(org.country || 'India').trim().toLowerCase();

    const villageTextHit = vQuery && (
      (org.area || '').toLowerCase().includes(vQuery) ||
      (org.address || '').toLowerCase().includes(vQuery) ||
      (org.city || '').toLowerCase().includes(vQuery) ||
      (org.country || '').toLowerCase().includes(vQuery)
    );

    if ((tPin && oPin && tPin === oPin) || villageTextHit) {
      return { level: 1, label: 'Very Near - Same Area', badgeCls: 'badge-green' };
    }
    if (tTaluk && oTaluk && tTaluk === oTaluk) {
      return { level: 2, label: 'Nearby - Same Taluk', badgeCls: 'badge-yellow' };
    }
    if (tDist && oDist && tDist === oDist) {
      return { level: 3, label: 'Nearby - Same District', badgeCls: 'badge-blue' };
    }
    if (tState && oState && tState === oState) {
      return { level: 4, label: 'Same State', badgeCls: 'badge-grey' };
    }
    if (tCountry && oCountry && tCountry === oCountry) {
      return { level: 5, label: org.state || org.country, badgeCls: 'badge-grey' };
    }
    return { level: 6, label: org.country || 'International', badgeCls: 'badge-grey' };
  }

  function isAnimalOrg(u) {
    return (
      u.receiverCategory === 'animal' ||
      FoodWiseStorage.ANIMAL_SHELTER_TYPES.includes(u.organizationType)
    );
  }

  function findNearbyReceivers(pinInfo, options = {}) {
    const db = FoodWiseStorage.getDB();
    const category = options.category || 'all';
    const typeFilter = options.typeFilter || '';
    const countryFilter = options.countryFilter || '';
    const stateFilter = options.stateFilter || '';
    const districtFilter = options.districtFilter || '';
    const includeAll = Boolean(options.includeAll);

    let receivers = db.users.filter(u => u.role === 'receiver' && !u.blocked);
    if (category === 'human') receivers = receivers.filter(u => !isAnimalOrg(u));
    else if (category === 'animal') receivers = receivers.filter(u => isAnimalOrg(u));
    if (typeFilter) receivers = receivers.filter(u => u.organizationType === typeFilter);
    if (countryFilter) receivers = receivers.filter(u => (u.country || 'India') === countryFilter);
    if (stateFilter) receivers = receivers.filter(u => (u.state || '') === stateFilter);
    if (districtFilter) receivers = receivers.filter(u => (u.district || '') === districtFilter);

    return receivers
      .map(org => {
        const match = pinInfo ? getMatchLevel(pinInfo, org) : { level: 5, label: `${org.city}, ${org.country || 'India'}`, badgeCls: 'badge-grey' };
        return { org, match };
      })
      .filter(item => includeAll || item.match.level <= 4)
      .sort((a, b) => a.match.level - b.match.level);
  }

  function findNearbyNGOs(pinInfo, cityHint) {
    const db = FoodWiseStorage.getDB();
    const ngos = db.users.filter(u => u.role === 'ngo' && !u.blocked);
    return ngos
      .map(ngo => {
        const match = pinInfo ? getMatchLevel(pinInfo, ngo) : { level: 5, label: ngo.city, badgeCls: 'badge-grey' };
        const sameCity = cityHint && (ngo.city || '').toLowerCase() === cityHint.toLowerCase();
        const sortRank = match.level === 1 ? 1 : sameCity ? 1.5 : match.level;
        return { ngo, match, sortRank, sameCity };
      })
      .sort((a, b) => a.sortRank - b.sortRank);
  }

  function tr(key, fallback) {
    return (global.FoodWiseI18n && global.FoodWiseI18n.t) ? global.FoodWiseI18n.t(key) : fallback;
  }

  function td(val) {
    return (global.FoodWiseI18n && global.FoodWiseI18n.translateData) ? global.FoodWiseI18n.translateData(val) : String(val || '');
  }

  function ta(addr) {
    return (global.FoodWiseI18n && global.FoodWiseI18n.translateAddress) ? global.FoodWiseI18n.translateAddress(addr) : String(addr || '');
  }

  function haversineKm(a, b) {
    const toRad = x => (x * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b[0] - a[0]);
    const dLng = toRad(b[1] - a[1]);
    const h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  let orgLocMap = null;
  function openOrgLocationModal(org, refInfo) {
    const escapeHTML = FoodWiseApp.escapeHTML;
    const base = getCoordsForPincode(org.pincode || '560001');
    const lat = Number(org.lat || base[0]);
    const lng = Number(org.lng || base[1]);

    let modal = document.getElementById('fw-org-location-modal');
    if (!modal) {
      const div = document.createElement('div');
      div.innerHTML = `
        <div class="modal-backdrop" id="fw-org-location-modal" style="z-index:4500;">
          <div class="modal-dialog" style="max-width:560px;">
            <div class="modal-header">
              <h3 id="fw-loc-modal-title">📍 Location</h3>
              <button type="button" class="modal-close" id="fw-loc-close">&times;</button>
            </div>
            <div id="fw-loc-details" style="font-size:0.86rem; color:var(--text-secondary); margin-bottom:10px;"></div>
            <div id="fw-loc-map-box" class="pickup-mini-map" style="height:260px;"></div>
            <div class="modal-footer" style="justify-content:space-between;">
              <a id="fw-loc-gmaps-link" href="#" target="_blank" rel="noopener" class="btn btn-primary">${escapeHTML(tr('btn_directions', '🧭 Get Directions'))}</a>
              <button type="button" class="btn btn-secondary" id="fw-loc-ok">OK</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(div);
      modal = document.getElementById('fw-org-location-modal');
      document.getElementById('fw-loc-close').addEventListener('click', () => modal.classList.remove('open'));
      document.getElementById('fw-loc-ok').addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
    }

    const refCoords = refInfo && refInfo.pincode ? getCoordsForPincode(refInfo.pincode) : getCoordsForPincode('560001');
    const approxKm = Math.max(0.4, haversineKm(refCoords, [lat, lng])).toFixed(1);

    document.getElementById('fw-loc-modal-title').textContent = `📍 ${org.organizationName}`;
    document.getElementById('fw-loc-details').innerHTML = `
      <div><strong>${escapeHTML(ta(org.address))}</strong></div>
      <div>${escapeHTML(td(org.area || org.city))} • ${escapeHTML(td(org.district || org.city))}, ${escapeHTML(td(org.state || ''))} — <strong>${escapeHTML(org.pincode)}</strong></div>
      <div style="margin-top:4px; color:var(--green-700); font-weight:700;">
        📏 ${escapeHTML(tr('lbl_distance', 'Approx Distance'))}: <span id="fw-loc-dist-val">${approxKm} km</span> (${lat.toFixed(4)}, ${lng.toFixed(4)})
      </div>
    `;
    document.getElementById('fw-loc-gmaps-link').href = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    document.getElementById('fw-loc-gmaps-link').textContent = tr('btn_directions', '🧭 Get Directions');

    modal.classList.add('open');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        const dKm = Math.max(0.2, haversineKm([pos.coords.latitude, pos.coords.longitude], [lat, lng])).toFixed(1);
        const dv = document.getElementById('fw-loc-dist-val');
        if (dv) dv.textContent = `${dKm} km from your GPS`;
      }, () => {}, { timeout: 3000 });
    }

    setTimeout(() => {
      const box = document.getElementById('fw-loc-map-box');
      if (!box) return;
      if (typeof L === 'undefined') {
        box.innerHTML = `<div style="padding:20px; text-align:center;">📍 ${escapeHTML(org.organizationName)} (${lat.toFixed(5)}, ${lng.toFixed(5)})</div>`;
        return;
      }
      if (orgLocMap) { orgLocMap.remove(); orgLocMap = null; }
      orgLocMap = L.map('fw-loc-map-box').setView([lat, lng], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(orgLocMap);
      L.marker([lat, lng]).addTo(orgLocMap).bindPopup(`<strong>${escapeHTML(org.organizationName)}</strong><br>${escapeHTML(org.pincode)}`).openPopup();
    }, 120);
  }

  function renderOrgCard(org, match, donateHrefPrefix) {
    const escapeHTML = FoodWiseApp.escapeHTML;
    const isAnimal = isAnimalOrg(org);
    const acceptedLabel = td(org.foodAccepted || (isAnimal ? 'Veg Only' : 'Safe Human Food'));
    const countLabel = isAnimal
      ? `${org.numberOfAnimals || org.numberOfPeople || 50} ${tr('lbl_animals', 'Animals')} (${acceptedLabel})`
      : `${org.numberOfPeople || 30} ${tr('lbl_people', 'People')} (${acceptedLabel})`;
    const donateHref = donateHrefPrefix || 'donor/add-donation.html';

    let thumbSrc = 'images/orphanage.jpg';
    if (isAnimal) {
      thumbSrc = org.organizationType === 'Cow Shelter' ? 'images/goshala.jpg' : 'images/pig-shed.jpg';
    } else if (org.organizationType === 'Old-Age Home') {
      thumbSrc = 'images/oldage-home.jpg';
    } else if (org.organizationType === 'Shelter') {
      thumbSrc = 'images/shelter-home.jpg';
    }

    const typeTranslated = td(org.organizationType || 'Shelter');
    const matchTranslated = td(match.label);
    const addrTranslated = ta(org.address);
    const areaTranslated = ta(org.area || org.city);
    const talukTranslated = org.taluk ? td(org.taluk) : '';
    const distTranslated = td(org.district || org.city);
    const stateTranslated = td(org.state || '');

    return `
      <div class="card card-3d pincode-org-card">
        <img src="${FoodWiseApp.resolveAssetPath(thumbSrc)}" alt="${escapeHTML(org.organizationName)}" class="pincode-thumb" loading="lazy">
        <div style="flex:1; min-width:0; display:flex; flex-direction:column;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
            <div>
              <h3 style="font-size:0.98rem;">${escapeHTML(org.organizationName)}</h3>
              <span class="badge ${isAnimal ? 'badge-animal' : 'badge-green'}" style="margin-top:4px;">${escapeHTML(typeTranslated)}</span>
            </div>
            <span class="badge ${match.badgeCls}">${escapeHTML(matchTranslated)}</span>
          </div>
          <div style="font-size:0.81rem; color:var(--text-secondary); display:flex; flex-direction:column; gap:3px; margin-bottom:10px;">
            <div>📍 ${escapeHTML(addrTranslated)}</div>
            <div>🏘️ ${escapeHTML(areaTranslated)}${talukTranslated ? ' • ' + escapeHTML(talukTranslated) : ''}</div>
            <div>🇮🇳 ${escapeHTML(org.pincode)} • ${escapeHTML(distTranslated)}, ${escapeHTML(stateTranslated)}</div>
            <div>👥 ${escapeHTML(tr('lbl_capacity', 'Capacity'))}: <strong>${escapeHTML(countLabel)}</strong></div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto;">
            <a href="tel:${escapeHTML(org.phone)}" class="btn btn-outline-green btn-sm">${escapeHTML(tr('btn_call', '📞 Call'))}</a>
            <button type="button" class="btn btn-secondary btn-sm" data-view-org="${escapeHTML(org.id)}">${escapeHTML(tr('btn_details', 'Details'))}</button>
            <button type="button" class="btn btn-blue btn-sm" data-loc-org="${escapeHTML(org.id)}">${escapeHTML(tr('btn_location', '📍 Location'))}</button>
            <a href="${donateHref}" class="btn btn-primary btn-sm">${escapeHTML(tr('btn_donate', '🍲 Donate'))}</a>
          </div>
        </div>
      </div>
    `;
  }

  function mountPincodeExplorer(containerId, options = {}) {
    const root = document.getElementById(containerId);
    if (!root) return;

    const escapeHTML = FoodWiseApp.escapeHTML;
    let activeTab = options.defaultTab || 'human';
    let activeTypeFilter = '';
    let lastPinInfo = null;
    let showAllMode = false;
    let visibleLimit = 6;

    root.innerHTML = `
      <div class="card card-3d pincode-explorer-card india-map-bg" style="max-width:100%;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="icon-3d-badge icon-3d-pin" aria-hidden="true">📍</span>
            <h2 class="card-title" style="margin:0;" data-i18n="pin_title">${escapeHTML(tr('pin_title', 'Find Nearby Orphanages'))}</h2>
          </div>
        </div>

        <form class="pincode-search-row" id="${containerId}-form" style="max-width:640px;">
          <input type="text" id="${containerId}-input" class="form-control pincode-input" data-i18n-placeholder="pin_placeholder" placeholder="${escapeHTML(tr('pin_placeholder', 'Enter Pincode (e.g. 560064, 571401)'))}" value="${escapeHTML(options.initialPincode || '')}">
          <button type="submit" class="btn btn-primary" data-i18n="pin_search_btn">${escapeHTML(tr('pin_search_btn', 'Search'))}</button>
        </form>

        <!-- Small India-Only State | District Filter -->
        <div class="form-grid" style="grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; margin-top:10px; max-width:520px;">
          <select id="${containerId}-state" class="form-select"><option value="">${escapeHTML(tr('pin_all_states', 'All States (India)'))}</option></select>
          <select id="${containerId}-district" class="form-select"><option value="">${escapeHTML(tr('pin_all_dist', 'All Districts'))}</option></select>
        </div>

        <div class="quick-pins-row" style="margin-top:10px;">
          ${QUICK_PINCODES.map(q => `
            <button type="button" class="quick-pin-btn" data-quick-pin="${q.pincode}">${escapeHTML(q.label)}</button>
          `).join('')}
        </div>

        <div id="${containerId}-status" style="margin-top:12px;"></div>
        <div id="${containerId}-summary" style="margin-top:8px;"></div>

        <div class="tabs-bar" style="margin-top:14px;">
          <button type="button" class="tab-btn active" data-tab="human" data-i18n="pin_tab_human">${escapeHTML(tr('pin_tab_human', '🏠 Orphanages / Old-Age Homes'))}</button>
          <button type="button" class="tab-btn" data-tab="animal" data-i18n="pin_tab_animal">${escapeHTML(tr('pin_tab_animal', '🐄 Animal Shelters / Pig Sheds'))}</button>
        </div>

        <div class="chip-filter-row" id="${containerId}-chips"></div>
        <div id="${containerId}-results" style="margin-top:14px;"></div>
      </div>
    `;

    const inputEl = document.getElementById(`${containerId}-input`);
    const stateSel = document.getElementById(`${containerId}-state`);
    const districtSel = document.getElementById(`${containerId}-district`);
    const statusEl = document.getElementById(`${containerId}-status`);
    const summaryEl = document.getElementById(`${containerId}-summary`);
    const chipsEl = document.getElementById(`${containerId}-chips`);
    const resultsEl = document.getElementById(`${containerId}-results`);

    function populateCascadingFilters() {
      const db = FoodWiseStorage.getDB();
      const allRecs = db.users.filter(u => u.role === 'receiver' && !u.blocked && (u.country || 'India') === 'India');
      const states = [...new Set(allRecs.map(r => r.state).filter(Boolean))].sort();
      const prevS = stateSel.value;
      stateSel.innerHTML = `<option value="">${escapeHTML(tr('pin_all_states', 'All States (India)'))}</option>` + states.map(s => `<option value="${escapeHTML(s)}">${escapeHTML(td(s))}</option>`).join('');
      if (states.includes(prevS)) stateSel.value = prevS;

      const byState = stateSel.value ? allRecs.filter(r => r.state === stateSel.value) : allRecs;
      const districts = [...new Set(byState.map(r => r.district).filter(Boolean))].sort();
      const prevD = districtSel.value;
      districtSel.innerHTML = `<option value="">${escapeHTML(tr('pin_all_dist', 'All Districts'))}</option>` + districts.map(d => `<option value="${escapeHTML(d)}">${escapeHTML(td(d))}</option>`).join('');
      if (districts.includes(prevD)) districtSel.value = prevD;
    }

    stateSel.addEventListener('change', () => {
      districtSel.value = '';
      lastPinInfo = null;
      statusEl.innerHTML = '';
      visibleLimit = 6;
      populateCascadingFilters();
      renderResults();
    });

    districtSel.addEventListener('change', () => {
      lastPinInfo = null;
      statusEl.innerHTML = '';
      visibleLimit = 6;
      renderResults();
    });

    function buildRegisterVillageHref() {
      let url = 'register.html?role=receiver';
      if (lastPinInfo && lastPinInfo.valid) {
        if (lastPinInfo.pincode) url += '&pincode=' + encodeURIComponent(lastPinInfo.pincode);
        if (lastPinInfo.taluk) url += '&taluk=' + encodeURIComponent(lastPinInfo.taluk);
        if (lastPinInfo.district) url += '&district=' + encodeURIComponent(lastPinInfo.district);
        if (lastPinInfo.state) url += '&state=' + encodeURIComponent(lastPinInfo.state);
      }
      return url;
    }

    function renderChips() {
      const types = [
        { val: '', key: 'pin_chip_all', fb: 'All' },
        { val: 'Orphanage', key: 'pin_chip_orphanage', fb: 'Orphanage' },
        { val: 'Old-Age Home', key: 'pin_chip_oldage', fb: 'Old-Age Home' },
        { val: 'Shelter', key: 'pin_chip_shelter', fb: 'Shelter' },
        { val: 'Pig Shed', key: 'pin_chip_pig', fb: 'Pig Shed' },
        { val: 'Cow Shelter', key: 'pin_chip_cow', fb: 'Cow Shelter' },
        { val: 'Dog Shelter', key: 'pin_chip_dog', fb: 'Dog Shelter' }
      ];
      chipsEl.innerHTML = types.map(tObj => {
        return `<button type="button" class="chip-btn ${activeTypeFilter === tObj.val ? 'active' : ''}" data-type-chip="${escapeHTML(tObj.val)}">${escapeHTML(tr(tObj.key, tObj.fb))}</button>`;
      }).join('');

      chipsEl.querySelectorAll('[data-type-chip]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTypeFilter = btn.getAttribute('data-type-chip');
          if (['Pig Shed', 'Cow Shelter', 'Dog Shelter'].includes(activeTypeFilter)) activeTab = 'animal';
          else if (['Orphanage', 'Old-Age Home', 'Shelter'].includes(activeTypeFilter)) activeTab = 'human';
          visibleLimit = 6;
          syncTabsUI();
          renderChips();
          renderResults();
        });
      });
    }

    function syncTabsUI() {
      root.querySelectorAll('[data-tab]').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === activeTab);
      });
    }

    function bindCardDetails() {
      resultsEl.querySelectorAll('[data-view-org]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-view-org');
          const org = FoodWiseStorage.getDB().users.find(u => u.id === id);
          if (!org) return;
          alert(
            `${org.organizationName}\n` +
            `Type: ${org.organizationType}\n` +
            `Contact: ${org.fullName} (${org.phone})\n` +
            `Address: ${org.address}\n` +
            `Area / Taluk: ${org.area || org.city} | ${org.taluk || '—'}\n` +
            `Pincode: ${org.pincode} | ${org.district || org.city}, ${org.state}\n` +
            `Coordinates: ${org.lat || '—'}, ${org.lng || '—'}\n` +
            `Capacity: ${org.numberOfAnimals || org.numberOfPeople || '—'}\n` +
            `Food Accepted: ${org.foodAccepted || 'Safe Food'}`
          );
        });
      });
      resultsEl.querySelectorAll('[data-loc-org]').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-loc-org');
          const org = FoodWiseStorage.getDB().users.find(u => u.id === id);
          if (org) openOrgLocationModal(org, lastPinInfo);
        });
      });
    }

    function renderResults() {
      if (lastPinInfo && !lastPinInfo.valid) {
        summaryEl.innerHTML = '';
        resultsEl.innerHTML = '';
        return;
      }

      const filterOpts = {
        typeFilter: activeTypeFilter,
        countryFilter: 'India',
        stateFilter: stateSel.value,
        districtFilter: districtSel.value,
        includeAll: showAllMode || !lastPinInfo
      };

      const humanTotal = findNearbyReceivers(lastPinInfo, { ...filterOpts, category: 'human' }).length;
      const animalTotal = findNearbyReceivers(lastPinInfo, { ...filterOpts, category: 'animal' }).length;

      if (lastPinInfo) {
        const targetLabel = lastPinInfo.isVillageSearch ? lastPinInfo.villageQuery : lastPinInfo.pincode;
        summaryEl.innerHTML = `
          <div style="font-size:0.92rem; font-weight:700; color:var(--green-800); background:var(--green-50); border:1px solid var(--green-200); padding:10px 14px; border-radius:10px;">
            ${escapeHTML(targetLabel)}: ${humanTotal} ${escapeHTML(tr('pin_orphanages_homes', 'Orphanages/Homes'))} + ${animalTotal} ${escapeHTML(tr('pin_tab_animal', 'Animal Shelters'))}
          </div>
        `;
      } else {
        summaryEl.innerHTML = `
          <div style="font-size:0.88rem; font-weight:600; color:var(--text-secondary);">
            ${escapeHTML(tr('pin_india_net', 'India Network'))}: ${humanTotal} ${escapeHTML(tr('pin_orphanages_homes', 'Orphanages/Homes'))} + ${animalTotal} ${escapeHTML(tr('pin_tab_animal', 'Animal Shelters'))}
          </div>
        `;
      }

      const list = findNearbyReceivers(lastPinInfo, { ...filterOpts, category: activeTab });

      if (list.length === 0) {
        resultsEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">📍</div>
            <h3>No ${activeTab === 'animal' ? 'Animal Shelter' : 'Orphanage'} found for this selection yet.</h3>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <a href="${buildRegisterVillageHref()}" class="btn btn-primary">Register Orphanage in My Village</a>
              <button type="button" class="btn btn-secondary" id="${containerId}-show-all">Show All Receivers</button>
            </div>
          </div>
        `;
        const showBtn = document.getElementById(`${containerId}-show-all`);
        if (showBtn) {
          showBtn.addEventListener('click', () => {
            stateSel.value = ''; districtSel.value = '';
            showAllMode = true; visibleLimit = 12;
            populateCascadingFilters();
            renderResults();
          });
        }
        return;
      }

      let villageNoticeHtml = '';
      if (lastPinInfo && !showAllMode) {
        const l1Count = list.filter(x => x.match.level === 1).length;
        const l2l3 = list.filter(x => x.match.level === 2 || x.match.level === 3);
        if (l1Count === 0) {
          const nearestCount = l2l3.length > 0 ? Math.min(5, l2l3.length) : Math.min(5, list.length);
          const nearestOrg = (l2l3[0] || list[0]).org;
          const pinText = lastPinInfo.pincode ? `Pincode ${lastPinInfo.pincode}` : lastPinInfo.villageQuery;
          villageNoticeHtml = `
            <div class="alert alert-warning" style="margin-bottom:14px; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div>
                🏘️ No orphanage in your village <strong>${escapeHTML(pinText)}</strong>. Showing <strong>${nearestCount}</strong> nearest in your Taluk / District. Nearest is in <strong>${escapeHTML(nearestOrg.area || nearestOrg.city)}</strong>.
              </div>
              <a href="${buildRegisterVillageHref()}" class="btn btn-primary btn-sm">Register Orphanage in My Village</a>
            </div>
          `;
        }
      }

      const slice = list.slice(0, visibleLimit);
      const hasMore = list.length > visibleLimit;

      if (lastPinInfo && !showAllMode) {
        const g1Full = list.filter(x => x.match.level === 1);
        const g2Full = list.filter(x => x.match.level === 2);
        const g3Full = list.filter(x => x.match.level === 3);
        const g4Full = list.filter(x => x.match.level === 4);

        const g1 = slice.filter(x => x.match.level === 1);
        const g2 = slice.filter(x => x.match.level === 2);
        const g3 = slice.filter(x => x.match.level === 3);
        const g4 = slice.filter(x => x.match.level === 4);

        let html = villageNoticeHtml;
        if (g1.length > 0) {
          const l1Title = lastPinInfo.isVillageSearch
            ? `${escapeHTML(td(lastPinInfo.villageQuery))} (${g1Full.length})`
            : `${escapeHTML(lastPinInfo.pincode)} (${g1Full.length})`;
          html += `<h3 style="font-size:1rem; margin:10px 0; color:var(--green-700);">${l1Title}</h3>`;
          html += `<div class="cards-grid">${g1.map(i => renderOrgCard(i.org, i.match, options.donateHrefPrefix)).join('')}</div>`;
        }
        if (g2.length > 0) {
          html += `<h3 style="font-size:1rem; margin:16px 0 10px; color:#a16207;">${escapeHTML(td(lastPinInfo.taluk || lastPinInfo.area))} (${g2Full.length})</h3>`;
          html += `<div class="cards-grid">${g2.map(i => renderOrgCard(i.org, i.match, options.donateHrefPrefix)).join('')}</div>`;
        }
        if (g3.length > 0) {
          html += `<h3 style="font-size:1rem; margin:16px 0 10px; color:#1d4ed8;">${escapeHTML(td(lastPinInfo.district))} (${g3Full.length})</h3>`;
          html += `<div class="cards-grid">${g3.map(i => renderOrgCard(i.org, i.match, options.donateHrefPrefix)).join('')}</div>`;
        }
        if (g4.length > 0) {
          html += `<h3 style="font-size:1rem; margin:16px 0 10px; color:var(--text-secondary);">${escapeHTML(td(lastPinInfo.state))} (${g4Full.length})</h3>`;
          html += `<div class="cards-grid">${g4.map(i => renderOrgCard(i.org, i.match, options.donateHrefPrefix)).join('')}</div>`;
        }
        if (hasMore) {
          html += `<div style="text-align:center; margin-top:18px;"><button type="button" class="btn btn-outline-green" id="${containerId}-load-more">${escapeHTML(tr('btn_load_more', 'Load More'))} (${list.length - visibleLimit})</button></div>`;
        }
        resultsEl.innerHTML = html;
      } else {
        resultsEl.innerHTML = `
          <div class="cards-grid">${slice.map(i => renderOrgCard(i.org, i.match, options.donateHrefPrefix)).join('')}</div>
          ${hasMore ? `<div style="text-align:center; margin-top:18px;"><button type="button" class="btn btn-outline-green" id="${containerId}-load-more">${escapeHTML(tr('btn_load_more', 'Load More'))} (${list.length - visibleLimit})</button></div>` : ''}
        `;
      }

      const loadMoreBtn = document.getElementById(`${containerId}-load-more`);
      if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => { visibleLimit += 12; renderResults(); });
      }
      bindCardDetails();
    }

    async function runSearch(rawValue) {
      showAllMode = false;
      visibleLimit = 6;
      const val = String(rawValue || '').trim();
      if (!val) {
        lastPinInfo = null;
        statusEl.innerHTML = '';
        renderResults();
        return;
      }

      // Reset state/district filters on direct pincode search
      stateSel.value = ''; districtSel.value = '';
      populateCascadingFilters();

      const isNumericInput = /^[0-9]+$/.test(val);
      statusEl.innerHTML = `<div class="alert alert-info">🔎 Searching India Post &amp; nearby orphanages for <strong>${escapeHTML(val)}</strong>...</div>`;

      const info = isNumericInput
        ? await lookupPincode(val)
        : await lookupCityOrVillage(val);

      if (!info.valid) {
        lastPinInfo = info;
        statusEl.innerHTML = `<div class="alert alert-danger">❌ <strong>${escapeHTML(info.error || INVALID_PIN_MSG)}</strong></div>`;
        renderResults();
        return;
      }

      lastPinInfo = info;
      const areas = Array.isArray(info.areas) && info.areas.length > 0 ? info.areas : [info.area];
      const countNear = findNearbyReceivers(info, { category: 'human', countryFilter: 'India', includeAll: false }).length;
      const headerLabel = info.isVillageSearch
        ? `${td(info.villageQuery)} - ${td(info.district)}, ${td(info.state)} (${countNear})`
        : `${info.pincode} - ${td(info.district)}, ${td(info.state)} (${countNear})`;

      // Clean positive green result bar
      statusEl.innerHTML = `
        <div class="alert alert-success" style="flex-direction:column; gap:10px;">
          <div style="display:flex; align-items:center; justify-content:space-between; width:100%; flex-wrap:wrap; gap:8px;">
            <div>
              <strong>✅ ${escapeHTML(headerLabel)}</strong>
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <label for="${containerId}-po-select" style="font-size:0.8rem; font-weight:600;">Post Office Areas:</label>
              <select id="${containerId}-po-select" class="form-select" style="min-height:36px; padding:4px 10px; width:auto; font-size:0.82rem;">
                ${areas.map(a => `<option value="${escapeHTML(a)}">${escapeHTML(a)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      `;
      renderResults();
    }

    document.getElementById(`${containerId}-form`).addEventListener('submit', e => {
      e.preventDefault();
      runSearch(inputEl.value);
    });

    root.querySelectorAll('[data-quick-pin]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-quick-pin');
        inputEl.value = p;
        runSearch(p);
      });
    });

    root.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        activeTypeFilter = '';
        visibleLimit = 6;
        syncTabsUI();
        renderChips();
        renderResults();
      });
    });

    populateCascadingFilters();
    renderChips();
    if (options.initialPincode) {
      inputEl.value = options.initialPincode;
      runSearch(options.initialPincode);
    } else {
      renderResults();
    }

    window.addEventListener('fw-lang-changed', () => {
      populateCascadingFilters();
      renderChips();
      renderResults();
    });
  }

  function getCoordsForPincode(pin) {
    const p = String(pin || '').trim();
    const map = {
      '560064': [13.1007, 77.5963],
      '560063': [13.1280, 77.6040],
      '560065': [13.1120, 77.6190],
      '560001': [12.9716, 77.5946],
      '560016': [13.0068, 77.6959],
      '560100': [12.8399, 77.6770],
      '562110': [13.2473, 77.7137],
      '562114': [13.2145, 75.9942],
      '571401': [12.5218, 76.8951],
      '570001': [12.2958, 76.6394],
      '573201': [13.0068, 76.0996],
      '573115': [13.1623, 75.8648],
      '600001': [13.0827, 80.2707],
      '625001': [9.9252, 78.1198],
      '641001': [11.0168, 76.9558],
      '400001': [18.9388, 72.8354],
      '110001': [28.6328, 77.2197],
      '500001': [17.3850, 78.4867],
      '411001': [18.5204, 73.8567],
      '700001': [22.5726, 88.3639]
    };
    if (map[p]) return map[p];
    if (p.startsWith('56006')) return [13.1007, 77.5963];
    if (p.startsWith('56')) return [12.9716, 77.5946];
    if (p.startsWith('5714')) return [12.5218, 76.8951];
    if (p.startsWith('57')) return [12.2958, 76.6394];
    if (p.startsWith('625')) return [9.9252, 78.1198];
    if (p.startsWith('64')) return [11.0168, 76.9558];
    if (p.startsWith('6')) return [13.0827, 80.2707];
    if (p.startsWith('4')) return [18.9388, 72.8354];
    if (p.startsWith('1')) return [28.6328, 77.2197];
    if (p.startsWith('50')) return [17.3850, 78.4867];
    return [12.9716, 77.5946];
  }

  global.FoodWisePincode = {
    QUICK_PINCODES,
    INVALID_PIN_MSG,
    normalizeDistrict,
    normalizeTaluk,
    getCoordsForPincode,
    lookupPincode,
    lookupCityOrVillage,
    getMatchLevel,
    isAnimalOrg,
    findNearbyReceivers,
    findNearbyNGOs,
    mountPincodeExplorer
  };
})(window);
