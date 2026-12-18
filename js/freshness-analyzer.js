/* ==========================================================================
   FoodWise — Real Browser Canvas Pixel Freshness Analyzer
   Measures actual captured/uploaded food photo pixels:
     - Brightness (luminance), Dark spoilage ratio
     - Colour saturation & Colour dullness
     - Green/grey/pale mould spots & brown spoilage patches
     - Oil/moisture shine, Texture dryness & Blur sharpness
   Calculates deterministic 0-100 score = Colour(30) + Mould(30) + Brightness(20) + Texture(20)
   ========================================================================== */

(function (global) {
  'use strict';

  var GRID = 128;

  function clampInt(val, min, max) {
    var r = Math.round(val);
    if (r < min) return min;
    if (r > max) return max;
    return r;
  }

  function analyzeImageData(imageData) {
    var data = imageData.data;
    var w = imageData.width;
    var h = imageData.height;
    var n = w * h;

    var sumY = 0;
    var sumS = 0;
    var dark = 0;
    var dullSum = 0;
    var vibrantSum = 0;
    var shine = 0;
    var mould = 0;
    var brown = 0;
    var edgeSum = 0;
    var lumas = new Float64Array(n);

    for (var i = 0, p = 0; i < data.length; i += 4, p++) {
      var r = data[i];
      var g = data[i + 1];
      var b = data[i + 2];

      var luma = 0.299 * r + 0.587 * g + 0.114 * b;
      lumas[p] = luma;

      var mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
      var mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
      var sat = mx === 0 ? 0 : (mx - mn) / mx;

      sumY += luma;
      sumS += sat;

      if (luma < 58) dark++;

      // Smooth colour dullness weight (avoids sudden step jumps)
      if (luma < 195) {
        var dullW = (0.32 - sat) / 0.22;
        if (dullW > 0) dullSum += (dullW > 1 ? 1 : dullW);
      }

      // Vibrant rich fresh food pigments
      if (luma >= 75 && luma <= 235) {
        var vibW = (sat - 0.36) / 0.24;
        if (vibW > 0) vibrantSum += (vibW > 1 ? 1 : vibW);
      }

      // Glossy oil / moisture shine specular points
      if (luma > 212 && luma < 252 && sat < 0.32) shine++;

      // Green-grey / bluish-grey / fuzzy pale mould spots
      if (
        luma >= 35 && luma <= 200 &&
        (
          (g >= r + 3 && g >= b - 8 && sat < 0.50) ||
          (b >= r && g >= r && sat < 0.35) ||
          (sat < 0.14 && luma >= 105 && luma <= 195)
        )
      ) {
        mould++;
      }

      // Dark brown / muddy spoilage patches
      if (luma < 100 && sat < 0.52 && (r - b) >= 8 && (r - b) <= 75) {
        brown++;
      }
    }

    // Spatial gradient sharpness (measures texture clarity vs blur)
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var idx = y * w + x;
        edgeSum += Math.abs(lumas[idx] - lumas[idx - 1]) + Math.abs(lumas[idx] - lumas[idx - w]);
      }
    }

    var avgY = sumY / n;
    var avgSat = sumS / n;
    var vibR = vibrantSum / n;
    var dullR = dullSum / n;
    var mouldR = mould / n;
    var brownR = brown / n;
    var darkR = dark / n;
    var shineR = shine / n;
    var edgeSharpness = edgeSum / n;

    // 1. Colour freshness (0-30)
    var satPts = Math.min(19, avgSat * 46);
    var vibPts = Math.min(13, vibR * 28);
    var dullPen = Math.min(15, Math.max(0, dullR - 0.24) * 20);
    var mouldColPen = Math.min(9, Math.max(0, mouldR - 0.05) * 48);
    var colourFreshness = clampInt(satPts + vibPts - dullPen - mouldColPen, 0, 30);

    // 2. Mould spots (0-30)
    var mouldPen = Math.max(0, mouldR - 0.032) * 145;
    var brownPen = Math.max(0, brownR - 0.065) * 75;
    var darkSpoilPen = Math.max(0, darkR - 0.28) * 35;
    var mouldSpots = clampInt(30 - mouldPen - brownPen - darkSpoilPen, 0, 30);

    // 3. Brightness (0-20) — 19-20/20 only when photo is truly bright AND sharp/clear
    var lumaDist = avgY < 110 ? (110 - avgY) / 110 : (avgY > 175 ? (avgY - 175) / 80 : 0);
    var brightBase = 17;
    var clarityLightBonus = (avgY >= 125 && avgY <= 172 && darkR < 0.12 && dullR < 0.12)
      ? Math.min(2, Math.max(0, (edgeSharpness - 12) / 6))
      : 0;
    var darkBrightPen = Math.max(0, darkR - 0.15) * 18;
    var muddyBrightPen = Math.max(0, dullR - 0.25) * 12 + Math.max(0, mouldR - 0.05) * 30;
    var brightness = clampInt(brightBase + clarityLightBonus - lumaDist * 11 - darkBrightPen - muddyBrightPen, 0, 20);

    // 4. Texture / dryness & blur (0-20) — max 19 unless ultra crisp texture + natural shine
    var sharpPts = edgeSharpness >= 28
      ? 11
      : (edgeSharpness >= 8 ? 5 + (edgeSharpness - 8) * 0.27 : edgeSharpness * 0.625);
    var shinePts = (shineR >= 0.08 && shineR <= 0.18 && dullR < 0.09)
      ? 8
      : (shineR >= 0.03 && shineR <= 0.22
          ? 7
          : (shineR < 0.03 ? 5 + (shineR / 0.03) * 2 : Math.max(3, 7 - (shineR - 0.22) * 15)));
    var drySpoilPen = Math.max(0, dullR - 0.22) * 12 + Math.max(0, mouldR - 0.05) * 42;
    var textureDryness = clampInt(sharpPts + shinePts - drySpoilPen, 0, 20);

    // Calibration guard: if Colour freshness < 18/30, final score cannot exceed 84
    // (adjust secondary buckets so reason points still add up exactly to final score)
    if (colourFreshness < 18 && (colourFreshness + mouldSpots + brightness + textureDryness) > 84) {
      var excess = (colourFreshness + mouldSpots + brightness + textureDryness) - 84;
      var cutTex = Math.min(excess, Math.max(0, textureDryness - 8));
      textureDryness -= cutTex;
      excess -= cutTex;
      var cutBri = Math.min(excess, Math.max(0, brightness - 8));
      brightness -= cutBri;
      excess -= cutBri;
      if (excess > 0) {
        var cutMld = Math.min(excess, mouldSpots);
        mouldSpots -= cutMld;
      }
    }

    // Total MUST equal sum of measured reason buckets (0-100)
    var score = colourFreshness + mouldSpots + brightness + textureDryness;

    // Band classification
    var rank = 'Spoiled';
    var status = 'RED';
    var label = 'NOT SUITABLE FOR HUMANS';
    if (score >= 85 && colourFreshness >= 18) {
      rank = 'Excellent';
      status = 'GREEN';
      label = 'FRESH BRIGHT FOOD';
    } else if (score >= 70) {
      rank = 'Good';
      status = 'GREEN';
      label = 'NORMAL FOOD';
    } else if (score >= 50) {
      rank = 'Fair / Dull';
      status = 'YELLOW';
      label = 'OLD / DULL FOOD';
    }

    // Suitable for Orphan ONLY if score >= 70 AND mould spots are low (mouldSpots >= 18/30)
    var mouldLow = mouldSpots >= 18;
    var suitable = score >= 70 && mouldLow;
    if (!suitable && status === 'GREEN') {
      status = 'RED';
      rank = 'Mould Detected';
      label = 'MOULD SPOTS DETECTED — DIVERT';
    }

    var decision = suitable
      ? 'Suitable for Orphan Donation — Score ' + score + '/100 (' + rank + '). Pending human verification.'
      : 'Not Suitable for Orphanage (Score ' + score + '/100, Mould ' + mouldSpots + '/30) — Divert to Animal Shelter or Compost.';

    var reasonSummary =
      'Colour freshness: ' + colourFreshness + '/30, ' +
      'Mould spots: ' + mouldSpots + '/30, ' +
      'Brightness: ' + brightness + '/20, ' +
      'Texture/dryness: ' + textureDryness + '/20';

    var result = {
      score: score,
      rank: rank,
      status: status,
      label: label,
      suitable: suitable,
      decision: decision,
      reasonSummary: reasonSummary,
      reasons: {
        colourFreshness: colourFreshness,
        mouldSpots: mouldSpots,
        brightness: brightness,
        textureDryness: textureDryness
      },
      metrics: {
        avgLuma: Number(avgY.toFixed(1)),
        avgSatPct: Number((avgSat * 100).toFixed(1)),
        mouldPct: Number((mouldR * 100).toFixed(1)),
        brownPct: Number((brownR * 100).toFixed(1)),
        darkPct: Number((darkR * 100).toFixed(1)),
        dullPct: Number((dullR * 100).toFixed(1)),
        shinePct: Number((shineR * 100).toFixed(1)),
        blurSharpness: Number(edgeSharpness.toFixed(1))
      }
    };

    console.log(
      '[FoodWise Pixel Analyzer] Score:', result.score + '/100',
      '| Rank:', result.rank,
      '| Suitable for Orphan:', result.suitable ? 'Yes' : 'No',
      '|', result.reasonSummary,
      '| Raw Metrics:', result.metrics
    );

    return result;
  }

  function loadImageElement(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      if (!String(src).startsWith('data:') && !String(src).startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Could not decode food image for pixel analysis.')); };
      img.src = src;
    });
  }

  function extractCanvasData(drawable) {
    var canvas = document.createElement('canvas');
    canvas.width = GRID;
    canvas.height = GRID;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(drawable, 0, 0, GRID, GRID);
    return ctx.getImageData(0, 0, GRID, GRID);
  }

  async function analyzeImageSource(source) {
    if (!source) throw new Error('No photo selected for pixel analysis.');
    if (typeof source === 'string') {
      var imgEl = await loadImageElement(source);
      return analyzeImageData(extractCanvasData(imgEl));
    }
    if (source instanceof HTMLCanvasElement) {
      return analyzeImageData(extractCanvasData(source));
    }
    if (source instanceof HTMLImageElement) {
      if (!source.complete || !source.naturalWidth) {
        var loaded = await loadImageElement(source.src);
        return analyzeImageData(extractCanvasData(loaded));
      }
      return analyzeImageData(extractCanvasData(source));
    }
    throw new Error('Unsupported image source.');
  }

  global.FoodWiseAnalyzer = {
    analyzeImageData: analyzeImageData,
    analyzeImageSource: analyzeImageSource
  };
})(window);
