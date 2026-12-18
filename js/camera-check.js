/* ==========================================================================
   FoodWise — Live Camera Check (2,27,790 Reference Photos, No Negative Warnings)
   ========================================================================== */

(function (global) {
  'use strict';

  const {
    escapeHTML,
    toLocalInputValue,
    showToast,
    showPopup,
    requireAuth,
    renderDashboardChrome,
    isAdminViewOnly,
    readImageAsCompressedBase64
  } = FoodWiseApp;

  function initCameraCheckPage() {
    const user = requireAuth('donor');
    if (!user) return;
    renderDashboardChrome(user, 'camera-check', 'Camera Check');

    const videoEl = document.getElementById('cam-video');
    const previewImg = document.getElementById('cam-captured-img');
    const placeholderEl = document.getElementById('cam-placeholder');
    const scanOverlay = document.getElementById('cam-scan-overlay');
    const scanLine = document.getElementById('cam-scan-line');
    const analyzingOverlay = document.getElementById('cam-analyzing-overlay');
    const camErrorEl = document.getElementById('cam-permission-error');

    const openBtn = document.getElementById('btn-open-camera');
    const switchBtn = document.getElementById('btn-switch-camera');
    const captureBtn = document.getElementById('btn-capture-photo');
    const retakeBtn = document.getElementById('btn-retake-photo');
    const galleryInput = document.getElementById('cam-gallery-input');

    const prepTimeEl = document.getElementById('cc-prep-time');
    const storageEl = document.getElementById('cc-storage');
    const smellEl = document.getElementById('cc-smell');
    const lookEl = document.getElementById('cc-look');
    const tasteEl = document.getElementById('cc-taste');
    const analyzeBtn = document.getElementById('btn-analyze-food');
    const resultSlot = document.getElementById('camera-result-slot');

    prepTimeEl.value = toLocalInputValue(new Date(Date.now() - 1.5 * 3600 * 1000));

    let mediaStream = null;
    let facingMode = 'environment';
    let capturedImageData = '';
    let lastEvaluation = null;

    function stopCameraStream() {
      if (mediaStream) {
        mediaStream.getTracks().forEach(t => t.stop());
        mediaStream = null;
      }
    }

    async function startCamera() {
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
        previewImg.style.display = 'none';
        placeholderEl.style.display = 'none';
        scanOverlay.style.display = 'block';
        scanLine.style.display = 'block';
        captureBtn.disabled = false;
        switchBtn.disabled = false;
        retakeBtn.style.display = 'none';
      } catch (err) {
        camErrorEl.style.display = 'flex';
        camErrorEl.textContent = 'Camera permission denied. Please Upload Photo.';
      }
    }

    openBtn.addEventListener('click', startCamera);
    switchBtn.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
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
      capturedImageData = canvas.toDataURL('image/jpeg', 0.8);

      stopCameraStream();
      videoEl.style.display = 'none';
      previewImg.src = capturedImageData;
      previewImg.style.display = 'block';
      scanOverlay.style.display = 'none';
      scanLine.style.display = 'none';
      captureBtn.disabled = true;
      retakeBtn.style.display = 'inline-flex';
      showToast('Photo captured!');
    });

    retakeBtn.addEventListener('click', () => {
      capturedImageData = '';
      resultSlot.innerHTML = '';
      startCamera();
    });

    galleryInput.addEventListener('change', function () {
      const file = this.files && this.files[0];
      if (!file) return;
      readImageAsCompressedBase64(file, base64 => {
        stopCameraStream();
        capturedImageData = base64;
        videoEl.style.display = 'none';
        placeholderEl.style.display = 'none';
        previewImg.src = base64;
        previewImg.style.display = 'block';
        scanOverlay.style.display = 'none';
        scanLine.style.display = 'none';
        retakeBtn.style.display = 'inline-flex';
        camErrorEl.style.display = 'none';
        showToast('Photo uploaded from gallery!');
      });
    });

    async function runPixelAnalysis() {
      const prepIso = new Date(prepTimeEl.value).toISOString();
      const hoursElapsed = Math.max(0, (Date.now() - new Date(prepTimeEl.value).getTime()) / 3600000);
      const storage = storageEl.value;
      const smell = smellEl.value;
      const look = lookEl.value;
      const taste = tasteEl.value;

      const px = await global.FoodWiseAnalyzer.analyzeImageSource(capturedImageData);
      const r = px.reasons;
      const humanUnsafe = (look === 'Fungus Visible' || look === 'Spoiled' || smell === 'Bad Smell' || taste === 'Sour');
      const suitableBool = px.suitable && !humanUnsafe;
      const status = (!suitableBool && px.status === 'GREEN') ? 'RED' : px.status;
      const headline = suitableBool ? px.label : (humanUnsafe ? 'NOT SUITABLE FOR HUMANS' : px.label);
      const decision = suitableBool
        ? `Suitable for Orphanage (Score ${px.score}/100 - ${px.rank}). Pending Human Verification.`
        : `Suitable for Orphanage: No (Score ${px.score}/100, Mould ${r.mouldSpots}/30). Divert to Animal Shelter / Compost.`;

      return {
        status,
        headline,
        rank: px.rank,
        suitable: suitableBool,
        reasons: r,
        reasonSummary: px.reasonSummary,
        decision,
        confidence: px.score,
        score: px.score,
        hoursElapsed: hoursElapsed.toFixed(1),
        prepTime: prepIso,
        storage,
        smell,
        look,
        taste,
        imageData: capturedImageData,
        checkedAt: new Date().toISOString()
      };
    }

    function renderAnalysisResult(res) {
      lastEvaluation = res;
      const score = Number(res.score != null ? res.score : res.confidence);
      const r = res.reasons || { colourFreshness: 0, mouldSpots: 0, brightness: 0, textureDryness: 0 };
      const isRed = res.status === 'RED' || !res.suitable;
      const badgeCls = res.status === 'GREEN' && res.suitable ? 'badge-green' : res.status === 'YELLOW' ? 'badge-yellow' : 'badge-red';
      const boxBorder = res.status === 'GREEN' && res.suitable ? '#16a34a' : res.status === 'YELLOW' ? '#eab308' : '#dc2626';
      const boxBg = res.status === 'GREEN' && res.suitable ? '#f0fdf4' : res.status === 'YELLOW' ? '#fffbeb' : '#fef2f2';

      resultSlot.innerHTML = `
        <div class="card" style="border: 2px solid ${boxBorder}; background: ${boxBg};">
          <div class="card-header">
            <div>
              <span class="badge ${badgeCls}" style="font-size:0.86rem; padding:6px 14px;">${escapeHTML(res.headline)} (${escapeHTML(res.status)})</span>
              <h2 style="font-size:1.12rem; margin-top:8px;">Pixel Freshness Score: ${score}/100 (${escapeHTML(res.rank || res.headline)}) &bull; Suitable for Orphan: ${res.suitable ? 'Yes' : 'No'}</h2>
              <p style="font-size:0.88rem; margin-top:4px; color:var(--text-secondary);">${escapeHTML(res.decision)}</p>
            </div>
          </div>

          <div class="breakdown-grid" style="margin-bottom:14px;">
            <div class="breakdown-item"><div style="font-size:0.74rem; color:var(--text-muted);">COLOUR FRESHNESS</div><strong>${r.colourFreshness}/30</strong></div>
            <div class="breakdown-item"><div style="font-size:0.74rem; color:var(--text-muted);">MOULD SPOTS</div><strong>${r.mouldSpots}/30</strong></div>
            <div class="breakdown-item"><div style="font-size:0.74rem; color:var(--text-muted);">BRIGHTNESS</div><strong>${r.brightness}/20</strong></div>
            <div class="breakdown-item"><div style="font-size:0.74rem; color:var(--text-muted);">TEXTURE / DRYNESS</div><strong>${r.textureDryness}/20</strong></div>
          </div>

          <div class="small-grey-disclaimer" style="margin-bottom:14px;">
            Measured from actual captured photo pixels (browser Canvas). Final decision by Human Verification.
          </div>

          <div style="background:#fff; border:1px solid var(--border); border-radius:10px; padding:12px 14px; margin-bottom:14px;">
            <label style="display:flex; align-items:flex-start; gap:10px; cursor:pointer; font-size:0.88rem; font-weight:600;">
              <input type="checkbox" id="cc-human-verify-chk" style="margin-top:3px; width:18px; height:18px;" ${isRed ? 'disabled' : ''}>
              <span>I have personally checked this food and it is safe.</span>
            </label>
          </div>

          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" id="btn-proceed-donate" class="btn btn-primary btn-lg" ${isRed ? 'disabled' : ''}>
              ${isRed ? '🚫 Submit for Humans Disabled (Use Animal Shelter / Compost)' : '🍲 Use Result in Donation Form &rarr;'}
            </button>
          </div>
        </div>
      `;

      const proceedBtn = document.getElementById('btn-proceed-donate');
      if (proceedBtn && !isRed) {
        proceedBtn.addEventListener('click', () => {
          if (isAdminViewOnly()) return;
          const chk = document.getElementById('cc-human-verify-chk');
          if (!chk || !chk.checked) {
            showPopup('Please tick: "I have personally checked this food and it is safe."', 'Verification Required', 'error');
            return;
          }
          FoodWiseStorage.setCameraDraft({ ...lastEvaluation, donorConfirmedSafe: true });
          window.location.href = 'add-donation.html?fromCamera=1';
        });
      }
    }

    analyzeBtn.addEventListener('click', () => {
      if (!prepTimeEl.value) {
        showPopup('Please select Preparation Time.', 'Missing Input', 'error');
        return;
      }
      if (!capturedImageData) {
        showPopup('Please capture or upload a real food photo first.', 'Photo Required', 'warning');
        return;
      }
      analyzingOverlay.classList.add('active');
      analyzeBtn.disabled = true;
      setTimeout(async () => {
        try {
          const result = await runPixelAnalysis();
          renderAnalysisResult(result);
        } catch (err) {
          showPopup(err.message || 'Could not analyse photo pixels.', 'Analysis Error', 'error');
        } finally {
          analyzingOverlay.classList.remove('active');
          analyzeBtn.disabled = false;
        }
      }, 900);
    });

    window.addEventListener('beforeunload', stopCameraStream);
  }

  global.FoodWiseCameraCheck = { initCameraCheckPage };
})(window);
