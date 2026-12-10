/* Home palette generator */
(function () {
  var strip = document.getElementById('palette-strip');
  if (!strip) return;
  var CK = window.ColorKit, S = window.CoolStore;
  var fmt = S.get('format', 'hex');
  var harmony = S.get('harmony', 'analogous');
  var locked = [false, false, false, false, false];
  var colors = S.get('last-colors', null) || CK.generatePalette(harmony);

  var lockIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>';
  var openIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 019.9-1"/></svg>';

  function render() {
    strip.innerHTML = '';
    colors.forEach(function (hex, i) {
      var card = document.createElement('div');
      card.className = 'color-card';
      card.style.background = hex;
      card.setAttribute('data-index', i);
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', 'Color ' + (i + 1) + ' ' + hex + '. Click to copy, press L to lock.');
      var value = CK.format(hex, fmt);
      card.innerHTML =
        '<button class="lock-btn' + (locked[i] ? ' locked' : '') + '" data-lock="' + i + '" aria-label="Toggle lock">' + (locked[i] ? lockIcon : openIcon) + '</button>' +
        '<div class="copy-flash">Copied!</div>' +
        '<div class="card-value">' + value + '</div>' +
        '<div class="card-format">' + (fmt === 'hex' ? 'HEX' : fmt === 'rgb' ? 'RGB' : 'HSL') + '</div>';
      strip.appendChild(card);
    });
  }

  function generate() {
    var allLocked = locked.every(function (x) { return x; });
    if (allLocked) { window.CoolToast('All colors locked'); return; }
    var fresh = CK.generatePalette(harmony);
    colors = colors.map(function (c, i) { return locked[i] ? c : fresh[i]; });
    S.set('last-colors', colors);
    pushHistory(colors.slice());
    render();
  }

  function pushHistory(cols) {
    var h = S.get('history', []);
    h.unshift({ colors: cols, createdAt: Date.now() });
    S.set('history', h.slice(0, 30));
  }

  strip.addEventListener('click', function (e) {
    var lockBtn = e.target.closest('[data-lock]');
    if (lockBtn) {
      e.stopPropagation();
      var idx = +lockBtn.getAttribute('data-lock');
      locked[idx] = !locked[idx];
      render();
      return;
    }
    var card = e.target.closest('.color-card');
    if (card) {
      var i = +card.getAttribute('data-index');
      window.copyText(colors[i], 'Copied');
      var flash = card.querySelector('.copy-flash');
      flash.classList.add('show');
      setTimeout(function () { flash.classList.remove('show'); }, 700);
    }
  });

  strip.addEventListener('keydown', function (e) {
    var card = e.target.closest('.color-card');
    if (!card) return;
    var i = +card.getAttribute('data-index');
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.copyText(colors[i], 'Copied'); }
    if (e.key.toLowerCase() === 'l') { locked[i] = !locked[i]; render(); }
  });

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') { e.preventDefault(); generate(); }
    if (e.key.toLowerCase() === 'c') { window.copyText(colors.map(function (c) { return CK.format(c, fmt); }).join(' '), 'Copied all'); }
    if (/^[1-5]$/.test(e.key)) { var i = +e.key - 1; locked[i] = !locked[i]; render(); }
  });

  document.getElementById('btn-generate').addEventListener('click', generate);
  document.getElementById('btn-copy-all').addEventListener('click', function () {
    var css = ':root {\n' + colors.map(function (c, i) { return '  --color-' + (i + 1) + ': ' + c + ';'; }).join('\n') + '\n}';
    window.copyText(css, 'CSS copied');
  });
  document.getElementById('btn-save').addEventListener('click', function () {
    var saved = S.get('saved', []);
    if (saved.length >= 10) { window.CoolToast('Free plan: 10 palettes max'); return; }
    saved.unshift({ id: Date.now(), colors: colors.slice(), name: 'Palette ' + (saved.length + 1), createdAt: Date.now() });
    S.set('saved', saved);
    window.CoolToast('Palette saved');
  });

  document.querySelectorAll('[data-format]').forEach(function (b) {
    if (b.getAttribute('data-format') === fmt) b.classList.add('active');
    b.addEventListener('click', function () {
      fmt = b.getAttribute('data-format');
      S.set('format', fmt);
      document.querySelectorAll('[data-format]').forEach(function (x) { x.classList.toggle('active', x === b); });
      render();
    });
  });

  var harmonySel = document.getElementById('harmony-select');
  if (harmonySel) {
    harmonySel.value = harmony;
    harmonySel.addEventListener('change', function () {
      harmony = harmonySel.value;
      S.set('harmony', harmony);
      locked = [false, false, false, false, false];
      generate();
    });
  }

  render();
})();
