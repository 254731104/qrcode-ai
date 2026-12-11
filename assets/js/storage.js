/* Namespaced localStorage wrapper, toast helper, copy helper and local Pro demo switch */
(function () {
  'use strict';
  var PREFIX = 'tinypng-';
  var memory = {};

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    }
  }
  function set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {}
  }
  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(PREFIX + key); } catch (e) {}
  }
  window.TinyStore = { get: get, set: set, remove: remove, prefix: PREFIX };

  window.TinyToast = (function () {
    var el;
    return function (msg) {
      if (!el) { el = document.querySelector('.toast'); }
      if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
    };
  })();

  window.copyText = function (text, label) {
    function done() { window.TinyToast((label || 'Copied') + ': ' + text); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.TinyToast('Copy is unavailable in this browser'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
  };

  window.TinyPro = (function () {
    function isOn() { return get('pro-demo', 'off') === 'on'; }
    function setOn(on) {
      set('pro-demo', on ? 'on' : 'off');
      sync();
      try { document.dispatchEvent(new CustomEvent('tinypng:prochange', { detail: { on: !!on } })); } catch (e) {}
    }
    function toggle() { setOn(!isOn()); return isOn(); }
    function sync() {
      var on = isOn();
      document.querySelectorAll('[data-pro-state]').forEach(function (el) {
        el.textContent = on ? 'Pro demo is ON' : 'Pro demo is off';
        el.setAttribute('data-on', on ? 'true' : 'false');
      });
      document.querySelectorAll('[data-pro-toggle]').forEach(function (b) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        var onLabel = b.getAttribute('data-label-on');
        var offLabel = b.getAttribute('data-label-off');
        if (onLabel && offLabel) b.textContent = on ? onLabel : offLabel;
      });
      document.querySelectorAll('.pro-highlight').forEach(function (el) { el.style.display = on ? '' : 'none'; });
    }
    document.addEventListener('DOMContentLoaded', function () {
      sync();
      document.querySelectorAll('[data-pro-toggle]').forEach(function (b) {
        b.addEventListener('click', function () {
          var on = toggle();
          window.TinyToast(on ? 'Pro demo enabled — larger local limits are active' : 'Pro demo disabled — free limits are active');
        });
      });
    });
    return { isOn: isOn, setOn: setOn, toggle: toggle };
  })();
})();
