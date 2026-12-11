/* localStorage wrapper with memory fallback - prefix removebg- */
(function () {
  var PREFIX = 'removebg-';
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

  /* 当日次数：免费 3 张/天，跨日自动重置 */
  function today() {
    try { return new Date().toISOString().slice(0, 10); } catch (e) { return ''; }
  }
  function usage() {
    var u = get('usage', null);
    if (!u || u.date !== today() || typeof u.count !== 'number') {
      u = { date: today(), count: 0 };
      set('usage', u);
    }
    return u;
  }
  function isPro() { return get('pro-demo', 'inactive') === 'active'; }
  function canProcess() { return isPro() || usage().count < 3; }
  function remaining() { return isPro() ? Infinity : Math.max(0, 3 - usage().count); }
  function recordProcess() {
    var u = usage();
    u.count = Math.min(3, u.count + 1);
    set('usage', u);
    return u;
  }

  /* 处理历史：仅元数据 + 缩略图，最多 20 条 */
  function history() {
    var h = get('history', []);
    return Array.isArray(h) ? h : [];
  }
  function addHistory(entry) {
    var h = history();
    h.unshift(entry);
    set('history', h.slice(0, 20));
  }
  function clearHistory() { set('history', []); }

  window.RemoveBgStore = {
    get: get, set: set, remove: remove,
    usage: usage, canProcess: canProcess, remaining: remaining,
    recordProcess: recordProcess, isPro: isPro,
    history: history, addHistory: addHistory, clearHistory: clearHistory,
    setPro: function (active) { set('pro-demo', active ? 'active' : 'inactive'); }
  };

  window.RemoveBgToast = (function () {
    var el;
    return function (msg) {
      if (!el) { el = document.querySelector('.toast'); }
      if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
    };
  })();

  window.copyText = function (text, label) {
    function done() { window.RemoveBgToast((label || 'Copied') + ': ' + text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.RemoveBgToast('Copy was blocked by the browser'); }
      document.body.removeChild(ta);
    }
  };
})();
