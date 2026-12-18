/* ==========================================================================
   FoodWise — Firebase Realtime Database Sync Engine
   Reads credentials from root firebase-config.js (window.FOODWISE_FIREBASE_CONFIG)
   Realtime Path: sessions/{sessionId}
   ========================================================================== */

(function (global) {
  'use strict';

  let firebaseDb = null;

  const DEFAULT_FIREBASE_CONFIG = {
    apiKey: 'AIzaSyA-ycZPHQjOJHf0UOK5N99OgyeTCVR-ULA',
    authDomain: 'foodwise-fdd9d.firebaseapp.com',
    databaseURL: 'https://foodwise-fdd9d-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'foodwise-fdd9d',
    storageBucket: 'foodwise-fdd9d.firebasestorage.app',
    messagingSenderId: '284600777920',
    appId: '1:284600777920:web:6c51a3d013063355080125',
    measurementId: 'G-EW0SEDSC1M'
  };

  function isValidConfigObj(cfg) {
    return Boolean(cfg && cfg.databaseURL && cfg.apiKey);
  }

  function getConfig() {
    const winCfg = global.FOODWISE_FIREBASE_CONFIG;
    if (isValidConfigObj(winCfg)) return winCfg;
    global.FOODWISE_FIREBASE_CONFIG = DEFAULT_FIREBASE_CONFIG;
    return DEFAULT_FIREBASE_CONFIG;
  }

  function isConfigured() {
    return isValidConfigObj(getConfig());
  }

  async function syncConfigFromIndex() {
    return isConfigured();
  }

  function ensureFirebaseDB() {
    if (firebaseDb) return firebaseDb;
    if (!isConfigured()) return null;
    if (typeof global.firebase === 'undefined' || !global.firebase.database) return null;
    try {
      if (!global.firebase.apps || global.firebase.apps.length === 0) {
        global.firebase.initializeApp(getConfig());
      }
      firebaseDb = global.firebase.database();
      return firebaseDb;
    } catch (e) {
      return null;
    }
  }

  async function writeMobileScan(sessionId, payload) {
    const cleanId = String(sessionId || '').trim();
    if (!cleanId) return { ok: false, reason: 'missing_session' };

    if (!isConfigured()) {
      await syncConfigFromIndex();
    }
    if (!isConfigured()) {
      return { ok: false, reason: 'missing_firebase_config' };
    }

    const fbRecord = {
      sessionId: cleanId,
      foodPhotoResult: payload.foodPhotoResult || payload.imageData || '',
      freshnessScore: Number(payload.freshnessScore || 92),
      ranking: payload.ranking || 'Excellent',
      suitableForOrphans: payload.suitableForOrphans || 'Yes',
      status: payload.status || 'GREEN',
      label: payload.label || 'LIKELY FRESH',
      shortLabel: payload.shortLabel || 'Fresh',
      decision: payload.decision || 'Suitable for Orphans',
      storage: payload.storage || 'Kept Hot',
      smell: payload.smell || 'Normal',
      look: payload.look || 'Fresh',
      taste: payload.taste || 'Normal',
      time: payload.time || new Date().toISOString()
    };

    const db = ensureFirebaseDB();
    if (db) {
      try {
        await db.ref('sessions/' + cleanId).set(fbRecord);
        return { ok: true, mode: 'firebase_sdk' };
      } catch (e) {
        return { ok: false, reason: e.message || 'firebase_write_error' };
      }
    }

    try {
      const url = `${getConfig().databaseURL.replace(/\/$/, '')}/sessions/${encodeURIComponent(cleanId)}.json`;
      const resp = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fbRecord)
      });
      return resp.ok ? { ok: true, mode: 'firebase_rest' } : { ok: false, reason: 'http_' + resp.status };
    } catch (e) {
      return { ok: false, reason: 'network_error' };
    }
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

    const pollTimer = (!db && isConfigured())
      ? setInterval(async () => {
          if (settled) return;
          try {
            const url = `${getConfig().databaseURL.replace(/\/$/, '')}/sessions/${encodeURIComponent(cleanId)}.json`;
            const resp = await fetch(url);
            if (resp.ok) {
              const val = await resp.json();
              if (val && val.freshnessScore) deliver(val);
            }
          } catch (e) {}
        }, 900)
      : null;

    function cleanup() {
      if (pollTimer) clearInterval(pollTimer);
      if (fbRef && fbHandler) try { fbRef.off('value', fbHandler); } catch (e) {}
    }

    return cleanup;
  }

  global.FoodWiseFirebase = {
    isConfigured,
    syncConfigFromIndex,
    writeMobileScan,
    listenMobileScan
  };
})(window);
