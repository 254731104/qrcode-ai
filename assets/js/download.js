/* Single-image download + dependency-free store-only ZIP writer with CRC32. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TinyDownloads = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function safeName(name) {
    return String(name || 'image').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'image';
  }
  function outputName(name, mime) {
    var base = safeName(name).replace(/\.[a-zA-Z0-9]+$/, '');
    var ext = mime === 'image/jpeg' ? '.jpg' : mime === 'image/webp' ? '.webp' : '.png';
    return base + '-min' + ext;
  }

  /* Store-only ZIP: local headers + central directory + end record. */
  function createZip(files) {
    var encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    if (!encoder) throw new Error('TextEncoder unavailable');
    var parts = [], central = [], offset = 0;
    files.forEach(function (f) {
      var nameBytes = encoder.encode(safeName(f.name));
      var data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
      var crc = crc32(data);
      var local = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true); dv.setUint16(6, 0, true); dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true); dv.setUint16(12, 0, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true); dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      parts.push(local, data);

      var cd = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true); cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true); cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += local.length + data.length;
    });
    var cdSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true); ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return concat(parts.concat(central, [end]));
  }

  function concat(arrays) {
    var total = arrays.reduce(function (a, x) { return a + x.length; }, 0);
    var out = new Uint8Array(total), p = 0;
    arrays.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  function clickAnchor(url, filename) {
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }

  function single(item) {
    if (!item || !item.result || !item.resultUrl) return;
    clickAnchor(item.resultUrl, outputName(item.name, item.result.mime));
  }

  async function all(items) {
    var list = (items || []).filter(function (x) { return x.status === 'done' && x.result; });
    if (!list.length) return;
    var pref = window.TinyStore ? window.TinyStore.get('download-pref', { mode: 'zip' }) : { mode: 'zip' };
    if (pref && pref.mode === 'sequential') { sequential(list); return; }
    try {
      var files = [];
      for (var i = 0; i < list.length; i++) {
        var buf = await list[i].result.blob.arrayBuffer();
        files.push({ name: outputName(list[i].name, list[i].result.mime), data: new Uint8Array(buf) });
      }
      var zip = createZip(files);
      var url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
      clickAnchor(url, 'tinypng-tool-images.zip');
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      if (window.TinyToast) window.TinyToast('ZIP downloaded with ' + files.length + ' compressed images');
    } catch (e) {
      sequential(list);
      if (window.TinyToast) window.TinyToast('ZIP unavailable — downloading images one by one. Allow multiple downloads if asked.');
    }
  }
  function sequential(list) {
    list.forEach(function (it, i) {
      setTimeout(function () { single(it); }, i * 300);
    });
  }

  function setMode(mode) {
    if (!window.TinyStore) return;
    window.TinyStore.set('download-pref', { mode: mode === 'sequential' ? 'sequential' : 'zip', autoDownload: false });
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      document.querySelectorAll('[data-download-mode]').forEach(function (b) {
        b.addEventListener('click', function () {
          setMode(b.dataset.downloadMode);
          if (window.TinyToast) window.TinyToast('Download mode: ' + b.dataset.downloadMode);
        });
      });
    });
  }

  return { crc32: crc32, safeName: safeName, outputName: outputName, createZip: createZip, single: single, all: all, setMode: setMode };
});
