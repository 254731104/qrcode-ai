/* Theme: auto / light / dark, persisted under tinypng-theme */
(function () {
  'use strict';
  var KEY = 'tinypng-theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function stored() {
    var v = null;
    try { v = localStorage.getItem(KEY); } catch (e) {}
    return v === 'light' || v === 'dark' || v === 'auto' ? v : 'auto';
  }
  function resolved(mode) {
    if (mode === 'dark') return 'dark';
    if (mode === 'light') return 'light';
    return mq && mq.matches ? 'dark' : 'light';
  }
  function apply(mode) {
    document.documentElement.setAttribute('data-theme', resolved(mode));
    var metas = document.querySelectorAll('meta[name="theme-color"]:not([media])');
    for (var i = 0; i < metas.length; i++) {
      metas[i].setAttribute('content', resolved(mode) === 'dark' ? '#0e1418' : '#ffffff');
    }
    updateButtons(mode);
  }
  function updateButtons(mode) {
    var next = mode === 'auto' ? 'light' : mode === 'light' ? 'dark' : 'auto';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.setAttribute('aria-label', 'Theme: ' + mode + '. Switch to ' + next);
      b.setAttribute('title', 'Theme: ' + mode + ' (click for ' + next + ')');
    });
  }
  function set(mode) {
    if (mode !== 'auto' && mode !== 'light' && mode !== 'dark') mode = 'auto';
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    apply(mode);
  }
  function toggle() {
    var cur = stored();
    set(cur === 'auto' ? 'light' : cur === 'light' ? 'dark' : 'auto');
    return stored();
  }

  apply(stored());
  window.TinyTheme = { get: stored, set: set, toggle: toggle, resolved: function () { return resolved(stored()); } };
  window.toggleTheme = toggle;
  if (mq) {
    var onChange = function () { if (stored() === 'auto') apply('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.addEventListener('click', toggle);
    });
    updateButtons(stored());
  });
})();
