/*
 * chroma.js - 本地色度键抠图算法（真实像素处理，无网络请求）
 * 纯函数式：接受 {data:Uint8ClampedArray, width, height}，返回同结构对象；Node 下可直接单测。
 */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* RGB(0-255) -> HSL {h:0-360, s:0-100, l:0-100} */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min, h = 0, s = 0, l = (max + min) / 2 * 100;
    if (d > 0) {
      s = d / (1 - Math.abs(2 * l / 100 - 1)) * 100;
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h: h, s: s, l: l };
  }

  /* 四角背景色采样：每角取 5% 边长的方块求平均 */
  function cornerColor(img) {
    var w = img.width, h = img.height, d = img.data;
    var bw = Math.max(2, Math.floor(w * 0.05)), bh = Math.max(2, Math.floor(h * 0.05));
    var regions = [
      [0, 0, bw, bh], [w - bw, 0, bw, bh],
      [0, h - bh, bw, bh], [w - bw, h - bh, bw, bh]
    ];
    var sr = 0, sg = 0, sb = 0, n = 0;
    for (var k = 0; k < regions.length; k++) {
      var r0 = regions[k];
      for (var y = r0[1]; y < Math.min(h, r0[1] + r0[3]); y++) {
        for (var x = r0[0]; x < Math.min(w, r0[0] + r0[2]); x++) {
          var i = (y * w + x) * 4;
          sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; n++;
        }
      }
    }
    if (!n) return [255, 255, 255];
    return [sr / n, sg / n, sb / n];
  }

  /*
   * 背景主色检测：四边 5% 边缘带采样，转 HSL 后按 12 档色相 × 4 档饱和度分桶；
   * 四角像素权重 ×3（强化「四角背景色」约束），取频率最高桶的加权平均，再与四角均值 70/30 混合。
   */
  function detectBackground(img) {
    var w = img.width, h = img.height, d = img.data;
    var ew = Math.max(2, Math.floor(w * 0.05)), eh = Math.max(2, Math.floor(h * 0.05));
    var counts = new Float64Array(48), sums = new Float64Array(144);
    var total = w * h;
    var step = Math.max(1, Math.floor(Math.sqrt(total) / 40));
    var seen = 0;

    function addPixel(x, y, weight) {
      var i = (y * w + x) * 4;
      var r = d[i], g = d[i + 1], b = d[i + 2];
      var c = rgbToHsl(r, g, b);
      var hb = clamp(Math.floor(c.h / 30), 0, 11);
      var sb = clamp(Math.floor(c.s / 25), 0, 3);
      var bucket = hb * 4 + sb;
      counts[bucket] += weight;
      sums[bucket * 3] += r * weight;
      sums[bucket * 3 + 1] += g * weight;
      sums[bucket * 3 + 2] += b * weight;
      seen++;
    }
    // 四角方块（权重 3）
    for (var y = 0; y < eh; y += step) {
      for (var x = 0; x < ew; x += step) {
        addPixel(x, y, 3); addPixel(w - 1 - x, y, 3);
        addPixel(x, h - 1 - y, 3); addPixel(w - 1 - x, h - 1 - y, 3);
      }
    }
    // 其余四边带（权重 1）
    for (var yy = 0; yy < h; yy += step) {
      for (var xx = 0; xx < ew; xx += step) {
        if (yy >= eh && yy < h - eh) { addPixel(xx, yy, 1); addPixel(w - 1 - xx, yy, 1); }
      }
    }
    for (var y2 = 0; y2 < eh; y2 += step) {
      for (var x2 = 0; x2 < w; x2 += step) {
        if (x2 >= ew && x2 < w - ew) { addPixel(x2, y2, 1); addPixel(x2, h - 1 - y2, 1); }
      }
    }

    var corner = cornerColor(img);
    if (!seen) return { rgb: corner, hsl: rgbToHsl(corner[0], corner[1], corner[2]) };
    var best = 0;
    for (var bkt = 1; bkt < 48; bkt++) if (counts[bkt] > counts[best]) best = bkt;
    var cnt = counts[best] || 1;
    var rgb = [
      0.7 * sums[best * 3] / cnt + 0.3 * corner[0],
      0.7 * sums[best * 3 + 1] / cnt + 0.3 * corner[1],
      0.7 * sums[best * 3 + 2] / cnt + 0.3 * corner[2]
    ];
    rgb[0] = clamp(rgb[0], 0, 255); rgb[1] = clamp(rgb[1], 0, 255); rgb[2] = clamp(rgb[2], 0, 255);
    return { rgb: rgb, hsl: rgbToHsl(rgb[0], rgb[1], rgb[2]) };
  }

  /* 3×3 alpha 羽化：仅平滑半透明边界像素及紧邻背景的像素 */
  function featherAlpha(data, w, h) {
    var src = new Uint8ClampedArray(data.length);
    src.set(data);
    function a(x, y) {
      x = x < 0 ? 0 : (x >= w ? w - 1 : x);
      y = y < 0 ? 0 : (y >= h ? h - 1 : y);
      return src[(y * w + x) * 4 + 3];
    }
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var i = (y * w + x) * 4, self = src[i + 3];
        if (self === 0 || self === 255) {
          // 硬边缘也做轻度过渡（仅在邻域存在不同 alpha 时）
          var neighborSum = a(x - 1, y) + a(x + 1, y) + a(x, y - 1) + a(x, y + 1);
          if (self === 255 && neighborSum < 1020) {
            var avg4 = neighborSum / 4;
            data[i + 3] = Math.round(self * 0.7 + avg4 * 0.3);
          } else if (self === 0 && neighborSum > 0) {
            data[i + 3] = Math.round(neighborSum / 4 * 0.2);
          }
          continue;
        }
        var sum = 0;
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) sum += a(x + dx, y + dy);
        }
        data[i + 3] = Math.round(self * 0.45 + (sum / 9) * 0.55);
      }
    }
  }

  /* 4-连通域清理：移除面积 <0.5% 且明显小于最大前景块的孤立噪点（始终保留最大块） */
  function cleanupSpecks(data, w, h) {
    var n = w * h;
    var label = new Int32Array(n);
    label.fill(-1);
    var stack = new Int32Array(n);
    var sizes = [];
    var cid = 0;
    for (var start = 0; start < n; start++) {
      if (label[start] !== -1 || data[start * 4 + 3] < 128) continue;
      var sp = 0, size = 0;
      stack[sp++] = start; label[start] = cid;
      while (sp > 0) {
        var p = stack[--sp]; size++;
        var px = p % w, py = (p / w) | 0;
        if (px > 0 && label[p - 1] === -1 && data[(p - 1) * 4 + 3] >= 128) { label[p - 1] = cid; stack[sp++] = p - 1; }
        if (px < w - 1 && label[p + 1] === -1 && data[(p + 1) * 4 + 3] >= 128) { label[p + 1] = cid; stack[sp++] = p + 1; }
        if (py > 0 && label[p - w] === -1 && data[(p - w) * 4 + 3] >= 128) { label[p - w] = cid; stack[sp++] = p - w; }
        if (py < h - 1 && label[p + w] === -1 && data[(p + w) * 4 + 3] >= 128) { label[p + w] = cid; stack[sp++] = p + w; }
      }
      sizes.push(size); cid++;
    }
    if (!sizes.length) return;
    var largest = Math.max.apply(null, sizes);
    var minKeep = Math.max(24, n * 0.005);
    var small = new Uint8Array(sizes.length);
    for (var c = 0; c < sizes.length; c++) {
      small[c] = (sizes[c] < minKeep && sizes[c] < largest * 0.25 && sizes[c] !== largest) ? 1 : 0;
    }
    for (var i = 0; i < n; i++) {
      var l = label[i];
      if (l >= 0 && small[l]) data[i * 4 + 3] = 0;
    }
  }

  /*
   * 主入口：色度键抠图
   * opts.threshold: 0.1 - 0.8，默认 0.35；feather: 阈值渐变宽度，固定 0.1
   */
  function removeBackground(img, opts) {
    opts = opts || {};
    var threshold = typeof opts.threshold === 'number' ? clamp(opts.threshold, 0.1, 0.8) : 0.35;
    var featherBand = typeof opts.feather === 'number' ? clamp(opts.feather, 0.01, 0.3) : 0.1;
    var w = img.width, h = img.height;
    var src = img.data;
    var out = new Uint8ClampedArray(src.length);
    out.set(src);

    var bg = opts.background || detectBackground(img);
    var bh = bg.hsl.h, bs = bg.hsl.s, bl = bg.hsl.l;
    var inv60 = 1 / 60, inv100 = 1 / 100;
    for (var i = 0; i < src.length; i += 4) {
      var c = rgbToHsl(src[i], src[i + 1], src[i + 2]);
      var dh = Math.abs(c.h - bh); if (dh > 180) dh = 360 - dh;
      var ds = Math.abs(c.s - bs), dl = Math.abs(c.l - bl);
      var dist = Math.sqrt((dh * inv60) * (dh * inv60) + (ds * inv100) * (ds * inv100) + (dl * inv100) * (dl * inv100));
      var alpha;
      if (dist <= threshold) alpha = 0;
      else if (dist >= threshold + featherBand) alpha = 255;
      else alpha = Math.round(255 * (dist - threshold) / featherBand);
      out[i + 3] = alpha;
    }
    featherAlpha(out, w, h);
    cleanupSpecks(out, w, h);
    return { data: out, width: w, height: h, background: bg };
  }

  /* 手动修正笔刷：mode = 'keep' (alpha=255) 或 'remove' (alpha=0) */
  function applyBrush(img, cx, cy, radius, mode) {
    var r = clamp(radius || 16, 4, 96), w = img.width, h = img.height, d = img.data;
    var alpha = mode === 'keep' ? 255 : 0;
    var x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r));
    var y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
    var r2 = r * r;
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = x - cx, dy = y - cy;
        if (dx * dx + dy * dy <= r2) d[(y * w + x) * 4 + 3] = alpha;
      }
    }
    return img;
  }

  var API = {
    rgbToHsl: rgbToHsl,
    cornerColor: cornerColor,
    detectBackground: detectBackground,
    featherAlpha: featherAlpha,
    cleanupSpecks: cleanupSpecks,
    removeBackground: removeBackground,
    applyBrush: applyBrush
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Chroma = API;
})(typeof window !== 'undefined' ? window : globalThis);
