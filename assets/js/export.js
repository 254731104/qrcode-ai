/* export.js - Canvas 合成（背景替换）与透明 PNG 导出 */
(function (root) {
  'use strict';

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function imageDataToCanvas(img) {
    var c = makeCanvas(img.width, img.height);
    var ctx = c.getContext('2d');
    var idata;
    try { idata = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height); }
    catch (e) {
      idata = ctx.createImageData(img.width, img.height);
      idata.data.set(img.data);
    }
    ctx.putImageData(idata, 0, 0);
    return c;
  }

  /* 在目标 canvas 上绘制背景（透明 / 纯色 / 预设场景）。预览与导出共用此函数。 */
  function drawBackground(ctx, w, h, bg) {
    bg = bg || { type: 'transparent', value: '' };
    ctx.clearRect(0, 0, w, h);
    if (bg.type === 'color' && bg.value) {
      ctx.fillStyle = bg.value;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    if (bg.type === 'scene') {
      if (bg.value === 'sky') {
        var g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#4facfe'); g.addColorStop(0.58, '#a1c4fd'); g.addColorStop(1, '#f6d365');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        var sun = ctx.createRadialGradient(w * 0.78, h * 0.22, 0, w * 0.78, h * 0.22, Math.max(w, h) * 0.16);
        sun.addColorStop(0, 'rgba(255,247,210,.95)'); sun.addColorStop(1, 'rgba(255,247,210,0)');
        ctx.fillStyle = sun; ctx.fillRect(0, 0, w, h);
      } else if (bg.value === 'desk') {
        var gd = ctx.createLinearGradient(0, 0, 0, h);
        gd.addColorStop(0, '#ead6b8'); gd.addColorStop(1, '#c49a6c');
        ctx.fillStyle = gd; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(120,82,45,.18)'; ctx.lineWidth = Math.max(1, w / 600);
        var step = Math.max(18, w / 22);
        for (var y = step; y < h; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        for (var x = step; x < w; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      } else { // studio
        var gs = ctx.createRadialGradient(w * 0.5, h * 0.34, Math.min(w, h) * 0.04, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
        gs.addColorStop(0, '#ffffff'); gs.addColorStop(0.55, '#dfe4ec'); gs.addColorStop(1, '#aab4c4');
        ctx.fillStyle = gs; ctx.fillRect(0, 0, w, h);
      }
    }
  }

  /* 合成结果：底层背景 + 上层带 alpha 的前景。返回 canvas。 */
  function composite(img, bg) {
    var c = makeCanvas(img.width, img.height);
    var ctx = c.getContext('2d');
    drawBackground(ctx, img.width, img.height, bg);
    var fg = imageDataToCanvas(img);
    ctx.drawImage(fg, 0, 0);
    return c;
  }

  function makeFilename(originalName) {
    var base = (originalName || 'image').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 40) || 'image';
    var stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return 'removed-bg-' + base + '-' + stamp + '.png';
  }

  function download(canvas, filename) {
    var link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = filename || makeFilename('image');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return link.href;
  }

  function thumbnail(canvas, maxW) {
    var mw = maxW || 160;
    var scale = Math.min(1, mw / canvas.width);
    var c = makeCanvas(Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale)));
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  }

  root.RemoveBgExport = {
    makeCanvas: makeCanvas,
    imageDataToCanvas: imageDataToCanvas,
    drawBackground: drawBackground,
    composite: composite,
    makeFilename: makeFilename,
    download: download,
    thumbnail: thumbnail
  };
})(typeof window !== 'undefined' ? window : globalThis);
