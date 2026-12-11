/* Theme toggle - primary key invoice-theme, mirrored key invoicegen-theme */
(function () {
  var KEY = 'invoice-theme';
  var LEGACY_KEY = 'invoicegen-theme';
  function apply(t) {
    document.documentElement.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0e0e12' : '#ffffff');
  }
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (stored !== 'dark' && stored !== 'light') {
    try { stored = localStorage.getItem(LEGACY_KEY); } catch (e) {}
  }
  if (stored !== 'dark' && stored !== 'light') {
    stored = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  apply(stored);
  window.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem(KEY, next); localStorage.setItem(LEGACY_KEY, next); } catch (e) {}
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', window.toggleTheme);
    });
  });
})();
