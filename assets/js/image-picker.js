/* 图片取色器：本地 FileReader + canvas + 中位切分取色 */
(function () {
  var drop = document.getElementById('dropzone');
  if (!drop) return;
  var input = document.getElementById('file-input');
  var result = document.getElementById('picker-result');
  var preview = document.getElementById('picker-preview');
  var swatchBox = document.getElementById('extracted-colors');
  var openBtn = document.getElementById('btn-open-generator');
  var copyBtn = document.getElementById('btn-copy-palette');
  var colors = [];

  function handleFile(file) {
    if (!file || !/^image\//.test(file.type)) {
      window.CoolToast('Please choose an image file');
      return;
    }
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var longest = Math.max(img.width, img.height) || 1;
        var scale = Math.min(1, 200 / longest);
        var w = Math.max(1, Math.round(img.width * scale));
        var h = Math.max(1, Math.round(img.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) { window.CoolToast('Canvas is not available in this browser'); return; }
        ctx.drawImage(img, 0, 0, w, h);
        var pixels;
        try { pixels = ctx.getImageData(0, 0, w, h).data; }
        catch (err) { window.CoolToast('Unable to read this image'); return; }
        colors = window.ColorKit.extractColors(pixels, 5);
        preview.src = e.target.result;
        preview.alt = 'Preview of the uploaded image';
        render();
        result.hidden = false;
        result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      };
      img.onerror = function () { window.CoolToast('Could not load this image'); };
      img.src = e.target.result;
    };
    reader.onerror = function () { window.CoolToast('Could not read this file'); };
    reader.readAsDataURL(file);
  }

  function render() {
    swatchBox.innerHTML = '';
    colors.forEach(function (hex) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = hex;
      b.style.border = 'none';
      b.style.width = '100%';
      b.title = 'Copy ' + hex;
      b.setAttribute('aria-label', 'Copy color ' + hex);
      b.innerHTML = '<span>' + hex + '</span>';
      b.addEventListener('click', function () { window.copyText(hex, 'Copied'); });
      swatchBox.appendChild(b);
    });
  }

  drop.addEventListener('click', function () { input.click(); });
  drop.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
  });
  input.addEventListener('change', function () {
    if (input.files && input.files[0]) handleFile(input.files[0]);
  });
  ['dragenter', 'dragover'].forEach(function (evt) {
    drop.addEventListener(evt, function (e) {
      e.preventDefault();
      e.stopPropagation();
      drop.classList.add('dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    drop.addEventListener(evt, function (e) {
      e.preventDefault();
      e.stopPropagation();
      drop.classList.remove('dragover');
    });
  });
  drop.addEventListener('drop', function (e) {
    var files = e.dataTransfer && e.dataTransfer.files;
    if (files && files[0]) handleFile(files[0]);
  });

  if (openBtn) {
    openBtn.addEventListener('click', function () {
      if (!colors.length) { window.CoolToast('Upload an image first'); return; }
      window.CoolStore.set('last-colors', colors.slice());
      window.location.href = '/index.html';
    });
  }
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!colors.length) { window.CoolToast('Upload an image first'); return; }
      window.copyText(colors.join(' '), 'Palette copied');
    });
  }
})();
