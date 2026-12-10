/* 对比度检查：双向同步取色器与 HEX 输入，输出 WCAG 徽章 */
(function () {
  var fgColor = document.getElementById('fg-color');
  if (!fgColor) return;
  var bgColor = document.getElementById('bg-color');
  var fgHex = document.getElementById('fg-hex');
  var bgHex = document.getElementById('bg-hex');
  var ratioNumber = document.getElementById('ratio-number');
  var wcagList = document.getElementById('wcag-list');
  var preview = document.getElementById('preview-box');

  function normalize(value, fallback) {
    if (typeof value !== 'string') return fallback;
    var v = value.trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(v)) {
      v = v.split('').map(function (c) { return c + c; }).join('');
    }
    if (!/^[0-9a-f]{6}$/i.test(v)) return fallback;
    return '#' + v.toUpperCase();
  }

  function badge(label, target, ratio) {
    var pass = ratio >= target;
    var row = document.createElement('div');
    row.className = 'wcag-row';
    var name = document.createElement('span');
    name.textContent = label + ' · ' + target.toFixed(1) + ':1';
    var pill = document.createElement('span');
    pill.className = 'badge ' + (pass ? 'badge-success' : 'badge-danger');
    pill.textContent = pass ? 'Pass' : 'Fail';
    row.appendChild(name);
    row.appendChild(pill);
    return row;
  }

  function update() {
    var fg = normalize(fgHex.value, normalize(fgColor.value, '#1A1A1E'));
    var bg = normalize(bgHex.value, normalize(bgColor.value, '#FFFFFF'));
    fgColor.value = fg;
    bgColor.value = bg;
    fgHex.value = fg;
    bgHex.value = bg;
    var ratio = window.ColorKit.contrast(fg, bg);
    ratioNumber.innerHTML = ratio.toFixed(2) + '<span style="font-size:.4em">:1</span>';
    ratioNumber.style.color = ratio >= 4.5 ? 'var(--success)' : 'var(--danger)';
    wcagList.innerHTML = '';
    wcagList.appendChild(badge('AA normal text', 4.5, ratio));
    wcagList.appendChild(badge('AA large text', 3, ratio));
    wcagList.appendChild(badge('AAA normal text', 7, ratio));
    wcagList.appendChild(badge('AAA large text', 4.5, ratio));
    preview.style.background = bg;
    preview.style.color = fg;
  }

  function bind(input, picker) {
    picker.addEventListener('input', function () { input.value = picker.value.toUpperCase(); update(); });
    input.addEventListener('input', function () {
      var value = normalize(input.value, null);
      if (value) { picker.value = value; update(); }
    });
    input.addEventListener('blur', update);
  }
  bind(fgHex, fgColor);
  bind(bgHex, bgColor);

  document.getElementById('btn-swap').addEventListener('click', function () {
    var a = fgHex.value;
    fgHex.value = bgHex.value;
    bgHex.value = a;
    update();
  });
  document.getElementById('btn-copy-ratio').addEventListener('click', function () {
    var ratio = window.ColorKit.contrast(fgColor.value, bgColor.value);
    window.copyText(fgHex.value + ' on ' + bgHex.value + ' = ' + ratio.toFixed(2) + ':1', 'Result copied');
  });
  document.querySelectorAll('#presets [data-fg]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      fgHex.value = btn.getAttribute('data-fg');
      bgHex.value = btn.getAttribute('data-bg');
      update();
    });
  });

  update();
})();
