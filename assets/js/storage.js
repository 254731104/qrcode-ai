/* Local storage wrapper - prefix invoice-, mirrored to invoicegen- for spec compatibility */
(function () {
  var PREFIX = 'invoice-';
  var LEGACY_PREFIX = 'invoicegen-';
  var memory = {};
  function readKey(key) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      if (v !== null) return v;
      var old = localStorage.getItem(LEGACY_PREFIX + key);
      return old;
    } catch (e) { return null; }
  }
  function get(key, fallback) {
    var v = readKey(key);
    if (v === null) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    }
    try { return JSON.parse(v); } catch (e) { return fallback; }
  }
  function set(key, value) {
    memory[key] = value;
    var serialized;
    try { serialized = JSON.stringify(value); } catch (e) { return; }
    try { localStorage.setItem(PREFIX + key, serialized); } catch (e) {}
    try { localStorage.setItem(LEGACY_PREFIX + key, serialized); } catch (e) {}
  }
  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(PREFIX + key); localStorage.removeItem(LEGACY_PREFIX + key); } catch (e) {}
  }
  window.InvoiceStore = { get: get, set: set, remove: remove, prefix: PREFIX };

  window.InvoiceToast = (function () {
    var el;
    return function (msg) {
      if (!el) { el = document.querySelector('.toast'); }
      if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
    };
  })();

  window.copyText = function (text, label) {
    function done() { window.InvoiceToast((label || 'Copied') + ': ' + text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  };
})();
