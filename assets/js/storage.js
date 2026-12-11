(function () {
  var PREFIX = 'photopea-';
  var memory = {};
  function quotaSafeSet(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      // 配额溢出时，最近项目丢弃最早一条后重试一次。
      if (key === 'recent' && Array.isArray(value) && value.length > 1) {
        try {
          localStorage.setItem(PREFIX + key, JSON.stringify(value.slice(0, -1)));
          return true;
        } catch (e2) {}
      }
      return false;
    }
  }
  function get(key, fallback) {
    try {
      var raw = localStorage.getItem(PREFIX + key);
      if (raw === null) {
        return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
      }
      return JSON.parse(raw);
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    }
  }
  function set(key, value) {
    memory[key] = value;
    quotaSafeSet(key, value);
  }
  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(PREFIX + key); } catch (e) {}
  }
  window.PhotoStore = { get: get, set: set, remove: remove };

  window.PhotoToast = (function () {
    var el;
    return function (msg) {
      if (!el) {
        el = document.createElement('div');
        el.className = 'toast';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, 2000);
    };
  })();

  window.copyText = function (text, label) {
    function done() { window.PhotoToast((label || 'Copied') + ': ' + text); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
  };
})();
