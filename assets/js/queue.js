/* Batch queue state machine: queued -> compressing -> done | error, rendering and coordination. */
(function () {
  'use strict';
  var items = [];
  var running = false;
  var lastFocus = null;
  var QUALITY = { high: 256, balanced: 128, smaller: 64 };

  function byId(id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
    return null;
  }
  function uid() {
    return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2);
  }
  function newId(name) {
    var base = name, n = 2;
    while (items.some(function (it) { return it.name === name; })) { name = base + ' (' + n + ')'; n++; }
    return name;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function colors() {
    var q = window.TinyStore && window.TinyStore.get('quality', 'balanced');
    return QUALITY[q] || 128;
  }
  function limits() {
    var pro = window.TinyPro && window.TinyPro.isOn();
    return { files: pro ? 100 : 20 };
  }

  function addFiles(files) {
    var cap = limits();
    var room = Math.max(0, cap.files - items.length);
    var accepted = files.slice(0, room);
    if (files.length > room) showWall('The free batch allows ' + cap.files + ' images. ' + (files.length - room) + ' image(s) were skipped. Enable the local Pro demo to raise the batch limit to 100.');
    accepted.forEach(function (f) {
      var name = newId(f.name || 'image.png');
      items.push({
        id: uid(), name: name, type: f.type, blob: f,
        originalSize: f.size, previewUrl: URL.createObjectURL(f),
        status: 'queued', progress: 0, error: '', result: null, resultUrl: null
      });
    });
    if (accepted.length) {
      render();
      window.TinyToast(accepted.length + ' image(s) added to the queue');
      run();
    }
  }

  function setProgress(id, pct) {
    var it = byId(id);
    if (!it) return;
    it.progress = pct;
    var fill = document.querySelector('[data-progress="' + id + '"]');
    if (fill) fill.style.width = pct + '%';
    var label = document.querySelector('[data-progress-label="' + id + '"]');
    if (label) label.textContent = pct === 100 ? 'Done' : 'Compressing ' + pct + '%';
  }

  async function run() {
    if (running) return;
    running = true;
    try {
      var it;
      while ((it = items.filter(function (x) { return x.status === 'queued'; })[0])) {
        it.status = 'compressing';
        setProgress(it.id, 0);
        render();
        setProgress(it.id, 35);
        var tick = setTimeout(function () { setProgress(it.id, 70); }, 200);
        try {
          var result = await window.TinyCompressor.compressBlob(it.blob, { colors: colors() });
          clearTimeout(tick);
          it.result = result;
          it.resultUrl = URL.createObjectURL(result.blob);
          it.status = 'done';
          setProgress(it.id, 100);
          if (window.TinyHistory) window.TinyHistory.add({
            id: it.id, name: it.name, type: it.type,
            originalSize: it.originalSize, compressedSize: result.compressedSize,
            saving: result.saving, createdAt: Date.now()
          });
        } catch (err) {
          clearTimeout(tick);
          it.status = 'error';
          it.error = err && err.message ? err.message : 'Compression failed';
        }
        render();
      }
    } finally {
      running = false;
    }
  }

  function recreate(id) {
    var it = byId(id);
    if (!it) return;
    if (it.resultUrl) { URL.revokeObjectURL(it.resultUrl); it.resultUrl = null; }
    it.result = null; it.error = ''; it.status = 'queued'; it.progress = 0;
    render(); run();
  }
  function remove(id) {
    var idx = items.findIndex(function (x) { return x.id === id; });
    if (idx < 0) return;
    var it = items[idx];
    if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
    items.splice(idx, 1);
    render();
  }
  function clear() {
    if (!items.length) return;
    if (!window.confirm('Clear every image from the queue? This cannot be undone.')) return;
    items.forEach(function (it) {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
    });
    items = [];
    render();
  }

  function showWall(reason) {
    var modal = document.getElementById('compress-modal');
    if (!modal) { if (reason) window.TinyToast(reason); return; }
    var text = document.getElementById('modal-text');
    if (text) text.textContent = reason || 'Add more images with TinyPNG Tool Pro: bigger batches, bigger files and bulk ZIP download.';
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    var last = document.activeElement;
    var close = document.getElementById('modal-close');
    if (close) close.focus();
    modal._lastFocus = last;
  }
  function hideWall() {
    var modal = document.getElementById('compress-modal');
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    if (modal._lastFocus && modal._lastFocus.focus) modal._lastFocus.focus();
  }

  function node(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function sizeText(it) {
    return window.TinyCompressor.formatBytes(it.originalSize);
  }

  function buildQueueItem(it) {
    var row = node('div', 'queue-item');
    row.dataset.id = it.id;
    row.dataset.status = it.status;
    row.tabIndex = 0;
    var thumb = node('div', 'thumb');
    var img = document.createElement('img');
    img.src = it.previewUrl; img.alt = it.name + ' preview';
    thumb.appendChild(img);
    var main = node('div', 'queue-main');
    var name = node('div', 'queue-name', it.name);
    name.title = it.name;
    var sub = node('div', 'queue-sub', sizeText(it) + ' · ' + it.status);
    main.appendChild(name); main.appendChild(sub);
    var status = node('span', 'status-tag', it.status === 'done' ? 'Saved ' + it.result.saving + '%' : it.status);
    status.dataset.status = it.status;
    sub.appendChild(document.createTextNode(' · '));
    sub.appendChild(status);
    if (it.status === 'error') {
      var err = node('div', 'queue-sub', it.error);
      err.style.color = 'var(--danger)'; main.appendChild(err);
    }
    if (it.status === 'compressing') {
      var track = node('div', 'progress-track');
      var fill = node('div', 'progress-fill');
      fill.dataset.progress = it.id;
      fill.style.width = it.progress + '%';
      track.appendChild(fill);
      main.appendChild(track);
      var pLabel = node('div', 'queue-sub', 'Compressing ' + it.progress + '%');
      pLabel.dataset.progressLabel = it.id;
      pLabel.setAttribute('aria-live', 'polite');
      main.appendChild(pLabel);
    }
    var actions = node('div', 'queue-actions');
    if (it.status === 'done' || it.status === 'error') {
      var again = node('button', '', 'Recompress');
      again.type = 'button';
      again.addEventListener('click', function () { recreate(it.id); });
      actions.appendChild(again);
    }
    var del = node('button', '', 'Remove');
    del.type = 'button';
    del.addEventListener('click', function () { remove(it.id); });
    actions.appendChild(del);
    main.appendChild(actions);
    row.appendChild(thumb); row.appendChild(main);
    return row;
  }

  function buildResultCard(it) {
    var card = node('div', 'result-card');
    card.dataset.id = it.id;
    var preview = node('div', 'result-preview');
    var before = node('div', 'preview-pane');
    var i1 = document.createElement('img'); i1.src = it.previewUrl; i1.alt = 'Original ' + it.name;
    before.appendChild(i1); before.appendChild(node('span', '', 'BEFORE'));
    var afterPane = node('div', 'preview-pane');
    if (it.status === 'done') {
      var i2 = document.createElement('img'); i2.src = it.resultUrl; i2.alt = 'Compressed ' + it.name;
      afterPane.appendChild(i2);
    } else {
      afterPane.appendChild(node('span', '', it.status === 'compressing' ? 'WORKING' : 'WAITING'));
    }
    afterPane.appendChild(node('span', '', 'AFTER'));
    preview.appendChild(before); preview.appendChild(afterPane);
    card.appendChild(preview);
    var meta = node('div', 'result-meta');
    var flow = node('div', 'size-flow');
    flow.appendChild(node('strong', '', window.TinyCompressor.formatBytes(it.originalSize)));
    flow.appendChild(node('span', 'arrow', '→'));
    flow.appendChild(node('span', '', it.status === 'done' ? window.TinyCompressor.formatBytes(it.result.compressedSize) : '—'));
    meta.appendChild(flow);
    if (it.status === 'done') {
      var pill = node('span', 'saving-pill' + (it.result.noGain ? ' nogain' : ''),
        it.result.noGain ? 'Already optimized' : '−' + it.result.saving + '%');
      meta.appendChild(pill);
    }
    card.appendChild(meta);
    var actions = node('div', 'result-actions');
    var dl = node('button', 'btn btn-primary btn-sm', it.status === 'done' ? 'Download image' : 'Download');
    dl.type = 'button';
    dl.disabled = it.status !== 'done';
    if (dl.disabled) dl.setAttribute('aria-disabled', 'true');
    dl.addEventListener('click', function () { window.TinyDownloads.single(it); });
    actions.appendChild(dl);
    var again = node('button', 'btn btn-ghost btn-sm', 'Recompress');
    again.type = 'button';
    again.addEventListener('click', function () { recreate(it.id); });
    actions.appendChild(again);
    card.appendChild(actions);
    return card;
  }

  function render() {
    var qList = document.getElementById('queue-list');
    var rList = document.getElementById('result-list');
    if (!qList || !rList) return;
    qList.innerHTML = ''; rList.innerHTML = '';
    items.forEach(function (it) {
      qList.appendChild(buildQueueItem(it));
      rList.appendChild(buildResultCard(it));
    });
    var qEmpty = document.getElementById('queue-empty');
    var rEmpty = document.getElementById('result-empty');
    if (qEmpty) qEmpty.hidden = items.length > 0;
    if (rEmpty) rEmpty.hidden = items.length > 0;
    var count = document.getElementById('count-strip');
    if (count) {
      var done = items.filter(function (x) { return x.status === 'done' && x.result && !x.result.noGain; });
      var saved = done.reduce(function (a, x) { return a + (x.originalSize - x.result.compressedSize); }, 0);
      count.textContent = 'Added ' + items.length + ' / ' + limits().files + ' · Compressed ' + done.length + ' · Saved ' + window.TinyCompressor.formatBytes(saved);
    }
    var all = document.getElementById('btn-download-all');
    if (all) {
      var ready = items.filter(function (x) { return x.status === 'done'; });
      all.disabled = !ready.length;
      if (all.disabled) all.setAttribute('aria-disabled', 'true'); else all.removeAttribute('aria-disabled');
    }
    var clearBtn = document.getElementById('btn-clear');
    if (clearBtn) clearBtn.disabled = !items.length;
  }

  document.addEventListener('DOMContentLoaded', function () {
    var modal = document.getElementById('compress-modal');
    if (modal) {
      var close = document.getElementById('modal-close');
      var proBtn = document.getElementById('modal-pro');
      if (close) close.addEventListener('click', hideWall);
      if (proBtn) proBtn.addEventListener('click', function () {
        if (window.TinyPro) window.TinyPro.setOn(true);
        hideWall();
        render();
        window.TinyToast('Pro demo enabled — up to 100 images per batch');
      });
      modal.addEventListener('click', function (e) { if (e.target === modal) hideWall(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) hideWall();
      });
    }
    var clearBtn = document.getElementById('btn-clear');
    if (clearBtn) clearBtn.addEventListener('click', clear);
    var allBtn = document.getElementById('btn-download-all');
    if (allBtn) allBtn.addEventListener('click', function () {
      var ready = items.filter(function (x) { return x.status === 'done'; });
      if (window.TinyDownloads && ready.length) window.TinyDownloads.all(ready);
    });
    document.querySelectorAll('[data-quality]').forEach(function (b) {
      b.addEventListener('click', function () {
        window.TinyStore.set('quality', b.dataset.quality);
        document.querySelectorAll('[data-quality]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        window.TinyToast('Quality set to ' + (b.dataset.quality || 'balanced') + ' — click Recompress to apply');
      });
    });
    var savedQ = window.TinyStore.get('quality', 'balanced');
    document.querySelectorAll('[data-quality]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.quality === savedQ)); });

    document.querySelectorAll('[data-mobile-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        var view = b.dataset.mobileTab;
        document.querySelectorAll('[data-mobile-tab]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        syncPanels(view);
      });
    });
    function syncPanels(view) {
      var mobile = window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
      var q = document.getElementById('queue-panel');
      var r = document.getElementById('results-panel');
      if (!q || !r) return;
      q.hidden = mobile && view !== 'queue';
      r.hidden = mobile && view === 'queue';
    }
    window.addEventListener('resize', function () { syncPanels('results'); });
    syncPanels('results');

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Delete') return;
      var focused = document.activeElement;
      var row = focused && focused.closest ? focused.closest('.queue-item') : null;
      if (row && row.dataset.id) { e.preventDefault(); remove(row.dataset.id); }
    });

    render();
  });

  window.TinyQueue = {
    addFiles: addFiles, showWall: showWall, hideWall: hideWall,
    recompress: recreate, remove: remove, clear: clear, render: render,
    items: function () { return items.slice(); }
  };
})();
