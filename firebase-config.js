/* ==========================================================================
   FoodWise — Single Unified Firebase Config & Realtime Database Sync
   Uses Firebase CDN Compat SDK ONLY (plain HTML/CSS/JS, no npm / no import)
   Database Path: scanSessions/{sessionId}
   ========================================================================== */

(function (global) {
  'use strict';

  var firebaseConfig = {
    apiKey: "AIzaSyA-ycZPHQjOJHf0UOK5N99OgyeTCVR-ULA",
    authDomain: "foodwise-fdd9d.firebaseapp.com",
    databaseURL: "https://foodwise-fdd9d-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "foodwise-fdd9d",
    storageBucket: "foodwise-fdd9d.firebasestorage.app",
    messagingSenderId: "284600777920",
    appId: "1:284600777920:web:6c51a3d013063355080125",
    measurementId: "G-EW0SEDSC1M"
  };

  global.FOODWISE_FIREBASE_CONFIG = firebaseConfig;

  var firebaseDb = null;

  function ensureFirebaseDB() {
    if (firebaseDb) return firebaseDb;
    if (typeof global.firebase === 'undefined' || !global.firebase.database) {
      console.error('[FoodWise Firebase] Firebase Compat SDK is not loaded.');
      return null;
    }
    try {
      if (!global.firebase.apps || global.firebase.apps.length === 0) {
        global.firebase.initializeApp(firebaseConfig);
      }
      firebaseDb = global.firebase.database();
      return firebaseDb;
    } catch (err) {
      console.error('[FoodWise Firebase] initializeApp error:', err);
      return null;
    }
  }

  function isConfigured() {
    return Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL);
  }

  async function writeMobileScan(sessionId, payload) {
    var cleanId = String(sessionId || '').trim();
    if (!cleanId) {
      return { ok: false, reason: 'Missing sessionId in URL.' };
    }

    var path = 'scanSessions/' + cleanId;
    var db = ensureFirebaseDB();
    if (!db) {
      return {
        ok: false,
        reason: 'Firebase Realtime Database SDK could not initialize. Check internet connection.'
      };
    }

    var numericScore = Number(
      payload && payload.score != null ? payload.score : (payload && payload.freshnessScore != null ? payload.freshnessScore : 92)
    );
    var isSuitable = (payload && typeof payload.suitable === 'boolean')
      ? payload.suitable
      : numericScore >= 70;

    var fbRecord = {
      score: numericScore,
      status: 'completed',
      suitable: isSuitable,
      foodName: String((payload && payload.foodName) || ''),
      timestamp: Date.now(),
      ranking: (payload && payload.ranking) || (numericScore >= 85 ? 'Excellent' : numericScore >= 70 ? 'Good' : numericScore >= 45 ? 'Risky' : 'Spoiled'),
      freshnessStatus: (payload && payload.freshnessStatus) || (isSuitable ? 'GREEN' : 'RED'),
      label: (payload && payload.label) || (isSuitable ? 'LIKELY FRESH' : 'NOT SUITABLE FOR HUMANS'),
      shortLabel: (payload && payload.shortLabel) || (isSuitable ? 'Fresh' : 'Spoiled'),
      decision: (payload && payload.decision) || '',
      foodPhotoResult: (payload && payload.foodPhotoResult) || '',
      storage: (payload && payload.storage) || 'Kept Hot',
      smell: (payload && payload.smell) || 'Normal',
      look: (payload && payload.look) || 'Fresh',
      taste: (payload && payload.taste) || 'Normal'
    };

    console.log('[FoodWise Phone] sessionId:', cleanId);
    console.log('[FoodWise Phone] Firebase path:', path);
    console.log('[FoodWise Phone] Writing payload via set():', fbRecord);

    try {
      await db.ref(path).set(fbRecord);
      console.log('[FoodWise Phone] Firebase write success at', path);
      return { ok: true, path: path, data: fbRecord };
    } catch (err) {
      var exactErr = ((err && err.code) ? err.code + ': ' : '') + ((err && err.message) || String(err));
      console.error('[FoodWise Phone] Firebase write failed:', exactErr, err);
      return { ok: false, reason: exactErr, error: err };
    }
  }

  function listenMobileScan(sessionId, onScanReceived, onListenError) {
    var cleanId = String(sessionId || '').trim();
    if (!cleanId || typeof onScanReceived !== 'function') return function () {};

    var path = 'scanSessions/' + cleanId;
    var db = ensureFirebaseDB();
    console.log('[FoodWise Laptop] sessionId:', cleanId);
    console.log('[FoodWise Laptop] Firebase path:', path);

    if (!db) {
      if (typeof onListenError === 'function') {
        onListenError(new Error('Firebase Realtime Database SDK not loaded.'));
      }
      return function () {};
    }

    var settled = false;
    var fbRef = db.ref(path);

    function cleanup() {
      try { fbRef.off('value', handleValue); } catch (e) {}
    }

    function handleValue(snap) {
      var val = snap.val();
      console.log('[FoodWise Laptop] listener received data:', val);
      if (!settled && val && val.status === 'completed') {
        settled = true;
        cleanup();
        onScanReceived(val);
      }
    }

    function handleError(err) {
      var exactErr = ((err && err.code) ? err.code + ': ' : '') + ((err && err.message) || String(err));
      console.error('[FoodWise Laptop] onValue listener error:', exactErr, err);
      if (typeof onListenError === 'function') onListenError(err);
    }

    fbRef.on('value', handleValue, handleError);
    return cleanup;
  }

  global.FoodWiseFirebase = {
    isConfigured: isConfigured,
    writeMobileScan: writeMobileScan,
    listenMobileScan: listenMobileScan
  };
})(window);
