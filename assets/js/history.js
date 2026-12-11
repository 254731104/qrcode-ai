/* Compression history: metadata only (never image blobs or data URLs). */
(function () {
  'use strict';
  var KEY = 'history';
  var MAX = 30;

  function all() {
    var v = window.TinyStore ? window.TinyStore.get(KEY, []) : [];
    return Array.isArray(v) ? v : [];
  }
  function add(meta) {
    var list = all();
    list.unshift(meta || {});
    while (list.length > MAX) list.pop();
    while (list.length && JSON.stringify(list).length > 40000) list.pop();
    if (window.TinyStore) window.TinyStore.set(KEY, list);
    render();
  }
  function clear() {
    if (window.TinyStore) window.TinyStore.set(KEY, []);
    render();
    if (window.TinyToast) window.TinyToast('Compression history cleared');
  }
  function row(meta) {
    var r = document.createElement('div');
    r.className = 'history-row';
    var name = document.createElement('span');
    name.textContent = meta.name || 'image';
    name.title = name.textContent;
    var savings = document.createElement('span');
    savings.className = 'saving-pill' + (meta.saving ? '' : ' nogain');
    savings.textContent = (meta.saving ? '−' + meta.saving + '%' : '0%');
    var size = document.createElement('span');
    size.className = 'mono';
    var fmt = window.TinyCompressor ? window.TinyCompressor.formatBytes : function (n) { return n + ' B'; };
    var when = new Date(meta.createdAt || Date.now());
    size.textContent = fmt(meta.originalSize || 0) + ' → ' + fmt(meta.compressedSize || 0) + ' · ' + when.toLocaleDateString('en-US');
    r.appendChild(name); r.appendChild(size); r.appendChild(savings);
    return r;
  }
  function render() {
    var listEl = document.getElementById('history-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    var rows = all().slice(0, 10);
    rows.forEach(function (m) { listEl.appendChild(row(m)); });
    var empty = document.getElementById('history-empty');
    if (empty) empty.hidden = rows.length > 0;
  }
  document.addEventListener('DOMContentLoaded', function () {
    render();
    var b = document.getElementById('btn-clear-history');
    if (b) b.addEventListener('click', clear);
  });
  window.TinyHistory = { add: add, all: all, clear: clear, render: render };
})();
