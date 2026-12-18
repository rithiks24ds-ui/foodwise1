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
      return { ok: false, errorCode: 'MISSING_SESSION', errorMessage: 'Missing sessionId in URL.', reason: 'MISSING_SESSION: Missing sessionId in URL.' };
    }

    var path = 'scanSessions/' + cleanId;
    var db = ensureFirebaseDB();
    if (!db) {
      var sdkMsg = 'Firebase Realtime Database SDK could not initialize. Check internet connection.';
      console.error('[FoodWise Phone] error:', 'SDK_NOT_LOADED', sdkMsg);
      return {
        ok: false,
        errorCode: 'SDK_NOT_LOADED',
        errorMessage: sdkMsg,
        reason: 'SDK_NOT_LOADED: ' + sdkMsg
      };
    }

    var numericScore = Number(
      payload && payload.score != null ? payload.score : 0
    );
    var isSuitable = Boolean(payload && payload.suitable);
    var rankText = String(
      (payload && payload.rank) ||
      (numericScore >= 85 ? 'Excellent' : numericScore >= 70 ? 'Good' : numericScore >= 50 ? 'Fair / Dull' : 'Spoiled')
    );

    // Send ONLY small compact fields + 4 reason points — NEVER send base64 images or large data
    var fbRecord = {
      score: numericScore,
      rank: rankText,
      suitable: isSuitable,
      status: 'completed',
      timestamp: Date.now()
    };
    if (payload && payload.reasons) {
      fbRecord.reasons = {
        colourFreshness: Number(payload.reasons.colourFreshness || 0),
        mouldSpots: Number(payload.reasons.mouldSpots || 0),
        brightness: Number(payload.reasons.brightness || 0),
        textureDryness: Number(payload.reasons.textureDryness || 0)
      };
    }

    var payloadSize = JSON.stringify(fbRecord).length;
    var writeStartMs = Date.now();
    console.log('[FoodWise Phone] sessionId:', cleanId);
    console.log('[FoodWise Phone] Firebase path:', path);
    console.log('[FoodWise Phone] payload size:', payloadSize, 'bytes', fbRecord);
    console.log('[FoodWise Phone] write start time:', new Date(writeStartMs).toISOString());

    var timeoutId = null;
    try {
      var timeoutPromise = new Promise(function (_, reject) {
        timeoutId = setTimeout(function () {
          var timeoutErr = new Error('Firebase update timed out after 5 seconds. Check database rules or internet connection.');
          timeoutErr.code = 'TIMEOUT';
          reject(timeoutErr);
        }, 5000);
      });

      await Promise.race([
        db.ref(path).update(fbRecord),
        timeoutPromise
      ]);

      clearTimeout(timeoutId);
      var writeSuccessMs = Date.now();
      console.log(
        '[FoodWise Phone] write success time:',
        new Date(writeSuccessMs).toISOString(),
        '(elapsed:',
        (writeSuccessMs - writeStartMs) + 'ms)'
      );
      return { ok: true, path: path, data: fbRecord };
    } catch (err) {
      if (timeoutId) clearTimeout(timeoutId);
      var errCode = (err && err.code) ? String(err.code) : 'FIREBASE_ERROR';
      var errMsg = (err && err.message) ? String(err.message) : String(err);
      var exactErr = errCode + ': ' + errMsg;
      console.error('[FoodWise Phone] write error at', new Date().toISOString(), '| error:', exactErr, err);
      return { ok: false, errorCode: errCode, errorMessage: errMsg, reason: exactErr, error: err };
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
      console.log('[FoodWise Laptop] onValue listener received data:', val, '| time:', new Date().toISOString());
      if (!settled && val && val.status === 'completed') {
        settled = true;
        cleanup();
        onScanReceived(val);
      }
    }

    function handleError(err) {
      var errCode = (err && err.code) ? String(err.code) : 'FIREBASE_LISTEN_ERROR';
      var errMsg = (err && err.message) ? String(err.message) : String(err);
      console.error('[FoodWise Laptop] onValue error:', errCode + ': ' + errMsg, err);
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
