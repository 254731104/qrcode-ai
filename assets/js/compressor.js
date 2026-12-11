/* Real local lossy compression engine: median-cut color quantization + Canvas re-encode.
   Works in the browser and can be required from Node for unit verification. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TinyCompressor = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var MAX_WORK_EDGE = 1200;

  function packRGB(r, g, b) { return ((r & 255) << 16) | ((g & 255) << 8) | (b & 255); }

  function formatBytes(bytes) {
    bytes = isFinite(bytes) && bytes > 0 ? bytes : 0;
    if (bytes < 1024) return Math.round(bytes) + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /* Count distinct RGB values (transparent pixels ignored). */
  function histogram(pixels, step) {
    step = step || 1;
    var map = new Map();
    for (var i = 0; i + 3 < pixels.length; i += 4 * step) {
      if (pixels[i + 3] === 0) continue;
      var key = packRGB(pixels[i], pixels[i + 1], pixels[i + 2]);
      var hit = map.get(key);
      if (hit) { hit.n++; }
      else { map.set(key, { r: pixels[i], g: pixels[i + 1], b: pixels[i + 2], n: 1 }); }
    }
    return map;
  }

  function createBox(colors) {
    var minR = 255, minG = 255, minB = 255, maxR = 0, maxG = 0, maxB = 0, total = 0;
    for (var i = 0; i < colors.length; i++) {
      var c = colors[i];
      if (c.r < minR) minR = c.r; if (c.r > maxR) maxR = c.r;
      if (c.g < minG) minG = c.g; if (c.g > maxG) maxG = c.g;
      if (c.b < minB) minB = c.b; if (c.b > maxB) maxB = c.b;
      total += c.n;
    }
    var ranges = { r: maxR - minR, g: maxG - minG, b: maxB - minB };
    var channel = 'r';
    if (ranges.g > ranges[channel]) channel = 'g';
    if (ranges.b > ranges[channel]) channel = 'b';
    return { colors: colors, channel: channel, maxRange: ranges[channel], total: total };
  }

  /* Recursively split the color space into at most maxColors buckets. */
  function medianCut(colorList, maxColors) {
    if (!colorList || !colorList.length) return [];
    maxColors = Math.max(2, Math.min(256, maxColors | 0));
    var boxes = [createBox(colorList)];
    while (boxes.length < maxColors) {
      var target = -1, best = -1;
      for (var i = 0; i < boxes.length; i++) {
        var b = boxes[i];
        if (b.colors.length < 2) continue;
        var score = b.maxRange * Math.log(b.total + 1);
        if (score > best) { best = score; target = i; }
      }
      if (target < 0) break;
      var box = boxes[target];
      var ch = box.channel;
      var sorted = box.colors.slice().sort(function (a, b) { return a[ch] - b[ch]; });
      var split = Math.ceil(sorted.length / 2);
      if (sorted[split - 1][ch] === sorted[split][ch]) {
        var found = -1;
        for (var j = 1; j < sorted.length; j++) {
          if (sorted[j][ch] !== sorted[j - 1][ch]) { found = j; break; }
        }
        if (found < 0) break;
        split = found;
      }
      boxes.splice(target, 1, createBox(sorted.slice(0, split)), createBox(sorted.slice(split)));
    }
    return boxes.map(function (bx) {
      var r = 0, g = 0, b = 0, n = 0;
      for (var k = 0; k < bx.colors.length; k++) {
        var c = bx.colors[k];
        r += c.r * c.n; g += c.g * c.n; b += c.b * c.n; n += c.n;
      }
      return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    });
  }

  function nearestIndex(r, g, b, palette) {
    var best = 0, bestD = Infinity;
    for (var i = 0; i < palette.length; i++) {
      var p = palette[i];
      var dr = r - p[0], dg = g - p[1], db = b - p[2];
      var d = dr * dr + dg * dg + db * db;
      if (d < bestD) { bestD = d; best = i; if (d === 0) break; }
    }
    return best;
  }

  /* Pure function: returns quantized RGBA pixels plus measurable before/after statistics. */
  function quantizePixels(pixels, colorCount, sampleStep) {
    if (!pixels || pixels.length < 4) return { data: pixels, palette: [], paletteSize: 0, uniqueBefore: 0, uniqueAfter: 0 };
    var hist = histogram(pixels, sampleStep || 1);
    var palette = medianCut(Array.from(hist.values()), colorCount || 128);
    var cache = new Map();
    var out = new Uint8ClampedArray(pixels.length);
    for (var i = 0; i < pixels.length; i += 4) {
      out[i] = pixels[i]; out[i + 1] = pixels[i + 1]; out[i + 2] = pixels[i + 2]; out[i + 3] = pixels[i + 3];
      if (pixels[i + 3] === 0) continue;
      var key = packRGB(pixels[i], pixels[i + 1], pixels[i + 2]);
      var idx = cache.get(key);
      if (idx === undefined) { idx = nearestIndex(pixels[i], pixels[i + 1], pixels[i + 2], palette); cache.set(key, idx); }
      var c = palette[idx];
      out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2];
    }
    var after = new Set();
    for (var j = 0; j < out.length; j += 4) if (out[j + 3] !== 0) after.add(packRGB(out[j], out[j + 1], out[j + 2]));
    return { data: out, palette: palette, paletteSize: palette.length, uniqueBefore: hist.size, uniqueAfter: after.size, cacheSize: cache.size };
  }

  /* Theoretical lossless RGB storage need (Shannon entropy). Used by Node verification. */
  function entropyBytes(pixels) {
    var hist = histogram(pixels, 1);
    var total = 0;
    hist.forEach(function (c) { total += c.n; });
    if (!total) return 0;
    var bits = 0;
    hist.forEach(function (c) { var p = c.n / total; bits -= p * Math.log(p) / Math.LN2; });
    return Math.ceil(bits * total / 8);
  }

  function decodeViaImage(blob, resolve, reject) {
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Unable to decode image')); };
    img.src = url;
  }
  function decodeBlob(blob) {
    return new Promise(function (resolve, reject) {
      if (window.createImageBitmap) {
        window.createImageBitmap(blob).then(resolve).catch(function () { decodeViaImage(blob, resolve, reject); });
      } else { decodeViaImage(blob, resolve, reject); }
    });
  }
  function sourceWidth(src) { return src.width || src.naturalWidth || 1; }
  function sourceHeight(src) { return src.height || src.naturalHeight || 1; }
  function encodeCanvas(canvas, mime, quality) {
    return new Promise(function (resolve) {
      try {
        canvas.toBlob(function (b) { resolve(b || null); }, mime, quality);
      } catch (e) { resolve(null); }
    });
  }

  /* Browser path: decode -> downscale -> quantize -> re-encode -> honest fallback. */
  async function compressBlob(blob, options) {
    options = options || {};
    var originalSize = blob.size || 0;
    var colors = options.colors || 128;
    var mime = blob.type === 'image/jpeg' ? 'image/jpeg' : blob.type === 'image/webp' ? 'image/webp' : 'image/png';
    var src = await decodeBlob(blob);
    var sw = sourceWidth(src), sh = sourceHeight(src);
    var scale = Math.min(1, MAX_WORK_EDGE / Math.max(sw, sh));
    var w = Math.max(1, Math.round(sw * scale)), h = Math.max(1, Math.round(sh * scale));
    var canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas is unavailable');
    if (mime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(src, 0, 0, w, h);
    if (typeof src.close === 'function') src.close();
    var imageData = ctx.getImageData(0, 0, w, h);
    var original = new Uint8ClampedArray(imageData.data);
    var q = quantizePixels(original, colors, options.sampleStep || 1);
    imageData.data.set(q.data);
    ctx.putImageData(imageData, 0, 0);
    var quality = mime === 'image/png' ? undefined : 0.78;
    var out = await encodeCanvas(canvas, mime, quality);
    if ((!out || out.size >= originalSize) && colors > 32) {
      imageData.data.set(original);
      var q2 = quantizePixels(original, Math.max(32, Math.floor(colors / 2)), 1);
      imageData.data.set(q2.data);
      ctx.putImageData(imageData, 0, 0);
      out = await encodeCanvas(canvas, mime, mime === 'image/png' ? undefined : 0.66);
      q = q2;
    }
    canvas.width = 0; canvas.height = 0;
    var noGain = !out || out.size >= originalSize;
    var finalBlob = noGain ? blob : out;
    var finalSize = noGain ? originalSize : out.size;
    return {
      blob: finalBlob,
      originalSize: originalSize,
      compressedSize: finalSize,
      saving: noGain ? 0 : Math.max(0, Math.round((1 - finalSize / originalSize) * 100)),
      paletteSize: q.paletteSize,
      uniqueBefore: q.uniqueBefore,
      uniqueAfter: q.uniqueAfter,
      width: w, height: h, scaled: scale < 1,
      noGain: noGain,
      mime: mime
    };
  }

  return {
    MAX_WORK_EDGE: MAX_WORK_EDGE,
    packRGB: packRGB,
    formatBytes: formatBytes,
    histogram: histogram,
    medianCut: medianCut,
    nearestIndex: nearestIndex,
    quantizePixels: quantizePixels,
    entropyBytes: entropyBytes,
    compressBlob: compressBlob
  };
});
