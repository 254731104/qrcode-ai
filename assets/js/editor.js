/* editor.js - 图片微调页：亮度 / 对比度 / 锐化（真实像素处理） */
(function () {
  'use strict';
  var Store = window.RemoveBgStore, Ex = window.RemoveBgExport;
  if (!Store || !Ex) return;
  var toast = function (m) { window.RemoveBgToast(m); };
  function $(id) { return document.getElementById(id); }

  var state = { original: null, name: '', brightness: 1, contrast: 1, sharpen: 0 };

  function load(file) {
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type || '')) { toast('Use a PNG, JPG or WebP image'); return; }
    if (file.size > 10 * 1024 * 1024) { toast('Image is larger than 10MB'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        var w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
        var c = Ex.makeCanvas(w, h), ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        state.original = { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h };
        state.name = file.name || 'image.png';
        render();
        toast('Image loaded — adjust the sliders');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function render() {
    var c = $('editor-canvas'), empty = $('editor-empty');
    if (!state.original) { if (c) c.hidden = true; if (empty) empty.hidden = false; return; }
    if (empty) empty.hidden = true;
    if (!c) return;
    c.hidden = false;
    c.width = state.original.width; c.height = state.original.height;
    var ctx = c.getContext('2d');
    var idata = ctx.createImageData(c.width, c.height);
    idata.data.set(state.original.data);
    ctx.putImageData(idata, 0, 0);
    c.style.filter = 'brightness(' + state.brightness + ') contrast(' + state.contrast + ')';
    var meta = $('editor-meta');
    if (meta) meta.textContent = state.name + ' · ' + c.width + ' × ' + c.height + ' px';
    var eb = $('btn-editor-export'); if (eb) eb.disabled = false;
  }

  /* 实际导出：亮度 → 对比度 → 3×3 锐化卷积 [0,-s,0; -s,1+4s,-s; 0,-s,0] */
  function process() {
    var src = state.original;
    var out = new Uint8ClampedArray(src.data.length);
    var b = state.brightness, ct = state.contrast;
    for (var i = 0; i < src.data.length; i += 4) {
      out[i] = (src.data[i] * b - 128) * ct + 128;
      out[i + 1] = (src.data[i + 1] * b - 128) * ct + 128;
      out[i + 2] = (src.data[i + 2] * b - 128) * ct + 128;
      out[i + 3] = src.data[i + 3];
    }
    var s = state.sharpen;
    if (s > 0) {
      var w = src.width, h = src.height, conv = new Uint8ClampedArray(out.length);
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          var o = (y * w + x) * 4;
          for (var ch = 0; ch < 3; ch++) {
            function px(xx, yy) {
              xx = xx < 0 ? 0 : (xx >= w ? w - 1 : xx);
              yy = yy < 0 ? 0 : (yy >= h ? h - 1 : yy);
              return out[(yy * w + xx) * 4 + ch];
            }
            var v = (1 + 4 * s) * px(x, y) - s * (px(x - 1, y) + px(x + 1, y) + px(x, y - 1) + px(x, y + 1));
            conv[o + ch] = v;
          }
          conv[o + 3] = out[o + 3];
        }
      }
      out = conv;
    }
    return { data: out, width: src.width, height: src.height };
  }

  function exportPng() {
    if (!state.original) { toast('Upload an image first'); return; }
    var result = process();
    var canvas = Ex.imageDataToCanvas(result);
    var name = 'edited-' + (state.name || 'image').replace(/\.[^.]+$/, '') + '-' + Date.now() + '.png';
    Ex.download(canvas, name);
    toast('Edited PNG exported: ' + name);
  }

  function bindSlider(id, valueId, key, decimals) {
    var s = $(id); if (!s) return;
    s.value = state[key];
    var v = $(valueId);
    function sync() {
      state[key] = parseFloat(s.value);
      if (v) v.textContent = state[key].toFixed(decimals);
      render();
    }
    s.addEventListener('input', sync);
    sync();
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindSlider('brightness', 'brightness-value', 'brightness', 2);
    bindSlider('contrast', 'contrast-value', 'contrast', 2);
    bindSlider('sharpen', 'sharpen-value', 'sharpen', 1);
    var fi = $('editor-input'), dz = $('editor-drop');
    if (fi) fi.addEventListener('change', function () { load(fi.files && fi.files[0]); fi.value = ''; });
    if (dz) dz.addEventListener('click', function () { if (fi) fi.click(); });
    var ex = $('btn-editor-export'); if (ex) ex.addEventListener('click', exportPng);
    var reset = $('btn-editor-reset');
    if (reset) reset.addEventListener('click', function () {
      state.brightness = 1; state.contrast = 1; state.sharpen = 0;
      [['brightness', 'brightness-value', 2], ['contrast', 'contrast-value', 2], ['sharpen', 'sharpen-value', 1]].forEach(function (row) {
        var s = $(row[0]); if (s) s.value = state[row[0]];
        var v = $(row[1]); if (v) v.textContent = state[row[0]].toFixed(row[2]);
      });
      render(); toast('Adjustments reset');
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); if (fi) fi.click(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); exportPng(); }
    });
  });
})();
