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

  function listenMobileScan(sessionId, onScanReceived, onListenError, onDebugLog) {
    var cleanId = String(sessionId || '').trim();
    if (!cleanId || typeof onScanReceived !== 'function') return function () {};

    var path = 'scanSessions/' + cleanId;
    var db = ensureFirebaseDB();
    console.log('[FoodWise Laptop] sessionId:', cleanId);
    console.log('[FoodWise Laptop] Firebase path:', path);

    function emitDebug(source, msg, payload) {
      if (typeof onDebugLog === 'function') {
        try { onDebugLog(source, msg, payload); } catch (e) {}
      }
    }

    if (!db) {
      var noDbErr = new Error('Firebase Realtime Database SDK not loaded.');
      emitDebug('init', 'Error: Firebase Realtime Database SDK not loaded.', null);
      if (typeof onListenError === 'function') onListenError(noDbErr);
      return function () {};
    }

    var settled = false;
    var pollTimer = null;
    var fbRef = db.ref(path);

    function cleanup() {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      try { fbRef.off('value', handleValue); } catch (e) {}
      console.log('[FoodWise Laptop] Stopped onValue listener and 2s polling for', path);
    }

    function evaluateSnapshot(sourceLabel, snap) {
      if (settled) return;
      var val = snap && typeof snap.val === 'function' ? snap.val() : null;
      console.log('[FoodWise Laptop][' + sourceLabel + '] received data:', val, '| time:', new Date().toISOString());

      if (!val) {
        emitDebug(sourceLabel, 'Waiting... (no data yet at ' + path + ')', null);
        return;
      }

      var statusNorm = String(val.status || '').trim().toLowerCase();
      if (statusNorm !== 'completed') {
        var skipReason = 'Data received, popup NOT shown: status is "' + String(val.status || 'missing') + '" (expected "completed")';
        console.warn('[FoodWise Laptop][' + sourceLabel + ']', skipReason, val);
        emitDebug(sourceLabel, skipReason, val);
        return;
      }

      // Accept score as number or string, suitable true/false; do NOT block if rank or reasons missing
      var rawScore = val.score != null && val.score !== '' ? val.score : val.freshnessScore;
      var parsedScore = Number(rawScore);
      if (rawScore == null || rawScore === '' || Number.isNaN(parsedScore)) {
        var badScoreReason = 'Data received, popup NOT shown: invalid or missing score (' + String(rawScore) + ')';
        console.warn('[FoodWise Laptop][' + sourceLabel + ']', badScoreReason, val);
        emitDebug(sourceLabel, badScoreReason, val);
        return;
      }

      emitDebug(sourceLabel, 'Completed data received! Showing popup (score ' + parsedScore + ')...', val);
      settled = true;
      cleanup();
      onScanReceived(val);
    }

    function handleValue(snap) {
      evaluateSnapshot('onValue', snap);
    }

    function handleError(err) {
      var errCode = (err && err.code) ? String(err.code) : 'FIREBASE_LISTEN_ERROR';
      var errMsg = (err && err.message) ? String(err.message) : String(err);
      var fullErr = errCode + ': ' + errMsg;
      console.error('[FoodWise Laptop] onValue error:', fullErr, err);
      emitDebug('onValue error', fullErr, null);
      if (typeof onListenError === 'function') onListenError(err);
    }

    emitDebug('init', 'Started onValue() + 2s get() polling for ' + path, null);
    fbRef.on('value', handleValue, handleError);

    // 2-second get() polling fallback in case WebSocket onValue does not fire in Incognito/network
    pollTimer = setInterval(function () {
      if (settled) return;
      var readPromise = typeof fbRef.get === 'function' ? fbRef.get() : fbRef.once('value');
      readPromise.then(function (snap) {
        evaluateSnapshot('poll get()', snap);
      }).catch(function (err) {
        var errMsg = ((err && err.code) ? err.code + ': ' : '') + ((err && err.message) || String(err));
        console.error('[FoodWise Laptop][poll get()] error:', errMsg, err);
        emitDebug('poll get() error', errMsg, null);
      });
    }, 2000);

    return cleanup;
  }

  global.FoodWiseFirebase = {
    cacheVersion: 'foodwise-pwa-v16',
    isConfigured: isConfigured,
    writeMobileScan: writeMobileScan,
    listenMobileScan: listenMobileScan
  };
})(window);
