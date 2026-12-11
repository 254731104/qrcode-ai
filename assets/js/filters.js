(function () {
  function clamp(v) { return v < 0 ? 0 : v > 255 ? 255 : v; }
  function grayscale(data, i, predicate, x, y) {
    if (predicate && !predicate(x, y)) return;
    var l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = data[i + 1] = data[i + 2] = clamp(l);
  }
  function sepia(data, i, predicate, x, y) {
    if (predicate && !predicate(x, y)) return;
    var r = data[i], g = data[i + 1], b = data[i + 2];
    data[i] = clamp(0.393 * r + 0.769 * g + 0.189 * b);
    data[i + 1] = clamp(0.349 * r + 0.686 * g + 0.168 * b);
    data[i + 2] = clamp(0.272 * r + 0.534 * g + 0.131 * b);
  }
  function invert(data, i, predicate, x, y) {
    if (predicate && !predicate(x, y)) return;
    data[i] = 255 - data[i];
    data[i + 1] = 255 - data[i + 1];
    data[i + 2] = 255 - data[i + 2];
  }
  function sharpen(imageData, predicate) {
    var w = imageData.width, h = imageData.height;
    var src = new Uint8ClampedArray(imageData.data);
    var d = imageData.data;
    var kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0];
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (predicate && !predicate(x, y)) continue;
        var rr = 0, gg = 0, bb = 0;
        for (var ky = -1; ky <= 1; ky++) {
          for (var kx = -1; kx <= 1; kx++) {
            var sx = Math.min(w - 1, Math.max(0, x + kx));
            var sy = Math.min(h - 1, Math.max(0, y + ky));
            var weight = kernel[(ky + 1) * 3 + (kx + 1)];
            var si = (sy * w + sx) * 4;
            rr += src[si] * weight;
            gg += src[si + 1] * weight;
            bb += src[si + 2] * weight;
          }
        }
        var di = (y * w + x) * 4;
        d[di] = clamp(rr);
        d[di + 1] = clamp(gg);
        d[di + 2] = clamp(bb);
      }
    }
  }
  function vignette(data, imageData, predicate) {
    var w = imageData.width, h = imageData.height;
    var cx = w / 2, cy = h / 2;
    var max = Math.sqrt(cx * cx + cy * cy) || 1;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (predicate && !predicate(x, y)) continue;
        var dist = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / max;
        var factor = 1 - 0.08 * Math.pow(dist, 2);
        var i = (y * w + x) * 4;
        data[i] *= factor;
        data[i + 1] *= factor;
        data[i + 2] *= factor;
      }
    }
  }
  function apply(imageData, name, predicate) {
    var data = imageData.data;
    if (name === 'grayscale') {
      for (var y = 0; y < imageData.height; y++) {
        for (var x = 0; x < imageData.width; x++) grayscale(data, (y * imageData.width + x) * 4, predicate, x, y);
      }
    } else if (name === 'vintage') {
      for (var y2 = 0; y2 < imageData.height; y2++) {
        for (var x2 = 0; x2 < imageData.width; x2++) sepia(data, (y2 * imageData.width + x2) * 4, predicate, x2, y2);
      }
      vignette(data, imageData, predicate);
    } else if (name === 'invert') {
      for (var y3 = 0; y3 < imageData.height; y3++) {
        for (var x3 = 0; x3 < imageData.width; x3++) invert(data, (y3 * imageData.width + x3) * 4, predicate, x3, y3);
      }
    } else if (name === 'sharpen') {
      sharpen(imageData, predicate);
    }
    return imageData;
  }
  window.PhotoFilters = {
    apply: apply,
    names: ['grayscale', 'vintage', 'sharpen', 'invert']
  };
})();
