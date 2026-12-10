/* Color conversion + harmony generation engine (pure local) */
(function () {
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = l - c / 2;
    var r, g, b;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min, h = 0, s = 0, l = (max + min) / 2;
    if (d !== 0) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = 60 * (((g - b) / d) % 6);
      else if (max === g) h = 60 * ((b - r) / d + 2);
      else h = 60 * ((r - g) / d + 4);
    }
    return [Math.round((h + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
  }

  function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }

  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) { return clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }

  function format(hex, fmt) {
    var rgb = hexToRgb(hex);
    var hsl = rgbToHsl(rgb[0], rgb[1], rgb[2]);
    if (fmt === 'rgb') return 'rgb(' + rgb.join(', ') + ')';
    if (fmt === 'hsl') return 'hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)';
    return hex;
  }

  var HARMONIES = {
    analogous: [0, 30, -30, 60, -60],
    complementary: [0, 180, 15, 195, 165],
    triadic: [0, 120, 240, 30, 150],
    split: [0, 150, 210, 20, 190],
    tetradic: [0, 90, 180, 270, 45],
    monochromatic: [0, 0, 0, 0, 0]
  };

  function generatePalette(mode, baseHue) {
    var offsets = HARMONIES[mode] || HARMONIES.analogous;
    if (baseHue === undefined || baseHue === null) baseHue = Math.random() * 360;
    var baseS = 62 + Math.random() * 26;
    var baseL = 46 + Math.random() * 22;
    return offsets.map(function (off, i) {
      var h = baseHue + off;
      var s = clamp(baseS + (Math.random() * 12 - 6), 35, 95);
      var l = clamp(baseL + (mode === 'monochromatic' ? (i - 2) * 12 : (Math.random() * 14 - 7)), 22, 82);
      var rgb = hslToRgb(h, s, l);
      return rgbToHex(rgb[0], rgb[1], rgb[2]);
    });
  }

  /* WCAG 2.1 relative luminance + contrast ratio */
  function luminance(hex) {
    var rgb = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  function contrast(hexA, hexB) {
    var l1 = luminance(hexA), l2 = luminance(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  /* Median-cut color extraction from RGB pixel array */
  function extractColors(pixels, count) {
    var data = [];
    for (var i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue;
      data.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }
    if (!data.length) return ['#CCCCCC', '#888888', '#444444', '#222222', '#000000'];
    function box(items) {
      var mn = [255, 255, 255], mx = [0, 0, 0];
      items.forEach(function (p) { for (var c = 0; c < 3; c++) { if (p[c] < mn[c]) mn[c] = p[c]; if (p[c] > mx[c]) mx[c] = p[c]; } });
      var ranges = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
      var ch = ranges.indexOf(Math.max.apply(null, ranges));
      return { items: items, ch: ch, range: ranges[ch] };
    }
    var boxes = [box(data)];
    while (boxes.length < count) {
      boxes.sort(function (a, b) { return b.range - a.range; });
      var target = boxes.shift();
      if (!target || target.items.length < 2 || target.range === 0) { if (target) boxes.push(target); break; }
      var sorted = target.items.slice().sort(function (a, b) { return a[target.ch] - b[target.ch]; });
      var mid = Math.floor(sorted.length / 2);
      boxes.push(box(sorted.slice(0, mid)));
      boxes.push(box(sorted.slice(mid)));
    }
    return boxes.map(function (b) {
      var sum = [0, 0, 0];
      b.items.forEach(function (p) { for (var c = 0; c < 3; c++) sum[c] += p[c]; });
      return rgbToHex(sum[0] / b.items.length, sum[1] / b.items.length, sum[2] / b.items.length);
    }).slice(0, count);
  }

  window.ColorKit = {
    hslToRgb: hslToRgb, rgbToHsl: rgbToHsl, hexToRgb: hexToRgb, rgbToHex: rgbToHex,
    format: format, generatePalette: generatePalette, contrast: contrast, luminance: luminance,
    extractColors: extractColors
  };
})();
