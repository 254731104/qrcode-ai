/*
 * grabcut.js - 简化 GrabCut 演示算法（Lab 空间 K-Means + 软分割 + 边缘约束）
 * 注意：不是完整 GrabCut，仅用于本地演示；复杂背景效果有限。
 * 纯函数式，可在 Node 下直接单测。
 */
(function (root) {
  'use strict';

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /* sRGB -> CIE Lab (D65) */
  function rgbToLab(r, g, b) {
    var rl = r / 255, gl = g / 255, bl = b / 255;
    function lin(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var R = lin(rl), G = lin(gl), B = lin(bl);
    var x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    var y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    var z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : (7.787 * t + 16 / 116); }
    var fx = f(x), fy = f(y), fz = f(z);
    return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
  }

  /* 降采样（盒式平均），最长边 ≤ maxSide */
  function downsample(img, maxSide) {
    var w = img.width, h = img.height, d = img.data;
    var scale = Math.min(1, maxSide / Math.max(w, h));
    var sw = Math.max(1, Math.round(w * scale)), sh = Math.max(1, Math.round(h * scale));
    var out = new Uint8ClampedArray(sw * sh * 4);
    var bx = w / sw, by = h / sh;
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var x0 = Math.floor(x * bx), x1 = Math.max(x0 + 1, Math.floor((x + 1) * bx));
        var y0 = Math.floor(y * by), y1 = Math.max(y0 + 1, Math.floor((y + 1) * by));
        var sr = 0, sg = 0, sb = 0, n = 0;
        for (var yy = y0; yy < y1; yy++) {
          for (var xx = x0; xx < x1; xx++) {
            var i = (yy * w + xx) * 4;
            sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; n++;
          }
        }
        var o = (y * sw + x) * 4;
        out[o] = sr / n; out[o + 1] = sg / n; out[o + 2] = sb / n; out[o + 3] = 255;
      }
    }
    return { data: out, width: sw, height: sh };
  }

  /* 简化 K-Means（K=4，迭代 10 次） */
  function kmeans(features, k, iterations) {
    var n = features.length / 3;
    var centers = [];
    // 最远点初始化：先取中位像素，再依次选取离已有中心最远的样本，避免全部中心落在同一背景色上
    var step = Math.max(1, Math.floor(n / 1500));
    var sample = [];
    for (var s = 0; s < n; s += step) sample.push(s);
    var mid = Math.min(n - 1, Math.floor(n / 2));
    centers.push([features[mid * 3], features[mid * 3 + 1], features[mid * 3 + 2]]);
    while (centers.length < k) {
      var bestIdx = sample[0], bestD = -1;
      for (var si = 0; si < sample.length; si++) {
        var idx = sample[si], minD = Infinity;
        for (var ci = 0; ci < centers.length; ci++) {
          var d0 = features[idx * 3] - centers[ci][0];
          var d1 = features[idx * 3 + 1] - centers[ci][1];
          var d2 = features[idx * 3 + 2] - centers[ci][2];
          var dd = d0 * d0 + d1 * d1 + d2 * d2;
          if (dd < minD) minD = dd;
        }
        if (minD > bestD) { bestD = minD; bestIdx = idx; }
      }
      centers.push([features[bestIdx * 3], features[bestIdx * 3 + 1], features[bestIdx * 3 + 2]]);
    }
    var assign = new Uint8Array(n);
    for (var it = 0; it < iterations; it++) {
      var sums = new Float64Array(k * 3), counts = new Uint32Array(k);
      for (var i = 0; i < n; i++) {
        var best = 0, bd = Infinity;
        for (var c2 = 0; c2 < k; c2++) {
          var dl = features[i * 3] - centers[c2][0];
          var da = features[i * 3 + 1] - centers[c2][1];
          var db = features[i * 3 + 2] - centers[c2][2];
          var dist = dl * dl + da * da + db * db;
          if (dist < bd) { bd = dist; best = c2; }
        }
        assign[i] = best; counts[best]++;
        sums[best * 3] += features[i * 3];
        sums[best * 3 + 1] += features[i * 3 + 1];
        sums[best * 3 + 2] += features[i * 3 + 2];
      }
      for (var c3 = 0; c3 < k; c3++) {
        if (!counts[c3]) continue;
        centers[c3] = [sums[c3 * 3] / counts[c3], sums[c3 * 3 + 1] / counts[c3], sums[c3 * 3 + 2] / counts[c3]];
      }
    }
    return { centers: centers, assign: assign };
  }

  /* 3×3 Sobel 梯度幅值（基于 Lab L 通道） */
  function sobel(lChannel, w, h) {
    var mag = new Float32Array(w * h);
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var i = y * w + x;
        var gx = -lChannel[i - w - 1] + lChannel[i - w + 1] - 2 * lChannel[i - 1] + 2 * lChannel[i + 1] - lChannel[i + w - 1] + lChannel[i + w + 1];
        var gy = -lChannel[i - w - 1] - 2 * lChannel[i - w] - lChannel[i - w + 1] + lChannel[i + w - 1] + 2 * lChannel[i + w] + lChannel[i + w + 1];
        mag[i] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    return mag;
  }

  /* 形态学闭运算（先膨胀后腐蚀） */
  function closeMask(mask, w, h) {
    var tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var hit = 0, i = y * w + x;
        for (var dy = -1; dy <= 1 && !hit; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx]) { hit = 1; break; }
          }
        }
        tmp[i] = hit;
      }
    }
    for (var y2 = 0; y2 < h; y2++) {
      for (var x2 = 0; x2 < w; x2++) {
        var all = 1, j = y2 * w + x2;
        for (var dy2 = -1; dy2 <= 1 && all; dy2++) {
          for (var dx2 = -1; dx2 <= 1; dx2++) {
            var mx = x2 + dx2, my = y2 + dy2;
            if (mx < 0 || mx >= w || my < 0 || my >= h || !tmp[my * w + mx]) { all = 0; break; }
          }
        }
        out[j] = all;
      }
    }
    return out;
  }

  /* 双线性插值放大 alpha 蒙版 */
  function upscaleAlpha(alpha, sw, sh, dw, dh) {
    var out = new Float32Array(dw * dh);
    for (var y = 0; y < dh; y++) {
      var sy = (y + 0.5) * sh / dh - 0.5;
      var y0 = Math.floor(sy), y1 = Math.min(sh - 1, y0 + 1), fy = sy - y0;
      if (y0 < 0) { y0 = 0; y1 = 0; fy = 0; }
      for (var x = 0; x < dw; x++) {
        var sx = (x + 0.5) * sw / dw - 0.5;
        var x0 = Math.floor(sx), x1 = Math.min(sw - 1, x0 + 1), fx = sx - x0;
        if (x0 < 0) { x0 = 0; x1 = 0; fx = 0; }
        var a = alpha[y0 * sw + x0] * (1 - fx) + alpha[y0 * sw + x1] * fx;
        var b = alpha[y1 * sw + x0] * (1 - fx) + alpha[y1 * sw + x1] * fx;
        out[y * dw + x] = a * (1 - fy) + b * fy;
      }
    }
    return out;
  }

  /*
   * 主入口：简化 GrabCut
   * opts.sensitivity: 0-100，默认 50；值越大去除越多
   */
  function removeBackground(img, opts) {
    opts = opts || {};
    var sensitivity = clamp(typeof opts.sensitivity === 'number' ? opts.sensitivity : 50, 0, 100);
    var small = downsample(img, 300);
    var sw = small.width, sh = small.height, sd = small.data;
    var n = sw * sh;
    var features = new Float64Array(n * 3), lChannel = new Float32Array(n), border = new Uint8Array(n);
    var bw = Math.max(2, Math.floor(sw * 0.08)), bh = Math.max(2, Math.floor(sh * 0.08));
    var br = 0, ba = 0, bb = 0, bn = 0;
    for (var i = 0; i < n; i++) {
      var px = i % sw, py = (i / sw) | 0, o = i * 4;
      var lab = rgbToLab(sd[o], sd[o + 1], sd[o + 2]);
      features[i * 3] = lab.l; features[i * 3 + 1] = lab.a; features[i * 3 + 2] = lab.b;
      lChannel[i] = lab.l;
      if (px < bw || px >= sw - bw || py < bh || py >= sh - bh) {
        border[i] = 1; br += lab.l; ba += lab.a; bb += lab.b; bn++;
      }
    }
    var borderLab = bn ? [br / bn, ba / bn, bb / bn] : [features[0], features[1], features[2]];
    var km = kmeans(features, 4, 10);
    var centers = km.centers, assign = km.assign;
    // 与边缘平均色最接近的簇 → 背景簇
    var bgCluster = 0, bd = Infinity;
    for (var c = 0; c < centers.length; c++) {
      var dl = centers[c][0] - borderLab[0], da = centers[c][1] - borderLab[1], db2 = centers[c][2] - borderLab[2];
      var dd = dl * dl + da * da + db2 * db2;
      if (dd < bd) { bd = dd; bgCluster = c; }
    }
    // 过滤与背景中心几乎重合的重复簇，否则会把背景误判为「既像背景又像前景」
    var bgCenter = centers[bgCluster];
    var fgCenters = [];
    for (var c2 = 0; c2 < centers.length; c2++) {
      if (c2 === bgCluster) continue;
      var cc = centers[c2];
      var sep = Math.sqrt(Math.pow(cc[0] - bgCenter[0], 2) + Math.pow(cc[1] - bgCenter[1], 2) + Math.pow(cc[2] - bgCenter[2], 2));
      if (sep > 8) fgCenters.push(cc);
    }
    if (!fgCenters.length) {
      // 整幅图几乎单色：没有可分前景，全部视为背景
      var flat = new Uint8ClampedArray(img.data.length);
      flat.set(img.data);
      for (var fi = 0; fi < img.width * img.height; fi++) flat[fi * 4 + 3] = 0;
      return { data: flat, width: img.width, height: img.height, note: 'Simplified GrabCut — not the full algorithm, demo quality may vary' };
    }

    var grad = sobel(lChannel, sw, sh);
    var threshold = (sensitivity - 50) * 0.3; // -15 .. 15
    var soft = 8;
    var smallAlpha = new Float32Array(n), mask = new Uint8Array(n);
    for (var j = 0; j < n; j++) {
      var L = features[j * 3], A = features[j * 3 + 1], B = features[j * 3 + 2];
      var bgC = centers[bgCluster];
      var dstBg = Math.sqrt(Math.pow(L - bgC[0], 2) + Math.pow(A - bgC[1], 2) + Math.pow(B - bgC[2], 2));
      var dstFg = Infinity;
      for (var f = 0; f < fgCenters.length; f++) {
        var fc = fgCenters[f];
        var tmp = Math.sqrt(Math.pow(L - fc[0], 2) + Math.pow(A - fc[1], 2) + Math.pow(B - fc[2], 2));
        if (tmp < dstFg) dstFg = tmp;
      }
      var score = dstBg - dstFg; // 正值更像前景
      var localThreshold = threshold - (grad[j] > 55 ? 4 : 0); // 边缘保护
      var a;
      if (score >= localThreshold + soft) a = 255;
      else if (score <= localThreshold - soft) a = 0;
      else a = 255 / (1 + Math.exp(-(score - localThreshold) / (soft / 2)));
      smallAlpha[j] = a;
      mask[j] = a >= 128 ? 1 : 0;
    }
    var closed = closeMask(mask, sw, sh);
    for (var k = 0; k < n; k++) if (closed[k] && smallAlpha[k] < 128) smallAlpha[k] = 128;

    // 1px alpha 羽化（降采样图上）
    var feathered = new Float32Array(n);
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var idx = y * sw + x;
        if (smallAlpha[idx] === 0 || smallAlpha[idx] === 255) { feathered[idx] = smallAlpha[idx]; continue; }
        var sum = 0, cnt = 0;
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= sw || ny < 0 || ny >= sh) continue;
            sum += smallAlpha[ny * sw + nx]; cnt++;
          }
        }
        feathered[idx] = smallAlpha[idx] * 0.5 + (sum / cnt) * 0.5;
      }
    }

    var bigAlpha = upscaleAlpha(feathered, sw, sh, img.width, img.height);
    var out = new Uint8ClampedArray(img.data.length);
    out.set(img.data);
    for (var p = 0; p < img.width * img.height; p++) out[p * 4 + 3] = clamp(bigAlpha[p], 0, 255);
    return {
      data: out, width: img.width, height: img.height,
      note: 'Simplified GrabCut — not the full algorithm, demo quality may vary'
    };
  }

  var API = {
    rgbToLab: rgbToLab, downsample: downsample, kmeans: kmeans,
    sobel: sobel, closeMask: closeMask, upscaleAlpha: upscaleAlpha,
    removeBackground: removeBackground
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.GrabCut = API;
})(typeof window !== 'undefined' ? window : globalThis);
