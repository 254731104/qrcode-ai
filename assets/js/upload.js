/* Drag & drop / click-to-upload with MIME and size validation. */
(function () {
  'use strict';
  var ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

  function limits() {
    var pro = window.TinyPro && window.TinyPro.isOn();
    return { files: pro ? 100 : 20, bytes: pro ? 20 * 1024 * 1024 : 5 * 1024 * 1024 };
  }

  function handle(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length || !window.TinyQueue) return;
    var cap = limits();
    var accepted = [];
    var reasons = [];
    files.forEach(function (f) {
      if (ACCEPTED.indexOf(f.type) === -1) {
        reasons.push(f.name + ': unsupported format. Use PNG, JPG or WebP.');
      } else if (f.size > cap.bytes) {
        reasons.push(f.name + ': exceeds the ' + Math.round(cap.bytes / 1024 / 1024) + ' MB per-image limit.');
      } else {
        accepted.push(f);
      }
    });
    if (accepted.length) window.TinyQueue.addFiles(accepted);
    if (reasons.length) window.TinyQueue.showWall(reasons.join(' '));
  }

  document.addEventListener('DOMContentLoaded', function () {
    var zone = document.getElementById('dropzone');
    var input = document.getElementById('file-input');
    if (!zone || !input) return;

    zone.addEventListener('click', function () { input.click(); });
    zone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    input.addEventListener('change', function () {
      handle(input.files);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (evt) {
      zone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); zone.classList.add('dragover'); });
    });
    ['dragleave', 'drop'].forEach(function (evt) {
      zone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); zone.classList.remove('dragover'); });
    });
    zone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files) handle(e.dataTransfer.files);
    });
    document.addEventListener('dragover', function (e) { e.preventDefault(); });
    document.addEventListener('drop', function (e) { e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'u' || e.key === 'U')) { e.preventDefault(); input.click(); }
      else if (e.key === '/' && !typing) { e.preventDefault(); input.click(); }
    });

    window.TinyUpload = { handle: handle, limits: limits };
  });
})();
