(function () {
  var KEY = 'photopea-theme';
  function apply(t) {
    document.documentElement.setAttribute('data-theme', t);
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length) metas[metas.length - 1].setAttribute('content', t === 'dark' ? '#0e0e12' : '#ffffff');
  }
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (stored !== 'dark' && stored !== 'light') {
    // 专业图片编辑器默认深色，尊重系统浅色偏好以外的显式选择。
    stored = 'dark';
  }
  apply(stored);
  window.toggleTheme = function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var next = cur === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem(KEY, next); } catch (e) {}
  };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', window.toggleTheme);
    });
  });
})();
