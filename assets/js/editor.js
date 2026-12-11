(function () {
  'use strict';

  var HISTORY_LIMIT = 10;
  var MAX_PIXELS = 12000000;
  var MAX_SIDE = 4000;

  var state = {
    layers: [], activeId: null, selection: null, cropRect: null,
    tool: 'move', w: 960, h: 640, zoom: 1, drag: null
  };
  var undoStack = [];
  var redoStack = [];
  var canvas, ctx, stage, fileInput, layerList;

  function el(id) { return document.getElementById(id); }
  function toast(msg) { if (window.PhotoToast) window.PhotoToast(msg); }
  function activeLayer() {
    for (var i = 0; i < state.layers.length; i++) if (state.layers[i].id === state.activeId) return state.layers[i];
    return state.layers[state.layers.length - 1] || null;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function syncCanvasSize() {
    canvas.width = state.w;
    canvas.height = state.h;
    var z = state.zoom;
    canvas.style.width = Math.round(state.w * z) + 'px';
    canvas.style.height = Math.round(state.h * z) + 'px';
  }

  function render() {
    ctx.clearRect(0, 0, state.w, state.h);
    var empty = el('canvas-empty');
    if (empty) empty.hidden = state.layers.length > 0;
    window.PhotoLayers.composite(ctx, state.layers, state.w, state.h);
    if (state.tool === 'crop' && state.cropRect) {
      window.PhotoSelection.drawCrop(ctx, state.cropRect, state.w, state.h);
    } else if (state.selection) {
      window.PhotoSelection.draw(ctx, state.selection, state.w, state.h);
    }
    updateStatus();
  }

  function updateStatus() {
    var s = el('status-bar');
    if (s) {
      s.textContent = state.w + ' × ' + state.h + ' px · ' + state.layers.length + ' layer' + (state.layers.length === 1 ? '' : 's') + ' · ' + Math.round(state.zoom * 100) + '% · tool: ' + state.tool;
    }
    var info = el('canvas-info');
    if (info) info.textContent = state.layers.length ? 'Canvas ready' : 'No image opened';
  }

  function snapshot() {
    return {
      w: state.w, h: state.h, activeId: state.activeId,
      layers: state.layers.map(function (l) {
        return {
          id: l.id, name: l.name, type: l.type, canvas: l.canvas.toDataURL('image/png'),
          x: l.x, y: l.y, visible: l.visible, opacity: l.opacity, props: Object.assign({}, l.props)
        };
      })
    };
  }

  function pushHistory() {
    undoStack.push(snapshot());
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack = [];
    updateHistoryButtons();
  }

  function restoreSnapshot(snap) {
    if (!snap) return Promise.resolve();
    var jobs = snap.layers.map(function (item) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var c = window.PhotoLayers.newCanvas(img.naturalWidth, img.naturalHeight);
          c.getContext('2d').drawImage(img, 0, 0);
          resolve(Object.assign({}, item, { canvas: c }));
        };
        img.onerror = function () {
          resolve(Object.assign({}, item, { canvas: window.PhotoLayers.newCanvas(1, 1) }));
        };
        img.src = item.canvas;
      });
    });
    return Promise.all(jobs).then(function (layers) {
      state.layers = layers;
      state.w = snap.w;
      state.h = snap.h;
      state.activeId = snap.activeId;
      if (!activeLayer() && layers.length) state.activeId = layers[layers.length - 1].id;
      state.selection = null;
      state.cropRect = null;
      syncCanvasSize();
      renderLayers();
      render();
      updateHistoryButtons();
    });
  }

  function updateHistoryButtons() {
    var u = el('undo-btn'), r = el('redo-btn');
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(snapshot());
    var snap = undoStack.pop();
    restoreSnapshot(snap).then(function () { toast('Undo'); });
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(snapshot());
    var snap = redoStack.pop();
    restoreSnapshot(snap).then(function () { toast('Redo'); });
  }

  function renderLayers() {
    if (!layerList) return;
    layerList.innerHTML = '';
    if (!state.layers.length) {
      var empty = document.createElement('li');
      empty.className = 'empty-mini';
      empty.textContent = 'Open a picture or add a layer to begin.';
      layerList.appendChild(empty);
    }
    for (var i = state.layers.length - 1; i >= 0; i--) {
      (function (layer) {
        var li = document.createElement('li');
        li.className = 'layer-item' + (layer.id === state.activeId ? ' active' : '');
        li.draggable = true;
        li.dataset.id = layer.id;
        var eye = document.createElement('button');
        eye.className = 'eye';
        eye.dataset.act = 'toggle';
        eye.textContent = layer.visible ? '◉' : '○';
        eye.title = 'Toggle visibility';
        var name = document.createElement('span');
        name.className = 'layer-name';
        name.textContent = layer.name;
        name.title = 'Double click to rename';
        var up = document.createElement('button');
        up.className = 'mini'; up.dataset.act = 'up'; up.textContent = '↑'; up.title = 'Move layer up';
        var down = document.createElement('button');
        down.className = 'mini'; down.dataset.act = 'down'; down.textContent = '↓'; down.title = 'Move layer down';
        var del = document.createElement('button');
        del.className = 'mini'; del.dataset.act = 'delete'; del.textContent = '×'; del.title = 'Delete layer';
        li.appendChild(eye); li.appendChild(name); li.appendChild(up); li.appendChild(down); li.appendChild(del);
        li.addEventListener('click', function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest('button')) return;
          state.activeId = layer.id;
          renderLayers();
          render();
        });
        layerList.appendChild(li);
      })(state.layers[i]);
    }
    var op = el('layer-opacity');
    if (op) op.value = activeLayer() ? activeLayer().opacity : 100;
    var opLabel = el('opacity-label');
    if (opLabel) opLabel.textContent = (activeLayer() ? activeLayer().opacity : 100) + '%';
    updateHistoryButtons();
  }

  function flatten(whiteBackground) {
    var c = window.PhotoLayers.newCanvas(state.w, state.h);
    var cctx = c.getContext('2d');
    if (whiteBackground) { cctx.fillStyle = '#ffffff'; cctx.fillRect(0, 0, state.w, state.h); }
    window.PhotoLayers.composite(cctx, state.layers, state.w, state.h);
    return c;
  }

  function pointOf(e) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * state.w / r.width,
      y: (e.clientY - r.top) * state.h / r.height
    };
  }

  function makeWandSelection(p) {
    var flat = flatten(false);
    var scale = Math.min(1, 800 / Math.max(state.w, state.h));
    var sw = Math.max(1, Math.round(state.w * scale));
    var sh = Math.max(1, Math.round(state.h * scale));
    var small = window.PhotoLayers.newCanvas(sw, sh);
    var sctx = small.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(flat, 0, 0, sw, sh);
    var data = sctx.getImageData(0, 0, sw, sh).data;
    var sx = clamp(Math.floor(p.x * scale), 0, sw - 1);
    var sy = clamp(Math.floor(p.y * scale), 0, sh - 1);
    var si = (sy * sw + sx) * 4;
    var sr = data[si], sg = data[si + 1], sb = data[si + 2];
    var tolerance = Number((el('tolerance') || {}).value || 32);
    var total = sw * sh;
    var visited = new Uint8Array(total);
    var queue = new Int32Array(total);
    var head = 0, tail = 0;
    var seed = sy * sw + sx;
    queue[tail++] = seed;
    visited[seed] = 1;
    var marked = [];
    while (head < tail) {
      var idx = queue[head++];
      marked.push(idx);
      var px = idx % sw, py = Math.floor(idx / sw);
      var neighbors = [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]];
      for (var n = 0; n < neighbors.length; n++) {
        var nx = neighbors[n][0], ny = neighbors[n][1];
        if (nx < 0 || ny < 0 || nx >= sw || ny >= sh) continue;
        var ni = ny * sw + nx;
        if (visited[ni]) continue;
        var o = ni * 4;
        var dist = Math.sqrt(Math.pow(data[o] - sr, 2) + Math.pow(data[o + 1] - sg, 2) + Math.pow(data[o + 2] - sb, 2));
        if (dist <= tolerance) { visited[ni] = 1; queue[tail++] = ni; }
      }
    }
    var fullMask = new Uint8Array(state.w * state.h);
    var minX = state.w, minY = state.h, maxX = 0, maxY = 0;
    for (var m = 0; m < marked.length; m++) {
      var mx = marked[m] % sw, my = Math.floor(marked[m] / sw);
      var x0 = Math.floor(mx / scale), x1 = Math.min(state.w, Math.ceil((mx + 1) / scale));
      var y0 = Math.floor(my / scale), y1 = Math.min(state.h, Math.ceil((my + 1) / scale));
      for (var yy = y0; yy < y1; yy++) {
        for (var xx = x0; xx < x1; xx++) fullMask[yy * state.w + xx] = 1;
      }
      minX = Math.min(minX, x0); minY = Math.min(minY, y0);
      maxX = Math.max(maxX, x1); maxY = Math.max(maxY, y1);
    }
    return { type: 'wand', x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY), mask: fullMask };
  }

  function setTool(tool) {
    state.tool = tool;
    if (tool !== 'crop') state.cropRect = null;
    document.querySelectorAll('[data-tool]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tool === tool);
      b.setAttribute('aria-pressed', b.dataset.tool === tool ? 'true' : 'false');
    });
    render();
  }

  function onPointerDown(e) {
    if (!state.layers.length && state.tool !== 'text') { toast('Open a picture first'); return; }
    var p = pointOf(e);
    canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    if (state.tool === 'rect' || state.tool === 'ellipse' || state.tool === 'crop') {
      state.drag = { mode: state.tool, start: p };
      if (state.tool === 'crop') state.cropRect = { x: Math.round(p.x), y: Math.round(p.y), w: 1, h: 1 };
      else state.selection = { type: state.tool, x: Math.round(p.x), y: Math.round(p.y), w: 1, h: 1 };
      render();
    } else if (state.tool === 'wand') {
      state.selection = makeWandSelection(p);
      render();
      toast('Magic wand selection created');
    } else if (state.tool === 'text') {
      pushHistory();
      var layer = window.PhotoLayers.createTextLayer(readTextProps(), p.x, p.y);
      state.layers.push(layer);
      state.activeId = layer.id;
      renderLayers(); render();
      toast('Text layer added — edit it in the Text panel');
    } else if (state.tool === 'move') {
      var hit = window.PhotoLayers.hitText(state.layers, p.x, p.y);
      if (hit) {
        pushHistory();
        state.activeId = hit.id;
        state.drag = { mode: 'move', id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y };
        renderLayers();
      } else {
        var clicked = null;
        for (var i = state.layers.length - 1; i >= 0; i--) {
          var l = state.layers[i];
          if (l.visible && p.x >= l.x && p.y >= l.y && p.x <= l.x + l.canvas.width && p.y <= l.y + l.canvas.height) { clicked = l; break; }
        }
        if (clicked) { state.activeId = clicked.id; renderLayers(); }
      }
    }
  }

  function onPointerMove(e) {
    if (!state.drag) return;
    var p = pointOf(e);
    var d = state.drag;
    if (d.mode === 'move') {
      var l = state.layers.find(function (item) { return item.id === d.id; });
      if (l) { l.x = Math.round(p.x - d.dx); l.y = Math.round(p.y - d.dy); }
    } else {
      var r = window.PhotoSelection.normalize(d.start.x, d.start.y, p.x, p.y, e.shiftKey);
      var ratio = el('crop-ratio') ? el('crop-ratio').value : 'free';
      if (d.mode === 'crop') {
        if (ratio === '1:1') r.h = r.w;
        else if (ratio === '4:3') r.h = Math.round(r.w * 3 / 4);
        else if (ratio === '16:9') r.h = Math.round(r.w * 9 / 16);
        r.x = clamp(r.x, 0, state.w - 1);
        r.y = clamp(r.y, 0, state.h - 1);
        r.w = clamp(r.w, 1, state.w - r.x);
        r.h = clamp(r.h, 1, state.h - r.y);
        state.cropRect = r;
      } else {
        state.selection = r;
      }
    }
    render();
  }

  function onPointerUp() {
    if (!state.drag) return;
    state.drag = null;
    if (state.selection && state.selection.w < 3 && state.selection.h < 3) state.selection = null;
    render();
  }

  function addLayer() {
    pushHistory();
    var l = window.PhotoLayers.createImageLayer('Layer ' + (state.layers.length + 1), state.w, state.h);
    state.layers.push(l);
    state.activeId = l.id;
    renderLayers(); render();
    toast('Transparent layer added');
  }

  function deleteLayer() {
    var l = activeLayer();
    if (!l) return;
    pushHistory();
    if (state.layers.length === 1) {
      l.canvas.getContext('2d').clearRect(0, 0, l.canvas.width, l.canvas.height);
      toast('Last layer cleared');
    } else {
      var idx = state.layers.indexOf(l);
      state.layers.splice(idx, 1);
      state.activeId = state.layers[Math.max(0, idx - 1)].id;
      toast('Layer deleted');
    }
    renderLayers(); render();
  }

  function moveLayer(dir) {
    var l = activeLayer();
    if (!l) return;
    var i = state.layers.indexOf(l);
    var j = i + dir;
    if (j < 0 || j >= state.layers.length) return;
    pushHistory();
    state.layers.splice(i, 1);
    state.layers.splice(j, 0, l);
    renderLayers(); render();
  }

  function applyCrop() {
    var r = state.cropRect;
    if (!r || r.w < 2 || r.h < 2) { toast('Drag a crop area first'); return; }
    pushHistory();
    state.layers.forEach(function (l) {
      var nc = window.PhotoLayers.newCanvas(r.w, r.h);
      nc.getContext('2d').drawImage(l.canvas, l.x - r.x, l.y - r.y);
      l.canvas = nc; l.x = 0; l.y = 0;
    });
    state.w = r.w; state.h = r.h;
    state.cropRect = null;
    state.selection = null;
    syncCanvasSize(); renderLayers(); render();
    toast('Canvas cropped');
  }

  function rotate90(dir) {
    if (!state.layers.length) return;
    pushHistory();
    var oldW = state.w, oldH = state.h;
    state.layers.forEach(function (l) {
      var nc = window.PhotoLayers.newCanvas(oldH, oldW);
      var c = nc.getContext('2d');
      if (dir === 'cw') { c.translate(oldH, 0); c.rotate(Math.PI / 2); }
      else { c.translate(0, oldW); c.rotate(-Math.PI / 2); }
      c.drawImage(l.canvas, l.x, l.y);
      l.canvas = nc; l.x = 0; l.y = 0;
    });
    state.w = oldH; state.h = oldW;
    state.selection = null; state.cropRect = null;
    syncCanvasSize(); renderLayers(); render();
    toast(dir === 'cw' ? 'Rotated 90° clockwise' : 'Rotated 90° counter-clockwise');
  }

  function flip(axis) {
    if (!state.layers.length) return;
    pushHistory();
    state.layers.forEach(function (l) {
      var nc = window.PhotoLayers.newCanvas(state.w, state.h);
      var c = nc.getContext('2d');
      if (axis === 'h') { c.translate(state.w, 0); c.scale(-1, 1); }
      else { c.translate(0, state.h); c.scale(1, -1); }
      c.drawImage(l.canvas, l.x, l.y);
      l.canvas = nc; l.x = 0; l.y = 0;
    });
    state.selection = null;
    renderLayers(); render();
    toast(axis === 'h' ? 'Flipped horizontally' : 'Flipped vertically');
  }

  function pixelPredicate(layer) {
    var sel = state.selection;
    if (!sel) return null;
    return function (x, y) { return window.PhotoSelection.contains(sel, layer.x + x, layer.y + y); };
  }

  function applyAdjust() {
    var l = activeLayer();
    if (!l) { toast('Open a picture first'); return; }
    pushHistory();
    var settings = {
      brightness: Number(el('brightness').value),
      contrast: Number(el('contrast').value),
      saturation: Number(el('saturation').value)
    };
    var c = l.canvas.getContext('2d', { willReadFrequently: true });
    var img = c.getImageData(0, 0, l.canvas.width, l.canvas.height);
    window.PhotoAdjust.apply(img, settings, pixelPredicate(l));
    c.putImageData(img, 0, 0);
    canvas.style.filter = '';
    render();
    toast('Adjustment applied to ' + l.name);
  }

  function applyFilter(name) {
    var l = activeLayer();
    if (!l) { toast('Open a picture first'); return; }
    pushHistory();
    var c = l.canvas.getContext('2d', { willReadFrequently: true });
    var img = c.getImageData(0, 0, l.canvas.width, l.canvas.height);
    window.PhotoFilters.apply(img, name, pixelPredicate(l));
    c.putImageData(img, 0, 0);
    render();
    toast(name + ' filter applied');
  }

  function readTextProps() {
    return {
      text: (el('text-input') || {}).value || 'Your text',
      font: (el('text-font') || {}).value || 'system-ui, sans-serif',
      size: Number((el('text-size') || {}).value || 36),
      color: (el('text-color') || {}).value || '#ffffff',
      bold: !!(el('text-bold') && el('text-bold').checked),
      italic: !!(el('text-italic') && el('text-italic').checked)
    };
  }

  function updateTextLayer() {
    var l = activeLayer();
    if (!l || l.type !== 'text') { toast('Select a text layer first'); return; }
    pushHistory();
    var props = readTextProps();
    l.props = Object.assign({}, props);
    l.canvas = window.PhotoText.create(props).canvas;
    renderLayers(); render();
    toast('Text updated');
  }

  function openFile(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { toast('Only PNG, JPG, WebP and GIF images are supported'); return; }
    if (file.size > 20 * 1024 * 1024) { toast('Please choose an image under 20 MB'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) { toast('Could not read image dimensions'); return; }
        if (w > MAX_SIDE || h > MAX_SIDE || w * h > MAX_PIXELS) {
          var scale = Math.min(MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_PIXELS / (w * h)));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          toast('Large image scaled to ' + w + ' × ' + h + ' for safety');
        }
        pushHistory();
        if (!state.layers.length) { state.w = w; state.h = h; }
        var layer = window.PhotoLayers.createImageLayer(file.name || 'Image', w, h);
        layer.canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        layer.x = Math.round((state.w - w) / 2);
        layer.y = Math.round((state.h - h) / 2);
        state.layers.push(layer);
        state.activeId = layer.id;
        syncCanvasSize(); renderLayers(); render();
        toast('Opened ' + (file.name || 'image'));
      };
      img.onerror = function () { toast('The image file could not be decoded'); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast('The file could not be read'); };
    reader.readAsDataURL(file);
  }

  function recentThumb(source) {
    var c = window.PhotoLayers.newCanvas(160, 160);
    var ctx2 = c.getContext('2d');
    var scale = Math.min(160 / source.width, 160 / source.height);
    var w = source.width * scale, h = source.height * scale;
    ctx2.fillStyle = '#202127';
    ctx2.fillRect(0, 0, 160, 160);
    ctx2.drawImage(source, (160 - w) / 2, (160 - h) / 2, w, h);
    return c.toDataURL('image/jpeg', 0.7);
  }

  function recordRecent(name, source) {
    var arr = window.PhotoStore.get('recent', []) || [];
    arr.unshift({ id: Date.now(), name: name, thumb: recentThumb(source), createdAt: new Date().toISOString(), layers: state.layers.length });
    arr = arr.slice(0, 8);
    window.PhotoStore.set('recent', arr);
    renderRecent();
  }

  function renderRecent() {
    var box = el('recent-list');
    if (!box) return;
    box.innerHTML = '';
    var arr = window.PhotoStore.get('recent', []) || [];
    if (!arr.length) {
      var p = document.createElement('div');
      p.className = 'empty-mini';
      p.textContent = 'Your exported previews will appear here.';
      box.appendChild(p);
      return;
    }
    arr.slice(0, 5).forEach(function (item) {
      var b = document.createElement('button');
      b.className = 'recent-item';
      b.type = 'button';
      var img = document.createElement('img');
      img.src = item.thumb; img.alt = '';
      var span = document.createElement('span');
      span.textContent = item.name + ' · ' + (item.layers || 1) + ' layers';
      b.appendChild(img); b.appendChild(span);
      b.addEventListener('click', function () { restorePreview(item); });
      box.appendChild(b);
    });
  }

  function restorePreview(item) {
    if (!item || !item.thumb) return;
    var img = new Image();
    img.onload = function () {
      pushHistory();
      var l = window.PhotoLayers.createImageLayer(item.name + ' (preview)', img.naturalWidth, img.naturalHeight);
      l.canvas.getContext('2d').drawImage(img, 0, 0);
      state.w = img.naturalWidth; state.h = img.naturalHeight;
      state.layers = [l]; state.activeId = l.id;
      state.selection = null; state.cropRect = null;
      syncCanvasSize(); renderLayers(); render();
      toast('Restored thumbnail preview (demo)');
    };
    img.src = item.thumb;
  }

  function exportImage(type) {
    if (!state.layers.length) { toast('Open a picture first'); return; }
    var isJpg = type === 'jpeg';
    var source = flatten(isJpg);
    if (state.selection && el('export-selection') && el('export-selection').checked) {
      var sel = state.selection;
      var cropped = window.PhotoLayers.newCanvas(sel.w, sel.h);
      var cc = cropped.getContext('2d');
      if (isJpg) { cc.fillStyle = '#fff'; cc.fillRect(0, 0, sel.w, sel.h); }
      cc.drawImage(source, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h);
      if (sel.type === 'wand' && sel.mask) {
        var idata = cc.getImageData(0, 0, sel.w, sel.h);
        for (var y = 0; y < sel.h; y++) {
          for (var x = 0; x < sel.w; x++) {
            if (!sel.mask[y * sel.w + x]) idata.data[(y * sel.w + x) * 4 + 3] = 0;
          }
        }
        cc.putImageData(idata, 0, 0);
      }
      source = cropped;
    }
    var q = Number((el('jpg-quality') || {}).value || 0.92);
    var data = source.toDataURL(isJpg ? 'image/jpeg' : 'image/png', isJpg ? q : undefined);
    var name = ((el('export-name') || {}).value || 'edited-image-' + Date.now()).trim();
    var a = document.createElement('a');
    a.href = data;
    a.download = name + (isJpg ? '.jpg' : '.png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    recordRecent(name, source);
    toast('Exported ' + (isJpg ? 'JPG' : 'PNG'));
  }

  function applyZoom(delta) {
    state.zoom = clamp(Math.round((state.zoom + delta) * 100) / 100, 0.25, 3);
    syncCanvasSize();
    updateStatus();
  }

  function keyboard(e) {
    var tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var key = e.key.toLowerCase();
    var ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && key === 'o') { e.preventDefault(); fileInput.click(); return; }
    if (ctrl && key === 'e') { e.preventDefault(); exportImage('png'); return; }
    if (ctrl && key === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (ctrl && key === 'y') { e.preventDefault(); redo(); return; }
    if (ctrl && key === 'd') { e.preventDefault(); state.selection = null; render(); return; }
    if (ctrl && (key === '+' || key === '=')) { e.preventDefault(); applyZoom(0.1); return; }
    if (ctrl && key === '-') { e.preventDefault(); applyZoom(-0.1); return; }
    if (ctrl || e.altKey) return;
    if (key === 'r') setTool('rect');
    else if (key === 'o') setTool('ellipse');
    else if (key === 'w') setTool('wand');
    else if (key === 'c') setTool('crop');
    else if (key === 't') setTool('text');
    else if (key === 'v') setTool('move');
    else if (key === 'delete' || key === 'backspace') deleteLayer();
    else if (key === '[' || key === ']') {
      if (!el('tolerance')) return;
      var t = clamp(Number(el('tolerance').value) + (key === ']' ? 8 : -8), 0, 128);
      el('tolerance').value = t;
      var lab = el('tolerance-label');
      if (lab) lab.textContent = String(t);
    }
  }

  function setupEvents() {
    el('open-btn').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () { openFile(fileInput.files[0]); fileInput.value = ''; });
    el('save-png').addEventListener('click', function () { exportImage('png'); });
    el('save-jpg').addEventListener('click', function () { exportImage('jpeg'); });
    el('undo-btn').addEventListener('click', undo);
    el('redo-btn').addEventListener('click', redo);
    el('clear-selection-btn').addEventListener('click', function () { state.selection = null; state.cropRect = null; render(); });
    document.querySelectorAll('[data-tool]').forEach(function (b) {
      b.addEventListener('click', function () { setTool(b.dataset.tool); });
    });
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('dragover', function (e) { e.preventDefault(); stage.classList.add('dragover'); });
    stage.addEventListener('dragleave', function () { stage.classList.remove('dragover'); });
    stage.addEventListener('drop', function (e) {
      e.preventDefault(); stage.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files.length) openFile(e.dataTransfer.files[0]);
    });
    document.addEventListener('paste', function (e) {
      var items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image/') === 0) {
          var f = items[i].getAsFile();
          if (f) { openFile(f); e.preventDefault(); return; }
        }
      }
    });

    el('add-layer').addEventListener('click', addLayer);
    el('delete-layer').addEventListener('click', deleteLayer);
    el('layer-up').addEventListener('click', function () { moveLayer(1); });
    el('layer-down').addEventListener('click', function () { moveLayer(-1); });
    layerList.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var li = btn.closest('li[data-id]');
      if (!li) return;
      var id = li.dataset.id;
      state.activeId = id;
      var act = btn.dataset.act;
      if (act === 'toggle') {
        var l = activeLayer();
        if (l) { l.visible = !l.visible; renderLayers(); render(); }
      } else if (act === 'delete') deleteLayer();
      else if (act === 'up' || act === 'down') moveLayer(act === 'up' ? 1 : -1);
    });
    layerList.addEventListener('dblclick', function (e) {
      var name = e.target.closest('.layer-name');
      if (!name) return;
      var li = name.closest('li[data-id]');
      var l = state.layers.find(function (item) { return item.id === li.dataset.id; });
      if (!l) return;
      var input = document.createElement('input');
      input.type = 'text';
      input.value = l.name;
      input.style.width = '100%';
      name.replaceWith(input);
      input.focus(); input.select();
      function commit() {
        if (input.value.trim()) l.name = input.value.trim().slice(0, 60);
        renderLayers();
      }
      input.addEventListener('blur', commit);
      input.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') commit(); });
    });
    var dragId = null;
    layerList.addEventListener('dragstart', function (e) {
      var li = e.target.closest('li[data-id]');
      dragId = li ? li.dataset.id : null;
    });
    layerList.addEventListener('dragover', function (e) { e.preventDefault(); });
    layerList.addEventListener('drop', function (e) {
      e.preventDefault();
      var li = e.target.closest('li[data-id]');
      if (!dragId || !li || dragId === li.dataset.id) return;
      var from = state.layers.findIndex(function (l) { return l.id === dragId; });
      var to = state.layers.findIndex(function (l) { return l.id === li.dataset.id; });
      if (from < 0 || to < 0) return;
      pushHistory();
      var moved = state.layers.splice(from, 1)[0];
      state.layers.splice(to, 0, moved);
      renderLayers(); render();
      dragId = null;
    });
    el('layer-opacity').addEventListener('input', function (e) {
      var l = activeLayer();
      if (!l) return;
      l.opacity = Number(e.target.value);
      el('opacity-label').textContent = l.opacity + '%';
      render();
    });
    el('layer-opacity').addEventListener('change', function () { pushHistory(); });

    ['brightness', 'contrast', 'saturation'].forEach(function (id) {
      var input = el(id);
      var label = el(id + '-label');
      function upd() {
        if (label) label.textContent = Number(input.value).toFixed(2);
        canvas.style.filter = window.PhotoAdjust.previewStyle({
          brightness: Number(el('brightness').value),
          contrast: Number(el('contrast').value),
          saturation: Number(el('saturation').value)
        });
      }
      input.addEventListener('input', upd);
      upd();
    });
    el('apply-adjust').addEventListener('click', applyAdjust);
    el('reset-adjust').addEventListener('click', function () {
      el('brightness').value = 1; el('contrast').value = 1; el('saturation').value = 1;
      ['brightness', 'contrast', 'saturation'].forEach(function (id) {
        var lab = el(id + '-label');
        if (lab) lab.textContent = '1.00';
      });
      canvas.style.filter = '';
    });
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(b.dataset.filter); });
    });
    el('tolerance').addEventListener('input', function (e) { el('tolerance-label').textContent = e.target.value; });
    el('text-apply').addEventListener('click', updateTextLayer);
    el('crop-apply').addEventListener('click', applyCrop);
    el('crop-cancel').addEventListener('click', function () { state.cropRect = null; render(); });
    el('rotate-cw').addEventListener('click', function () { rotate90('cw'); });
    el('rotate-ccw').addEventListener('click', function () { rotate90('ccw'); });
    el('flip-h').addEventListener('click', function () { flip('h'); });
    el('flip-v').addEventListener('click', function () { flip('v'); });
    el('zoom-in').addEventListener('click', function () { applyZoom(0.1); });
    el('zoom-out').addEventListener('click', function () { applyZoom(-0.1); });
    el('jpg-quality').addEventListener('input', function (e) { el('quality-label').textContent = Number(e.target.value).toFixed(2); });
    el('export-name').addEventListener('change', function () { window.PhotoStore.set('last-name', el('export-name').value); });

    el('psd-btn').addEventListener('click', function () { el('psd-modal').hidden = false; });
    el('psd-close').addEventListener('click', function () { el('psd-modal').hidden = true; });
    el('psd-upload').addEventListener('click', function () { el('psd-modal').hidden = true; fileInput.click(); });
    el('psd-pro').addEventListener('click', function () { window.location.href = '/pricing.html'; });
    var proBtn = el('pro-toggle');
    function syncPro() {
      if (!proBtn) return;
      var on = window.PhotoStore.get('pro-demo', 'inactive') === 'active';
      proBtn.textContent = on ? 'Pro demo: ON' : 'Try Pro demo';
      proBtn.classList.toggle('active', on);
      var badge = el('pro-state');
      if (badge) badge.textContent = on ? 'Advanced account demo active' : 'Free plan';
    }
    if (proBtn) proBtn.addEventListener('click', function () {
      var next = window.PhotoStore.get('pro-demo', 'inactive') === 'active' ? 'inactive' : 'active';
      window.PhotoStore.set('pro-demo', next);
      syncPro();
      toast(next === 'active' ? 'Advanced account demo enabled' : 'Back to free plan');
    });
    syncPro();

    if (window.PhotoStore.get('onboarded') !== true) el('onboarding').hidden = false;
    el('onboard-close').addEventListener('click', function () {
      el('onboarding').hidden = true;
      window.PhotoStore.set('onboarded', true);
    });

    document.addEventListener('keydown', keyboard);
    window.addEventListener('resize', function () { syncCanvasSize(); });
  }

  function init() {
    canvas = el('editor-canvas');
    stage = el('canvas-stage');
    fileInput = el('file-input');
    layerList = el('layer-list');
    if (!canvas || !stage || !fileInput || !layerList) return;
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    var lastName = window.PhotoStore.get('last-name', '');
    if (el('export-name') && lastName) el('export-name').value = lastName;
    syncCanvasSize();
    setTool('move');
    renderLayers();
    renderRecent();
    setupEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
