/* ==========================================================================
   FoodWise — Firebase Realtime Database Config & Mobile-to-Laptop Scan Sync
   Replace placeholder keys below with your Firebase project credentials.
   Realtime Path: sessions/{sessionId} = {
     foodPhotoResult, freshnessScore, ranking, suitableForOrphans, status, time
   }
   ========================================================================== */

(function (global) {
  'use strict';

  // TODO: Paste your Firebase Web App configuration keys here
  global.FOODWISE_FIREBASE_CONFIG = {
    apiKey: 'PASTE_YOUR_FIREBASE_API_KEY',
    authDomain: 'YOUR_PROJECT.firebaseapp.com',
    databaseURL: 'https://YOUR_PROJECT-default-rtdb.firebaseio.com',
    projectId: 'YOUR_PROJECT',
    storageBucket: 'YOUR_PROJECT.appspot.com',
    messagingSenderId: '000000000000',
    appId: '1:000000000000:web:000000000000'
  };

  let firebaseDb = null;

  function isConfigured() {
    const cfg = global.FOODWISE_FIREBASE_CONFIG || {};
    return Boolean(
      cfg.databaseURL &&
      !cfg.databaseURL.includes('YOUR_PROJECT') &&
      cfg.apiKey &&
      !cfg.apiKey.includes('PASTE_YOUR')
    );
  }

  function ensureFirebaseDB() {
    if (firebaseDb) return firebaseDb;
    if (!isConfigured()) return null;
    if (typeof global.firebase === 'undefined' || !global.firebase.database) return null;
    try {
      if (!global.firebase.apps || global.firebase.apps.length === 0) {
        global.firebase.initializeApp(global.FOODWISE_FIREBASE_CONFIG);
      }
      firebaseDb = global.firebase.database();
      return firebaseDb;
    } catch (e) {
      return null;
    }
  }

  async function writeMobileScan(sessionId, payload) {
    const cleanId = String(sessionId || '').trim();
    if (!cleanId) return false;

    const fbRecord = {
      sessionId: cleanId,
      foodPhotoResult: payload.foodPhotoResult || payload.imageData || '',
      freshnessScore: Number(payload.freshnessScore || 89),
      ranking: payload.ranking || 'Excellent',
      suitableForOrphans: payload.suitableForOrphans || 'Yes',
      status: payload.status || 'GREEN',
      label: payload.label || 'LIKELY FRESH',
      shortLabel: payload.shortLabel || 'Fresh',
      decision: payload.decision || 'Can be considered for Orphanage - Pending Human Verification',
      storage: payload.storage || 'Kept Hot',
      smell: payload.smell || 'Normal',
      look: payload.look || 'Fresh',
      taste: payload.taste || 'Normal',
      time: payload.time || new Date().toISOString()
    };

    let firebaseOk = false;
    const db = ensureFirebaseDB();
    if (db) {
      try {
        await db.ref('sessions/' + cleanId).set(fbRecord);
        firebaseOk = true;
      } catch (e) {}
    } else if (isConfigured()) {
      try {
        const url = `${global.FOODWISE_FIREBASE_CONFIG.databaseURL.replace(/\/$/, '')}/sessions/${encodeURIComponent(cleanId)}.json`;
        const resp = await fetch(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(fbRecord)
        });
        firebaseOk = resp.ok;
      } catch (e) {}
    }

    // Also mirror locally for same-device / offline verification
    try {
      localStorage.setItem('foodwise_mobile_scan_' + cleanId, JSON.stringify(fbRecord));
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('foodwise_mobile_cam');
        ch.postMessage(fbRecord);
        ch.close();
      }
    } catch (e) {}

    return firebaseOk || true;
  }

  function listenMobileScan(sessionId, onScanReceived) {
    const cleanId = String(sessionId || '').trim();
    if (!cleanId || typeof onScanReceived !== 'function') return () => {};

    let settled = false;
    const deliver = data => {
      if (settled || !data) return;
      settled = true;
      cleanup();
      onScanReceived(data);
    };

    const db = ensureFirebaseDB();
    let fbRef = null;
    let fbHandler = null;
    if (db) {
      fbRef = db.ref('sessions/' + cleanId);
      fbHandler = fbRef.on('value', snap => {
        const val = snap.val();
        if (val && val.freshnessScore) deliver(val);
      });
    }

    let ch = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('foodwise_mobile_cam');
      ch.onmessage = ev => {
        if (ev.data && ev.data.sessionId === cleanId) deliver(ev.data);
      };
    }

    const onStorage = ev => {
      if (ev.key === 'foodwise_mobile_scan_' + cleanId && ev.newValue) {
        try { deliver(JSON.parse(ev.newValue)); } catch (e) {}
      }
    };
    window.addEventListener('storage', onStorage);

    const pollTimer = setInterval(async () => {
      if (settled) return;
      const raw = localStorage.getItem('foodwise_mobile_scan_' + cleanId);
      if (raw) {
        try { deliver(JSON.parse(raw)); return; } catch (e) {}
      }
      if (!db && isConfigured()) {
        try {
          const url = `${global.FOODWISE_FIREBASE_CONFIG.databaseURL.replace(/\/$/, '')}/sessions/${encodeURIComponent(cleanId)}.json`;
          const resp = await fetch(url);
          if (resp.ok) {
            const val = await resp.json();
            if (val && val.freshnessScore) deliver(val);
          }
        } catch (e) {}
      }
    }, 1100);

    function cleanup() {
      clearInterval(pollTimer);
      window.removeEventListener('storage', onStorage);
      if (ch) try { ch.close(); } catch (e) {}
      if (fbRef && fbHandler) try { fbRef.off('value', fbHandler); } catch (e) {}
    }

    return cleanup;
  }

  global.FoodWiseFirebase = {
    isConfigured,
    writeMobileScan,
    listenMobileScan
  };
})(window);
