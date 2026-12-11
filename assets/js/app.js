/* app.js - 首页 / 背景移除器主控制器：上传 → 抠图 → 替换背景 → 导出 → 批量队列 */
(function () {
  'use strict';
  var Store = window.RemoveBgStore, Ex = window.RemoveBgExport;
  if (!Store || !Ex) return;
  var toast = function (m) { window.RemoveBgToast(m); };

  var state = {
    original: null, result: null, fileName: '', reduced: false, busy: false,
    algo: Store.get('algo', 'chroma') === 'grabcut' ? 'grabcut' : 'chroma',
    threshold: parseFloat(Store.get('threshold', 0.35)) || 0.35,
    sensitivity: parseInt(Store.get('sensitivity', 50), 10) || 50,
    bg: Store.get('bg', { type: 'transparent', value: '' }),
    brush: parseInt(Store.get('brush', 16), 10) || 16,
    brushMode: 'keep', refining: false, preview: 'after', compare: 50
  };
  if (!state.bg || !state.bg.type) state.bg = { type: 'transparent', value: '' };

  function $(id) { return document.getElementById(id); }
  function el(id) { return $(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  var queue = new window.RemoveBgQueue({
    processor: function (file) {
      return loadFileData(file).then(function (img) {
        if (!Store.canProcess()) throw new Error('Daily free limit reached (3/day). Pro demo available.');
        var res = runAlgorithm(img);
        Store.recordProcess();
        return { image: res, fileName: file.name };
      });
    },
    onUpdate: renderQueue,
    onDone: function (summary) {
      var box = $('queue-summary');
      if (box) {
        box.hidden = false;
        box.innerHTML = '<span>' + summary.processed + ' processed, ' + summary.failed + ' failed' +
          (summary.cancelled ? ' (cancelled)' : '') + '</span>' +
          '<button class="btn btn-ghost btn-sm" id="btn-download-all">Download all as PNG</button>';
        var b = $('btn-download-all');
        if (b) b.addEventListener('click', function () {
          var done = queue.items.filter(function (it) { return it.status === 'Done' && it.result; });
          if (!done.length) { toast('No completed images to download'); return; }
          done.forEach(function (it, i) {
            setTimeout(function () {
              Ex.download(Ex.composite(it.result.image, state.bg), Ex.makeFilename(it.fileName));
            }, i * 250);
          });
          toast('Downloading ' + done.length + ' PNG files — ZIP bundling needs a library, so files download one by one.');
        });
      }
      refreshUsage();
      if (!Store.canProcess()) showUpgrade();
    }
  });

  function runAlgorithm(img) {
    if (state.algo === 'grabcut' && window.GrabCut) {
      return window.GrabCut.removeBackground(img, { sensitivity: state.sensitivity });
    }
    return window.Chroma.removeBackground(img, { threshold: state.threshold });
  }

  /* FileReader → Image → Canvas，长边 >1600 等比缩小 */
  function loadFileData(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error('No file selected'));
      var type = (file.type || '').toLowerCase();
      if (type.indexOf('image/') !== 0 || !/(png|jpe?g|webp)/i.test(type)) {
        return reject(new Error('Use a PNG, JPG or WebP image'));
      }
      if (file.size > 10 * 1024 * 1024) return reject(new Error('Image is larger than 10MB'));
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read the file')); };
      reader.onload = function () {
        var image = new Image();
        image.onerror = function () { reject(new Error('Could not decode the image')); };
        image.onload = function () {
          var iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height;
          var scale = Math.min(1, 1600 / Math.max(iw, ih));
          var w = Math.max(1, Math.round(iw * scale)), h = Math.max(1, Math.round(ih * scale));
          var c = Ex.makeCanvas(w, h), ctx = c.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(image, 0, 0, w, h);
          var idata = ctx.getImageData(0, 0, w, h);
          resolve({ data: idata.data, width: w, height: h, reduced: scale < 1 });
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function loadFile(file) {
    loadFileData(file).then(function (img) {
      state.original = img;
      state.result = null;
      state.fileName = file.name || 'image.png';
      state.reduced = img.reduced;
      state.refining = false;
      updateRefineUI();
      renderAll();
      refreshUsage();
      toast('Image loaded — press Process to remove the background');
    }).catch(function (e) { toast(e.message || 'Upload failed'); });
  }

  function paint(canvas, img) {
    if (!canvas || !img) return;
    canvas.width = img.width; canvas.height = img.height;
    var ctx = canvas.getContext('2d');
    var idata;
    try { idata = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height); }
    catch (e) { idata = ctx.createImageData(img.width, img.height); idata.data.set(img.data); }
    ctx.putImageData(idata, 0, 0);
  }

  function renderAll() {
    var before = $('before-canvas'), after = $('after-canvas'), mobile = $('mobile-canvas');
    paint(before, state.original);
    var shown = state.result || state.original;
    paint(after, shown);
    if (mobile) {
      var src = state.preview === 'before' ? state.original : shown;
      paint(mobile, src || state.original);
      mobile.style.display = window.matchMedia && window.matchMedia('(max-width: 899px)').matches ? 'block' : 'none';
      var wrap = $('compare-wrap'); if (wrap) wrap.style.display = mobile.style.display === 'block' ? 'none' : '';
    }
    var empty = $('empty-preview'); if (empty) empty.hidden = !!state.original;
    var note = $('preview-meta');
    if (note) {
      note.textContent = state.original
        ? (state.result ? 'Result: ' + state.result.width + ' × ' + state.result.height + ' px · alpha channel preserved' : 'Original: ' + state.original.width + ' × ' + state.original.height + ' px')
        : 'No image loaded yet';
    }
    var notice = $('resolution-notice');
    if (notice) notice.hidden = !state.reduced;
    var dl = $('btn-export'); if (dl) dl.disabled = !state.result;
    var rb = $('btn-refine'); if (rb) rb.disabled = !state.result;
    var compare = $('compare-wrap');
    if (compare && state.original) updateCompare();
  }

  function updateCompare() {
    var wrap = $('compare-wrap'), before = $('before-canvas');
    if (!wrap || !before) return;
    var p = state.compare;
    before.style.clipPath = 'inset(0 0 0 ' + p + '%)';
    before.style.webkitClipPath = 'inset(0 0 0 ' + p + '%)';
    var divider = $('compare-divider'), handle = $('compare-handle');
    if (divider) divider.style.left = p + '%';
    if (handle) handle.style.left = p + '%';
  }

  function process() {
    if (!state.original) { toast('Upload an image first'); return; }
    if (!Store.canProcess()) { showUpgrade(); return; }
    if (state.busy) return;
    state.busy = true;
    var b = $('btn-process'); if (b) b.disabled = true;
    if (b) b.textContent = 'Processing…';
    setTimeout(function () {
      try {
        state.result = runAlgorithm(state.original);
        Store.recordProcess();
        state.refining = false;
        updateRefineUI();
        renderAll();
        refreshUsage();
        toast(state.algo === 'grabcut' ? 'Simplified GrabCut complete — demo quality may vary' : 'Chroma key complete — local demo mode');
      } catch (e) { toast('Processing failed: ' + (e.message || 'unknown error')); }
      state.busy = false;
      if (b) { b.disabled = false; b.textContent = 'Remove background'; }
    }, 40);
  }

  function exportPng() {
    if (!state.result) { toast('Process an image before exporting'); return; }
    var canvas = Ex.composite(state.result, state.bg); // 预览与导出同一合成逻辑
    var name = Ex.makeFilename(state.fileName);
    Ex.download(canvas, name);
    Store.addHistory({
      id: 'h' + Date.now(), name: name, thumb: Ex.thumbnail(canvas, 160),
      algorithm: state.algo, createdAt: new Date().toISOString(), resultSize: canvas.width + 'x' + canvas.height
    });
    renderHistory();
    toast('Transparent PNG exported: ' + name);
  }

  function refreshUsage() {
    var left = Store.remaining();
    var pill = $('usage-pill');
    if (pill) pill.textContent = Store.isPro() ? 'Pro demo · unlimited' : (left + ' of 3 free images left today');
    if (!Store.canProcess()) showUpgrade(); else hideUpgrade();
    var b = $('btn-process'); if (b && !Store.canProcess()) b.disabled = true;
  }
  function showUpgrade() {
    var u = $('upgrade-card'); if (u) u.hidden = false;
    var b = $('btn-process'); if (b) b.disabled = true;
  }
  function hideUpgrade() {
    var u = $('upgrade-card'); if (u) u.hidden = true;
  }

  function renderHistory() {
    var strip = $('history-strip'); if (!strip) return;
    var items = Store.history();
    if (!items.length) { strip.innerHTML = '<span class="hint-text" style="font-size:12px">No exports yet. Your last 20 exports appear here.</span>'; return; }
    strip.innerHTML = items.slice(0, 12).map(function (h) {
      return '<div class="history-item"><img src="' + h.thumb + '" alt="Thumbnail of ' + escapeHtml(h.name) + '"><span>' + escapeHtml(h.name) + '</span></div>';
    }).join('');
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }

  function renderQueue() {
    var list = $('queue-list'); if (!list) return;
    if (!queue.items.length) { list.innerHTML = '<p class="hint-text" style="font-size:13px;margin:0">No queued images. Choose multiple files to process them one by one.</p>'; return; }
    list.innerHTML = queue.items.map(function (it) {
      var icon = it.status === 'Done' ? '✓' : (it.status === 'Failed' ? '!' : '·');
      return '<div class="queue-card" data-id="' + it.id + '">' +
        '<span class="q-badge" style="width:44px;height:44px;display:grid;place-items:center;border-radius:7px;background:var(--surface-2);font-weight:700">' + icon + '</span>' +
        '<div class="q-info"><div class="q-name" title="' + escapeHtml(it.name) + '">' + escapeHtml(it.name) + '</div>' +
        '<div class="q-status">' + it.status + (it.error ? ' — ' + escapeHtml(it.error) : '') + '</div></div>' +
        '<div class="q-actions">' + (it.status === 'Done' ? '<button type="button" data-q-action="download">Save</button>' : '') +
        '<button type="button" data-q-action="remove">Remove</button></div></div>';
    }).join('');
  }

  function updateRefineUI() {
    var wrap = $('compare-wrap'); if (wrap) wrap.classList.toggle('refining', state.refining);
    var btn = $('btn-refine'); if (btn) btn.textContent = state.refining ? 'Finish refine' : 'Refine edges';
    var tools = $('brush-tools'); if (tools) tools.hidden = !state.refining;
  }

  function bind() {
    var fi = $('file-input'), dz = $('dropzone');
    if (fi) fi.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fi.files || []);
      if (!files.length) return;
      if (files.length > 1) queue.add(files);
      loadFile(files[0]);
      fi.value = '';
    });
    if (dz) {
      dz.addEventListener('click', function () { if (fi) fi.click(); });
      dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (fi) fi.click(); } });
    }
    document.addEventListener('dragover', function (e) { e.preventDefault(); if (dz) dz.classList.add('dragover'); });
    document.addEventListener('dragleave', function (e) { if (e.target === document.documentElement && dz) dz.classList.remove('dragover'); });
    document.addEventListener('drop', function (e) {
      e.preventDefault(); if (dz) dz.classList.remove('dragover');
      var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
      if (!files.length) return;
      if (files.length > 1) queue.add(files);
      loadFile(files[0]);
    });
    document.addEventListener('paste', function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.indexOf('image/') === 0) {
          var f = items[i].getAsFile(); if (f) { loadFile(f); break; }
        }
      }
    });

    var bp = $('btn-process'); if (bp) bp.addEventListener('click', process);
    var be = $('btn-export'); if (be) be.addEventListener('click', exportPng);
    var bc = $('btn-cancel'); if (bc) bc.addEventListener('click', function () { queue.cancel(); toast('Queue cancelled'); });
    var bq = $('btn-queue-start'); if (bq) bq.addEventListener('click', function () {
      if (!queue.items.length) { toast('Add images to the queue first'); return; }
      queue.start();
    });
    var br = $('btn-revert'); if (br) br.addEventListener('click', function () {
      if (!state.original) return;
      state.result = { data: new Uint8ClampedArray(state.original.data), width: state.original.width, height: state.original.height };
      state.refining = false; updateRefineUI(); renderAll(); toast('Reverted to original');
    });

    all('[data-algo]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.algo = b.getAttribute('data-algo'); Store.set('algo', state.algo);
        all('[data-algo]').forEach(function (x) { x.classList.toggle('active', x === b); });
        var grp = $('sensitivity-row'), thr = $('threshold-row');
        if (grp) grp.hidden = state.algo !== 'grabcut';
        if (thr) thr.hidden = state.algo === 'grabcut';
        toast(state.algo === 'chroma' ? 'Chroma key selected' : 'Simplified GrabCut selected');
      });
    });
    var th = $('threshold');
    if (th) {
      th.value = state.threshold;
      var tv = $('threshold-value'); if (tv) tv.textContent = state.threshold.toFixed(2);
      th.addEventListener('input', function () {
        state.threshold = parseFloat(th.value); Store.set('threshold', state.threshold);
        if (tv) tv.textContent = state.threshold.toFixed(2);
      });
    }
    var se = $('sensitivity');
    if (se) {
      se.value = state.sensitivity;
      var sv = $('sensitivity-value'); if (sv) sv.textContent = String(state.sensitivity);
      se.addEventListener('input', function () {
        state.sensitivity = parseInt(se.value, 10); Store.set('sensitivity', state.sensitivity);
        if (sv) sv.textContent = String(state.sensitivity);
      });
    }

    all('[data-bg-type]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-bg-type');
        state.bg = { type: t, value: t === 'transparent' ? '' : (state.bg.value || (t === 'color' ? '#ffffff' : 'studio')) };
        Store.set('bg', state.bg);
        all('[data-bg-type]').forEach(function (x) { x.classList.toggle('active', x === b); });
        var colorRow = $('color-row'), sceneRow = $('scene-row');
        if (colorRow) colorRow.hidden = t !== 'color';
        if (sceneRow) sceneRow.hidden = t !== 'scene';
        renderAll();
      });
    });
    all('[data-color]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.bg = { type: 'color', value: b.getAttribute('data-color') };
        Store.set('bg', state.bg);
        all('[data-color]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderAll();
      });
    });
    var cc = $('custom-color');
    if (cc) {
      cc.value = /^#[0-9a-f]{6}$/i.test(state.bg.value || '') ? state.bg.value : '#2563eb';
      cc.addEventListener('input', function () {
        state.bg = { type: 'color', value: cc.value }; Store.set('bg', state.bg); renderAll();
      });
    }
    all('[data-scene]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.bg = { type: 'scene', value: b.getAttribute('data-scene') };
        Store.set('bg', state.bg);
        all('[data-scene]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderAll();
      });
    });

    var cr = $('compare-range');
    if (cr) cr.addEventListener('input', function () { state.compare = parseInt(cr.value, 10); updateCompare(); });
    all('[data-preview]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.preview = b.getAttribute('data-preview');
        all('[data-preview]').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderAll();
      });
    });

    var ref = $('btn-refine'); if (ref) ref.addEventListener('click', function () {
      if (!state.result) return;
      state.refining = !state.refining; updateRefineUI();
      toast(state.refining ? 'Refine on: paint Keep or Remove on the result' : 'Refine finished');
    });
    all('[data-brush-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.brushMode = b.getAttribute('data-brush-mode');
        all('[data-brush-mode]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    all('[data-brush-radius]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.brush = parseInt(b.getAttribute('data-brush-radius'), 10) || 16;
        Store.set('brush', state.brush);
        all('[data-brush-radius]').forEach(function (x) { x.classList.toggle('active', x === b); });
      });
    });
    var after = $('after-canvas');
    if (after) {
      var painting = false;
      function paintAt(e) {
        if (!state.refining || !state.result) return;
        var rect = after.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width * after.width;
        var y = (e.clientY - rect.top) / rect.height * after.height;
        window.Chroma.applyBrush(state.result, x, y, state.brush, state.brushMode);
        renderAll();
      }
      after.addEventListener('pointerdown', function (e) {
        if (!state.refining) return;
        painting = true; after.setPointerCapture && after.setPointerCapture(e.pointerId); paintAt(e);
      });
      after.addEventListener('pointermove', function (e) { if (painting) paintAt(e); });
      after.addEventListener('pointerup', function () { painting = false; });
      after.addEventListener('pointercancel', function () { painting = false; });
    }

    var qlist = $('queue-list');
    if (qlist) qlist.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-q-action]'); if (!btn) return;
      var card = btn.closest('[data-id]'); if (!card) return;
      var id = card.getAttribute('data-id');
      var item = queue.items.filter(function (it) { return it.id === id; })[0];
      if (!item) return;
      if (btn.getAttribute('data-q-action') === 'remove') queue.remove(id);
      if (btn.getAttribute('data-q-action') === 'download' && item.result) {
        Ex.download(Ex.composite(item.result.image, state.bg), Ex.makeFilename(item.fileName));
      }
    });

    var clearH = $('btn-clear-history');
    if (clearH) clearH.addEventListener('click', function () { Store.clearHistory(); renderHistory(); toast('History cleared'); });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); if (fi) fi.click(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); exportPng(); }
      else if (e.key === 'Escape') { if (queue.running) queue.cancel(); }
      else if (!typing && e.key === 'Enter') { e.preventDefault(); process(); }
      else if (!typing && e.key === '1') { all('[data-algo="chroma"]').forEach(function (b) { b.click(); }); }
      else if (!typing && e.key === '2') { all('[data-algo="grabcut"]').forEach(function (b) { b.click(); }); }
    });
    window.addEventListener('resize', renderAll);
  }

  document.addEventListener('DOMContentLoaded', function () {
    // 同步算法面板状态
    all('[data-algo]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-algo') === state.algo); });
    var thr = $('threshold-row'), se = $('sensitivity-row');
    if (thr) thr.hidden = state.algo === 'grabcut';
    if (se) se.hidden = state.algo !== 'grabcut';
    var bt = state.bg.type;
    all('[data-bg-type]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-bg-type') === bt); });
    var colorRow = $('color-row'), sceneRow = $('scene-row');
    if (colorRow) colorRow.hidden = bt !== 'color';
    if (sceneRow) sceneRow.hidden = bt !== 'scene';
    all('[data-scene]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-scene') === state.bg.value); });
    all('[data-brush-radius]').forEach(function (b) { b.classList.toggle('active', parseInt(b.getAttribute('data-brush-radius'), 10) === state.brush); });
    bind();
    renderAll();
    renderHistory();
    renderQueue();
    refreshUsage();
  });
})();
