/* ==========================================================================
   FoodWise — Global Utilities, Validation, ShowPopup, Trust Scores, Auth Gate & Chrome
   ========================================================================== */

(function (global) {
  'use strict';

  const WORDS_ONLY_REGEX = /^[A-Za-z ]+$/;
  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const PHONE_REGEX = /^[6-9][0-9]{9}$/;

  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function getBasePath() {
    const path = window.location.pathname.replace(/\\/g, '/');
    if (
      path.includes('/donor/') ||
      path.includes('/receiver/') ||
      path.includes('/ngo/') ||
      path.includes('/admin/')
    ) {
      return '../';
    }
    return './';
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'http:' || window.location.protocol === 'https:')) {
      navigator.serviceWorker.register(getBasePath() + 'service-worker.js').catch(() => {});
    }
  }

  function initSplashScreen() {
    if (sessionStorage.getItem('fw_splash_shown')) return;
    sessionStorage.setItem('fw_splash_shown', '1');
    const base = getBasePath();
    const splash = document.createElement('div');
    splash.className = 'fw-splash';
    splash.innerHTML = `
      <div class="fw-splash-ring">
        <img src="${base}images/3d/thali-hero.jpg" alt="" class="fw-splash-pop-img">
        <img src="${base}images/3d/donor-box.jpg" alt="" class="fw-splash-pop-img">
        <img src="${base}images/3d/children-care.jpg" alt="" class="fw-splash-pop-img">
      </div>
      <div class="fw-splash-logo">🌿</div>
      <h1>FoodWise</h1>
      <p>Zero-Waste Surplus Food Rescue</p>
    `;
    document.body.appendChild(splash);
    setTimeout(() => {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 420);
    }, 1000);
  }

  function resolveAssetPath(assetPath) {
    if (!assetPath) return getBasePath() + 'assets/images/default-food.svg';
    if (assetPath.startsWith('data:') || assetPath.startsWith('http://') || assetPath.startsWith('https://')) {
      return assetPath;
    }
    const clean = assetPath.replace(/^\.?\//, '');
    return getBasePath() + clean;
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    let hrs = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, '0');
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    hrs = hrs % 12;
    if (hrs === 0) hrs = 12;
    return `${dd}-${mm}-${yyyy}, ${String(hrs).padStart(2, '0')}:${mins} ${ampm}`;
  }

  function toLocalInputValue(dateObj) {
    const d = dateObj || new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // Global showPopup() for all validation & alert popups
  function showPopup(message, title = 'Notice', type = 'error') {
    let modal = document.getElementById('fw-global-popup');
    if (!modal) {
      const div = document.createElement('div');
      div.innerHTML = `
        <div class="modal-backdrop" id="fw-global-popup" style="z-index:5000;">
          <div class="modal-dialog" style="max-width:430px;">
            <div class="modal-header">
              <h3 id="fw-popup-title">Notice</h3>
              <button type="button" class="modal-close" id="fw-popup-close-x">&times;</button>
            </div>
            <div id="fw-popup-body" class="alert" style="margin-bottom:8px;"></div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary" id="fw-popup-ok">OK</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(div);
      modal = document.getElementById('fw-global-popup');
      document.getElementById('fw-popup-close-x').addEventListener('click', () => modal.classList.remove('open'));
      document.getElementById('fw-popup-ok').addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
    }
    const titleEl = document.getElementById('fw-popup-title');
    const bodyEl = document.getElementById('fw-popup-body');
    const icon = type === 'error' ? '🚫' : type === 'warning' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️';
    titleEl.textContent = `${icon} ${title}`;
    bodyEl.className = `alert ${type === 'error' ? 'alert-danger' : type === 'warning' ? 'alert-warning' : type === 'success' ? 'alert-success' : 'alert-info'}`;
    bodyEl.textContent = message;
    modal.classList.add('open');
  }

  function flagInvalidField(el, popupMessage, clearVal = true) {
    if (el) {
      if (clearVal) el.value = '';
      el.classList.remove('input-error-shake');
      void el.offsetWidth;
      el.classList.add('input-invalid', 'input-error-shake');
      el.focus();
      setTimeout(() => el.classList.remove('input-error-shake'), 400);
      el.addEventListener('input', () => el.classList.remove('input-invalid'), { once: true });
    }
    showPopup(popupMessage, 'Validation Error', 'error');
    return false;
  }

  function validateWordsOnly(el, fieldLabel = 'Name', example = 'Rithik') {
    const val = (el ? el.value : '').trim();
    if (!val || !WORDS_ONLY_REGEX.test(val)) {
      const msg = fieldLabel === 'Food Name'
        ? 'Food Name should be Words Only, Not Numbers. Example: Veg Biryani'
        : `${fieldLabel} should be Words Only, Not Numbers. Example: ${example}`;
      return flagInvalidField(el, msg, false);
    }
    return true;
  }

  function validatePositiveNumber(el, fieldLabel = 'Value', wholeOnly = false) {
    const raw = String(el ? el.value : '').trim();
    const num = Number(raw);
    if (!raw || Number.isNaN(num) || num <= 0) {
      return flagInvalidField(el, 'No Negative Values! Only Positive Values Allowed. Example: 5', true);
    }
    if (wholeOnly && !Number.isInteger(num)) {
      return flagInvalidField(el, `${fieldLabel} must be a positive whole number. Example: 5`, true);
    }
    return true;
  }

  function validateEmailField(el) {
    const val = (el ? el.value : '').trim();
    if (!EMAIL_REGEX.test(val)) {
      return flagInvalidField(el, 'Enter Correct and Accurate Email ID. Example: name@gmail.com', false);
    }
    return true;
  }

  function validatePhoneField(el) {
    const digits = String(el ? el.value : '').replace(/\s+/g, '').replace(/^\+91/, '');
    if (!PHONE_REGEX.test(digits)) {
      return flagInvalidField(el, 'Enter Valid 10-Digit Mobile Number (starts with 6, 7, 8, or 9)', false);
    }
    return digits;
  }

  // Donor Trust Score & Category: NEW (0-2 Yellow), REGULAR (3-4 Blue), TRUSTED (5+ Green), BLOCKED (Red)
  function getUserTrustInfo(user) {
    if (!user) return { category: 'NEW', badgeCls: 'badge-yellow', trustScore: 50, successCount: 0, fakeCount: 0 };
    const successCount = Number(user.successCount || 0);
    const fakeCount = Number(user.fakeCount || 0);
    const trustScore = user.trustScore !== undefined ? Number(user.trustScore) : (50 + successCount * 20);
    if (user.blocked || fakeCount >= 2 || trustScore <= 0) {
      return { category: 'BLOCKED', badgeCls: 'badge-red', trustScore: Math.max(0, trustScore), successCount, fakeCount };
    }
    if (successCount >= 5) {
      return { category: 'TRUSTED', badgeCls: 'badge-green', trustScore, successCount, fakeCount };
    }
    if (successCount >= 3) {
      return { category: 'REGULAR', badgeCls: 'badge-blue', trustScore, successCount, fakeCount };
    }
    return { category: 'NEW', badgeCls: 'badge-yellow', trustScore, successCount, fakeCount };
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Available - Waiting for Receiver':
      case 'Pending':
        return 'badge-yellow';
      case 'Matched':
      case 'Accepted':
      case 'Volunteer Assigned':
      case 'Message Sent to Nearest NGO':
      case 'Message Sent - Waiting NGO Call':
      case 'Forwarded to Next Nearest NGO':
        return 'badge-blue';
      case 'Picked Up':
      case 'Out for Delivery':
        return 'badge-purple';
      case 'Delivered':
        return 'badge-green';
      case 'Donated to Animal Shelter':
      case 'Delivered to Animal Shelter':
      case 'Shelter Confirmed':
        return 'badge-animal';
      case 'No Receiver Found - Donor Action Required':
      case 'Call Not Answered - Rejected':
      case 'No Match':
      case 'Unsuitable':
      case 'Cancelled':
        return 'badge-red';
      default:
        return 'badge-grey';
    }
  }

  function renderStatusBadge(status) {
    return `<span class="badge ${getStatusBadgeClass(status)}">${escapeHTML(status)}</span>`;
  }

  function getCountdownInfo(deadlineIso, status) {
    if (!deadlineIso) return { text: 'No deadline', cls: '' };
    if (status === 'Delivered' || status === 'Shelter Confirmed') return { text: 'Completed', cls: '' };
    if (['Disposed Safely', 'Composted', 'Unsuitable', 'Cancelled'].includes(status)) {
      return { text: status, cls: 'expired' };
    }
    const diff = new Date(deadlineIso).getTime() - Date.now();
    if (Number.isNaN(diff)) return { text: 'Invalid date', cls: '' };
    if (diff <= 0) return { text: 'Deadline Passed', cls: 'expired' };
    const totalMins = Math.floor(diff / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    const cls = hrs < 2 ? 'urgent' : '';
    return hrs > 0 ? { text: `Expires in ${hrs}h ${mins}m`, cls } : { text: `Expires in ${mins}m`, cls: 'urgent' };
  }

  function showToast(message, type = 'success') {
    let container = document.getElementById('fw-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'fw-toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
    toast.innerHTML = `<span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  }

  function triggerInstallApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.finally(() => { deferredInstallPrompt = null; });
    }
    showToast('Chrome Menu -> Add to Home Screen / Install App', 'success');
  }

  function shareContent(title, text) {
    const shareUrl = window.location.href;
    if (navigator.share) {
      navigator.share({ title, text, url: shareUrl }).catch(() => {});
    } else {
      const waUrl = 'https://wa.me/?text=' + encodeURIComponent(`${title}\n${text}\n${shareUrl}`);
      window.open(waUrl, '_blank', 'noopener');
    }
  }

  function getRoleDashboardUrl(role) {
    const base = getBasePath();
    switch (role) {
      case 'donor': return base + 'donor/dashboard.html';
      case 'volunteer_helper': return base + 'donor/add-donation.html';
      case 'receiver': return base + 'receiver/dashboard.html';
      case 'ngo': return base + 'ngo/dashboard.html';
      case 'admin': return base + 'admin/dashboard.html';
      default: return base + 'index.html';
    }
  }

  function isAdminViewOnly() {
    const user = FoodWiseStorage.getSession();
    const params = new URLSearchParams(window.location.search);
    return Boolean(user && user.role === 'admin' && params.get('viewAs') === 'admin');
  }

  // Strict Login-First Protection: Redirect any unauthenticated URL visit back to Login Gate with alert flag
  function requireAuth(expectedRoles) {
    FoodWiseStorage.syncExpiredDonations();
    const user = FoodWiseStorage.getSession();
    const base = getBasePath();
    if (!user) {
      window.location.href = base + 'index.html?msg=login_first';
      return null;
    }
    if (expectedRoles) {
      const allowed = Array.isArray(expectedRoles) ? expectedRoles : [expectedRoles];
      // Village Volunteer ('volunteer_helper') is allowed on Donor pages to submit on behalf of illiterate villagers
      if (user.role === 'volunteer_helper' && allowed.includes('donor')) {
        return user;
      }
      const params = new URLSearchParams(window.location.search);
      if (user.role === 'admin' && params.get('viewAs') === 'admin') {
        return user;
      }
      if (!allowed.includes(user.role)) {
        window.location.href = getRoleDashboardUrl(user.role);
        return null;
      }
    }
    return user;
  }

  function logout() {
    FoodWiseStorage.clearSession();
    window.location.href = getBasePath() + 'index.html';
  }

  function getSidebarConfig(role) {
    const base = getBasePath();
    const viewSuffix = isAdminViewOnly() ? '?viewAs=admin' : '';
    const tr = (k, fb) => (global.FoodWiseI18n && global.FoodWiseI18n.t) ? global.FoodWiseI18n.t(k) : fb;
    const menus = {
      donor: [
        { label: tr('nav_my_page', 'My Page'), icon: '📊', href: base + 'donor/dashboard.html' + viewSuffix, key: 'dashboard' },
        { label: tr('nav_add_don', 'Add Donation (+Camera)'), icon: '➕', href: base + 'donor/add-donation.html' + viewSuffix, key: 'add-donation' },
        { label: tr('nav_cam_check', 'Camera Check'), icon: '📷', href: base + 'donor/camera-check.html' + viewSuffix, key: 'camera-check' },
        { label: tr('nav_my_don', 'My Donations'), icon: '🍱', href: base + 'donor/my-donations.html' + viewSuffix, key: 'my-donations' }
      ],
      volunteer_helper: [
        { label: tr('nav_add_don', 'Add Donation (+Camera)'), icon: '🙋', href: base + 'donor/add-donation.html', key: 'add-donation' },
        { label: tr('nav_my_don', 'My Donations'), icon: '🍱', href: base + 'donor/my-donations.html', key: 'my-donations' },
        { label: tr('nav_my_page', 'My Page'), icon: '📊', href: base + 'donor/dashboard.html', key: 'dashboard' }
      ],
      receiver: [
        { label: tr('nav_my_page', 'My Page'), icon: '🏠', href: base + 'receiver/dashboard.html' + viewSuffix, key: 'dashboard' },
        { label: tr('nav_req_food', 'Request Food'), icon: '📝', href: base + 'receiver/request-food.html' + viewSuffix, key: 'request-food' },
        { label: tr('nav_my_req', 'My Requests'), icon: '📦', href: base + 'receiver/my-requests.html' + viewSuffix, key: 'my-requests' }
      ],
      ngo: [
        { label: 'NGO Overview', icon: '🛡️', href: base + 'ngo/dashboard.html' + viewSuffix, key: 'dashboard' },
        { label: 'All Donations', icon: '🍲', href: base + 'ngo/donations.html' + viewSuffix, key: 'donations' },
        { label: 'Receivers & Shelters', icon: '🏥', href: base + 'ngo/receivers.html' + viewSuffix, key: 'receivers' },
        { label: 'Smart Matching', icon: '🔗', href: base + 'ngo/matching.html' + viewSuffix, key: 'matching' },
        { label: 'Pickup Tracking', icon: '🚚', href: base + 'ngo/pickup-tracking.html' + viewSuffix, key: 'pickup-tracking' }
      ],
      admin: [
        { label: 'Admin Overview', icon: '📈', href: base + 'admin/dashboard.html', key: 'dashboard' },
        { label: 'Manage Users', icon: '👥', href: base + 'admin/users.html', key: 'users' },
        { label: 'Zero-Waste Reports', icon: '📊', href: base + 'admin/reports.html', key: 'reports' },
        { label: tr('references', 'References'), icon: '📚', href: base + 'references.html', key: 'references' }
      ]
    };
    return menus[role] || [];
  }

  function getEffectiveDisplayRole(user) {
    if (isAdminViewOnly()) {
      const p = window.location.pathname.replace(/\\/g, '/');
      if (p.includes('/donor/')) return 'donor';
      if (p.includes('/receiver/')) return 'receiver';
      if (p.includes('/ngo/')) return 'ngo';
    }
    return user.role;
  }

  function renderProfileModal(user) {
    if (document.getElementById('fw-profile-modal')) return;
    const base = getBasePath();
    const trust = getUserTrustInfo(user);
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="modal-backdrop" id="fw-profile-modal">
        <div class="modal-dialog">
          <div class="modal-header">
            <h3>👤 Profile &amp; Trust Status</h3>
            <button type="button" class="modal-close" data-close-modal="fw-profile-modal">&times;</button>
          </div>
          <div class="spec-list" style="margin-bottom:16px;">
            <div class="spec-item"><div class="spec-item-label">Name</div><div class="spec-item-value">${escapeHTML(user.fullName)}</div></div>
            <div class="spec-item"><div class="spec-item-label">Role</div><div class="spec-item-value">${escapeHTML(user.role.toUpperCase())}</div></div>
            <div class="spec-item"><div class="spec-item-label">Trust Tier</div><div class="spec-item-value"><span class="badge ${trust.badgeCls}">${trust.category} (${trust.trustScore} pts)</span></div></div>
            <div class="spec-item"><div class="spec-item-label">Successful Rescues</div><div class="spec-item-value">${trust.successCount}</div></div>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            <button type="button" class="btn btn-outline-green btn-block" id="profile-install-app-btn">📲 Install App (PWA)</button>
            <a href="${base}index.html" class="btn btn-secondary btn-block">🏠 Main Page &amp; Pincode Search</a>
            <a href="${base}references.html" class="btn btn-secondary btn-block">📚 References &amp; Datasets</a>
            <button type="button" class="btn btn-outline-danger btn-block" id="profile-logout-btn">🚪 Logout</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(div);
    setupModalCloseHandlers();
    document.getElementById('profile-install-app-btn').addEventListener('click', triggerInstallApp);
    document.getElementById('profile-logout-btn').addEventListener('click', logout);
  }

  function renderDashboardChrome(user, activeKey, pageTitle) {
    const base = getBasePath();
    const displayRole = getEffectiveDisplayRole(user);
    const navItems = getSidebarConfig(displayRole);
    const viewOnly = isAdminViewOnly();
    const trust = getUserTrustInfo(user);
    const tr = (k, fb) => (global.FoodWiseI18n && global.FoodWiseI18n.t) ? global.FoodWiseI18n.t(k) : fb;

    const roleLabelMap = {
      donor: tr('role_donor', 'Food Donor'),
      volunteer_helper: tr('role_donor', 'Food Donor'),
      receiver: tr('role_receiver', 'Food Receiver'),
      ngo: 'NGO Coordinator',
      admin: tr('role_admin', 'System Admin')
    };

    const bannerEl = document.getElementById('demo-banner-slot');
    if (bannerEl) {
      bannerEl.innerHTML = `
        <div id="fw-lang-slot"></div>
        <div class="demo-banner">
          <span class="demo-pill">FOODWISE</span>
          <span>FoodWise - AI-Based Food Waste Management System</span>
        </div>
        ${viewOnly ? `
          <div class="admin-view-banner">
            <span>👁️ <strong>ADMIN VIEW-ONLY MODE (${escapeHTML(displayRole.toUpperCase())})</strong> — View Only access.</span>
            <a href="${base}admin/dashboard.html" class="btn btn-secondary btn-sm">&larr; Back to Admin Panel</a>
          </div>
        ` : ''}
      `;
      if (global.FoodWiseI18n) global.FoodWiseI18n.renderLanguageBar('fw-lang-slot');
    }

    const sidebarEl = document.getElementById('sidebar-slot');
    if (sidebarEl) {
      sidebarEl.innerHTML = `
        <aside class="sidebar" id="app-sidebar">
          <div class="sidebar-top">
            <a href="${base}index.html" class="sidebar-brand">
              <span class="brand-icon">🌿</span>
              <span class="brand-title">FoodWise</span>
            </a>
            <div class="sidebar-role-tag">${escapeHTML(roleLabelMap[displayRole] || displayRole)}</div>
            <nav class="sidebar-nav">
              ${navItems.map(item => `
                <a href="${item.href}" class="sidebar-link ${item.key === activeKey ? 'active' : ''}">
                  <span>${item.icon}</span>
                  <span>${escapeHTML(item.label)}</span>
                </a>
              `).join('')}
              <a href="${base}index.html" class="sidebar-link"><span>📍</span><span>${escapeHTML(tr('nav_home_pin', 'Home & Pincode'))}</span></a>
              <a href="${base}ivr-demo.html" class="sidebar-link"><span>☎️</span><span>${escapeHTML(tr('nav_helpline', 'Helpline'))}</span></a>
              <a href="${base}poster.html" class="sidebar-link"><span>🖼️</span><span>${escapeHTML(tr('nav_poster', 'Print Poster'))}</span></a>
            </nav>
          </div>
          <div class="sidebar-footer">
            <div class="sidebar-user-card">
              <div class="sidebar-user-name">${escapeHTML(user.fullName)}</div>
              <div class="sidebar-user-org"><span class="badge ${trust.badgeCls}" style="font-size:0.65rem;">${trust.category} • ${trust.trustScore} pts</span></div>
            </div>
            <button type="button" class="btn btn-outline-green btn-sm btn-block" id="sidebar-install-btn">${escapeHTML(tr('install_app', '📲 Install App'))}</button>
            <button type="button" class="btn btn-outline-danger btn-sm btn-block" id="sidebar-logout-btn">🚪 ${escapeHTML(tr('logout', 'Logout'))}</button>
          </div>
        </aside>
      `;
    }

    const topbarEl = document.getElementById('topbar-slot');
    if (topbarEl) {
      topbarEl.innerHTML = `
        <header class="topbar">
          <div class="topbar-left">
            <a href="${base}index.html" class="mobile-brand-mini">🌿 FoodWise</a>
            <h1 class="topbar-title">${escapeHTML(pageTitle)}</h1>
          </div>
          <div class="topbar-right">
            <span class="user-pill">
              <span>👤 ${escapeHTML(user.fullName)}</span>
              <span>•</span>
              <span>${escapeHTML((roleLabelMap[user.role] || user.role).toUpperCase())}</span>
            </span>
            <button type="button" class="btn btn-outline-green btn-sm" id="topbar-profile-btn">${escapeHTML(tr('nav_profile', 'Profile'))}</button>
            <button type="button" class="btn btn-outline-danger btn-sm" id="topbar-logout-btn">${escapeHTML(tr('logout', 'Logout'))}</button>
          </div>
        </header>
      `;
    }

    renderProfileModal(user);
    let bnav = document.getElementById('fw-mobile-bottom-nav');
    if (!bnav) {
      bnav = document.createElement('nav');
      bnav.id = 'fw-mobile-bottom-nav';
      bnav.className = 'mobile-bottom-nav';
      document.body.appendChild(bnav);
    }

    const donationsHref =
      (displayRole === 'donor' || displayRole === 'volunteer_helper') ? base + 'donor/my-donations.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'receiver' ? base + 'receiver/dashboard.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'ngo' ? base + 'ngo/donations.html' + (viewOnly ? '?viewAs=admin' : '') :
      base + 'admin/dashboard.html';

    const centerAddHref =
      (displayRole === 'donor' || displayRole === 'volunteer_helper') ? base + 'donor/add-donation.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'receiver' ? base + 'receiver/request-food.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'ngo' ? base + 'ngo/matching.html' + (viewOnly ? '?viewAs=admin' : '') :
      base + 'admin/users.html';

    const trackingHref =
      (displayRole === 'donor' || displayRole === 'volunteer_helper') ? base + 'donor/camera-check.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'receiver' ? base + 'receiver/my-requests.html' + (viewOnly ? '?viewAs=admin' : '') :
      displayRole === 'ngo' ? base + 'ngo/pickup-tracking.html' + (viewOnly ? '?viewAs=admin' : '') :
      base + 'admin/reports.html';

    bnav.innerHTML = `
      <a href="${base}index.html" class="bottom-nav-item"><span class="bnav-icon">🏠</span><span>${escapeHTML(tr('nav_home', 'Home'))}</span></a>
      <a href="${donationsHref}" class="bottom-nav-item"><span class="bnav-icon">🍱</span><span>${escapeHTML(tr('nav_donations', 'Donations'))}</span></a>
      <a href="${centerAddHref}" class="bottom-nav-item center-fab"><span class="fab-circle">+</span><span>${escapeHTML(tr('nav_add', 'Add'))}</span></a>
      <a href="${trackingHref}" class="bottom-nav-item"><span class="bnav-icon">${displayRole === 'donor' ? '📷' : '🚚'}</span><span>${escapeHTML(displayRole === 'donor' ? tr('nav_camera', 'Camera') : tr('nav_tracking', 'Tracking'))}</span></a>
      <button type="button" class="bottom-nav-item" id="bnav-profile-btn"><span class="bnav-icon">👤</span><span>${escapeHTML(tr('nav_profile', 'Profile'))}</span></button>
    `;

    if (!window._fwChromeLangBound) {
      window._fwChromeLangBound = true;
      window.addEventListener('fw-lang-changed', () => renderDashboardChrome(user, activeKey, pageTitle));
    }

    const btn1 = document.getElementById('sidebar-logout-btn');
    const btn2 = document.getElementById('topbar-logout-btn');
    if (btn1) btn1.addEventListener('click', logout);
    if (btn2) btn2.addEventListener('click', logout);

    const instBtn = document.getElementById('sidebar-install-btn');
    if (instBtn) instBtn.addEventListener('click', triggerInstallApp);

    const profBtn1 = document.getElementById('topbar-profile-btn');
    const profBtn2 = document.getElementById('bnav-profile-btn');
    if (profBtn1) profBtn1.addEventListener('click', () => openModal('fw-profile-modal'));
    if (profBtn2) profBtn2.addEventListener('click', () => openModal('fw-profile-modal'));

    if (viewOnly) enforceAdminViewOnlyLocks();
  }

  function enforceAdminViewOnlyLocks() {
    document.querySelectorAll('form button[type="submit"], [data-action], [data-verify-accept], [data-mark-unsuitable], [data-request-don], [data-confirm-receipt], [data-confirm-don], [data-assign-vol], [data-step-status], [data-match-pair], [data-petrol-support], [data-report-fake], [data-call-check], [data-verify-pickup-otp], [data-donor-missing]').forEach(el => {
      el.disabled = true;
      el.title = 'Disabled in Admin View-Only Mode';
    });
  }

  let timerStarted = false;
  function startCountdownUpdater(onExpiryCallback) {
    function updateAll() {
      const expiredNow = FoodWiseStorage.syncExpiredDonations();
      if (expiredNow && typeof onExpiryCallback === 'function') onExpiryCallback();
      document.querySelectorAll('[data-countdown]').forEach(el => {
        const deadline = el.getAttribute('data-countdown');
        const status = el.getAttribute('data-status') || '';
        const info = getCountdownInfo(deadline, status);
        el.textContent = '⏱ ' + info.text;
        el.className = 'countdown-pill ' + info.cls;
      });
    }
    updateAll();
    if (!timerStarted) {
      timerStarted = true;
      setInterval(updateAll, 1000);
    }
  }

  function computeMatchScore(donation, request) {
    const deadlineOk = new Date(donation.pickupDeadline).getTime() > Date.now();
    const catExact = donation.category === request.requiredFoodType;
    const catCompatible =
      catExact ||
      (donation.category === 'Veg' && request.requiredFoodType === 'Cooked Meal') ||
      (donation.category === 'Cooked Meal' && request.requiredFoodType === 'Veg');
    const qtyOk = Number(donation.quantityKg) >= Number(request.quantityKg);
    const pinMatch = donation.pincode && request.pincode && donation.pincode === request.pincode;
    const cityOk = pinMatch || (donation.city || '').trim().toLowerCase() === (request.city || '').trim().toLowerCase();

    let score = 0;
    if (catExact) score += 40;
    else if (catCompatible) score += 25;
    if (qtyOk) score += 25;
    else score += Math.round((Number(donation.quantityKg) / Math.max(1, Number(request.quantityKg))) * 15);
    if (cityOk) score += 25;
    if (deadlineOk) score += 10;

    return {
      score: Math.min(100, score),
      catMatch: catExact,
      catCompatible,
      qtyOk,
      cityOk,
      pinMatch,
      deadlineOk,
      isStrongMatch: catCompatible && qtyOk && cityOk && deadlineOk
    };
  }

  function checkAndNotifyNewMatchesForRequest(request) {
    const db = FoodWiseStorage.getDB();
    let addedNotifications = 0;
    db.donations.forEach(don => {
      if (don.status === 'Available - Waiting for Receiver' && don.donationTarget !== 'animal') {
        const res = computeMatchScore(don, request);
        if (res.isStrongMatch) {
          don.highlightedForMatch = true;
          const msg = `New suitable receiver found for ${don.foodName}`;
          const exists = db.ngoNotifications.some(n => n.donationId === don.id && n.requestId === request.id);
          if (!exists) {
            db.ngoNotifications.unshift({
              id: FoodWiseStorage.generateId('notif'),
              donationId: don.id,
              requestId: request.id,
              message: msg,
              read: false,
              createdAt: new Date().toISOString()
            });
            addedNotifications++;
          }
        }
      }
    });
    if (addedNotifications > 0) FoodWiseStorage.saveDB(db);
    return addedNotifications;
  }

  function openModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) m.classList.add('open');
  }

  function closeModal(modalId) {
    const m = document.getElementById(modalId);
    if (m) m.classList.remove('open');
  }

  function setupModalCloseHandlers() {
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      if (backdrop.dataset.boundClose) return;
      backdrop.dataset.boundClose = '1';
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop) backdrop.classList.remove('open');
      });
    });
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      if (btn.dataset.boundClose) return;
      btn.dataset.boundClose = '1';
      btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
    });
  }

  function readImageAsCompressedBase64(file, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        callback(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = function () { callback(e.target.result); };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function playNotificationChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [587.33, 880.0];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
        gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.26);
      });
    } catch (e) {}
  }

  function showSmsAlertPopup(headerLabel, bodyText) {
    const existing = document.getElementById('fw-sms-otp-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'fw-sms-otp-toast';
    toast.className = 'sms-otp-toast';
    toast.innerHTML = `
      <div class="sms-icon">📩</div>
      <div class="sms-body">
        <div style="font-weight:700; color:#86efac; margin-bottom:2px;">${escapeHTML(headerLabel)}</div>
        <div>${escapeHTML(bodyText)}</div>
      </div>
      <button type="button" onclick="this.parentElement.remove()" style="background:transparent; border:none; color:#94a3b8; font-size:1.1rem; cursor:pointer;">&times;</button>
    `;
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 9500);
  }

  function init3DGameInteractions() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    document.querySelectorAll('.login-gate-backdrop').forEach(gate => {
      if (gate.dataset.parallaxBound) return;
      gate.dataset.parallaxBound = '1';
      gate.addEventListener('mousemove', e => {
        const rect = gate.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        gate.style.setProperty('--mx', mx.toFixed(3));
        gate.style.setProperty('--my', my.toFixed(3));
      });
    });

    document.querySelectorAll('.card-3d, .role-photo-card').forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-5px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    registerServiceWorker();
    initSplashScreen();
    init3DGameInteractions();
  });

  function showSmsOtpToast(phone, otp) {
    const existing = document.getElementById('fw-sms-otp-toast');
    if (existing) existing.remove();
    const masked = 'XXXXXX' + String(phone || '0000').slice(-4);
    const toast = document.createElement('div');
    toast.id = 'fw-sms-otp-toast';
    toast.className = 'sms-otp-toast';
    toast.innerHTML = `
      <div class="sms-icon">📩</div>
      <div class="sms-body">
        <div style="font-weight:700; color:#86efac; margin-bottom:2px;">Messages • Now</div>
        <div>FoodWise OTP: Your OTP is <span class="sms-code">${escapeHTML(otp || '1234')}</span>. Do not share. Sent to +91 ${escapeHTML(masked)}</div>
      </div>
      <button type="button" onclick="this.parentElement.remove()" style="background:transparent; border:none; color:#94a3b8; font-size:1.1rem; cursor:pointer;">&times;</button>
    `;
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 9500);
  }

  global.FoodWiseApp = {
    WORDS_ONLY_REGEX,
    EMAIL_REGEX,
    PHONE_REGEX,
    getBasePath,
    resolveAssetPath,
    escapeHTML,
    formatDateTime,
    toLocalInputValue,
    showPopup,
    showSmsOtpToast,
    showSmsAlertPopup,
    playNotificationChime,
    init3DGameInteractions,
    flagInvalidField,
    validateWordsOnly,
    validatePositiveNumber,
    validateEmailField,
    validatePhoneField,
    getUserTrustInfo,
    getStatusBadgeClass,
    renderStatusBadge,
    getCountdownInfo,
    showToast,
    triggerInstallApp,
    shareContent,
    getRoleDashboardUrl,
    isAdminViewOnly,
    enforceAdminViewOnlyLocks,
    requireAuth,
    logout,
    renderDashboardChrome,
    startCountdownUpdater,
    computeMatchScore,
    checkAndNotifyNewMatchesForRequest,
    openModal,
    closeModal,
    setupModalCloseHandlers,
    readImageAsCompressedBase64
  };
})(window);
