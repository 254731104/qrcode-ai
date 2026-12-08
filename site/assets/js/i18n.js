/* ============================================================================
 * i18n.js —零依赖多语种引擎
 *
 * 文案表外置到 site/assets/i18n/<locale>.js（每个文件把自己注册进
 * window.__I18N__）。之所以用 .js 而不是 .json：站点的部署形态允许直接用
 * file:// 打开，而 fetch('*.json') 在 file:// 下会被 CORS 拦掉。用 .js 注册
 * 表既能保持文案与逻辑分离，又不需要服务端。
 *
 * 用法（HTML）：
 *   <h1 data-i18n="home.hero.title">…</h1>
 *   <input data-i18n-attr="placeholder:console.qr.placeholder">
 *   <img data-i18n-attr="alt:home.hero.imageAlt,title:home.hero.imageAlt">
 *   <div data-i18n-switcher></div>            <!-- 语言切换器挂载点 -->
 *
 * API：
 *   I18N.t(key, vars)      取值，缺失时回退 en-US，再缺失返回 key
 *   I18N.locale()          当前语种
 *   I18N.setLocale(code)   切换 + 持久化 + 更新 <html lang>/dir
 *   I18N.locales           可用语种清单 [{code,label,dir}]
 *   I18N.apply(root)       重刷某个子树的文案
 *   I18N.ready             Promise，所有已注入语种注册完成后 resolve
 * ==========================================================================*/
(function (global) {
  "use strict";

  var STORE_KEY = "qra.locale";
  var DEFAULT = "en-US";

  /* code, label(本地语言自称), english, dir */
  var LOCALES = [
    { code: "en-US", label: "English", english: "English", dir: "ltr" },
    { code: "zh-CN", label: "简体中文", english: "Simplified Chinese", dir: "ltr" },
    { code: "es", label: "Español", english: "Spanish", dir: "ltr" },
    { code: "ar", label: "العربية", english: "Arabic", dir: "rtl" },
    { code: "fr", label: "Français", english: "French", dir: "ltr" },
    { code: "hi", label: "हिन्दी", english: "Hindi", dir: "ltr" }
  ];

  var registry = (global.__I18N__ = global.__I18N__ || {});
  var current = DEFAULT;

  /* Base URL of the locale files, derived from this script's own src so it
     also works from pages in subdirectories (legal/, dashboard …). */
  var me = document.currentScript ||
    (function () { var s = document.getElementsByTagName("script"); return s[s.length - 1]; })();
  var LOCALE_BASE = ((me && me.src) ? me.src : "assets/js/i18n.js").replace(/js\/i18n\.js.*$/, "") + "i18n/";

  var loading = {};
  function loadLocale(code) {
    if (registry[code]) return Promise.resolve(code);
    if (loading[code]) return loading[code];
    loading[code] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = LOCALE_BASE + code + ".js";
      s.async = true;
      s.onload = function () { resolve(registry[code] ? code : reject(new Error("empty table: " + code))); };
      s.onerror = function () { reject(new Error("cannot load locale: " + code)); };
      document.head.appendChild(s);
    });
    return loading[code];
  }

  function has(code) { return !!registry[code]; }
  /* Every declared locale is selectable — its table is fetched on demand. */
  function available() { return LOCALES; }
  function known(code) {
    var c = String(code || "");
    if (find(c)) return c;
    var bare = c.split("-")[0];
    if (find(bare)) return bare;
    return null;
  }
  function find(code) {
    for (var i = 0; i < LOCALES.length; i++) if (LOCALES[i].code === code) return LOCALES[i];
    return null;
  }

  /* ------------------------------------------------------------- lookup -- */
  function lookup(code, key) {
    var table = registry[code];
    if (!table) return null;
    if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    // dotted walk as a fallback for nested tables
    var parts = key.split(".");
    var node = table;
    for (var i = 0; i < parts.length; i++) {
      if (node == null || typeof node !== "object") return null;
      node = node[parts[i]];
    }
    return typeof node === "string" ? node : null;
  }

  function t(key, vars) {
    var s = lookup(current, key);
    if (s == null && current !== DEFAULT) s = lookup(DEFAULT, key);
    if (s == null) return key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split("{" + k + "}").join(String(vars[k]));
      });
    }
    // The brand name lives in site-config.js so it is set once, not per
    // dictionary. Dictionaries carry the __BRAND__ marker instead.
    if (s.indexOf("__BRAND__") >= 0) {
      var brand = (window.SITE_CONFIG && window.SITE_CONFIG.brandName) || "";
      s = s.split("__BRAND__").join(brand);
    }
    return s;
  }

  /* --------------------------------------------------------------- apply -- */
  function applyAttr(el, spec) {
    spec.split(",").forEach(function (pair) {
      var bits = pair.split(":");
      if (bits.length !== 2) return;
      var attr = bits[0].trim();
      var key = bits[1].trim();
      el.setAttribute(attr, t(key));
    });
  }

  function apply(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = t(nodes[i].getAttribute("data-i18n"));
    }
    var attrNodes = scope.querySelectorAll("[data-i18n-attr]");
    for (i = 0; i < attrNodes.length; i++) {
      applyAttr(attrNodes[i], attrNodes[i].getAttribute("data-i18n-attr"));
    }
    var htmlNodes = scope.querySelectorAll("[data-i18n-html]");
    for (i = 0; i < htmlNodes.length; i++) {
      htmlNodes[i].innerHTML = t(htmlNodes[i].getAttribute("data-i18n-html"));
    }
    document.title = document.documentElement.getAttribute("data-i18n-title")
      ? t(document.documentElement.getAttribute("data-i18n-title"))
      : document.title;
  }

  /* ------------------------------------------------------------- hreflang */
  /* NOTE: hreflang is emitted statically by the build scripts (see
     build_pages.py head()). Injecting it at runtime created one URL per
     ?lang= parameter, which crawlers read as duplicate content and which
     cannot be crawled at all. This function now only REMOVES any stale
     runtime-injected links left in a cached page. */
  function setAlternates() {
    var existing = document.querySelectorAll('link[rel="alternate"][data-i18n-hreflang]');
    for (var i = 0; i < existing.length; i++) existing[i].remove();
  }

  /* ------------------------------------------------------------- switcher */
  function buildSwitcher() {
    var hosts = document.querySelectorAll("[data-i18n-switcher]");
    for (var h = 0; h < hosts.length; h++) {
      (function (host) {
        if (host.getAttribute("data-i18n-built") === "1") return;
        host.setAttribute("data-i18n-built", "1");
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lang-btn";
        btn.setAttribute("aria-haspopup", "listbox");
        btn.setAttribute("aria-expanded", "false");
        var menu = document.createElement("div");
        menu.className = "lang-menu";
        menu.setAttribute("role", "listbox");
        menu.hidden = true;

        function render() {
          var l = find(current) || find(DEFAULT);
          btn.innerHTML = '<span class="lang-globe" aria-hidden="true">🌐</span>' +
            '<span class="lang-code">' + l.label + "</span>";
          btn.setAttribute("aria-label", t("common.language"));
          menu.innerHTML = available().map(function (x) {
            return '<button type="button" role="option" class="lang-item' +
              (x.code === current ? " is-active" : "") + '" data-locale="' + x.code +
              '" lang="' + x.code + '" dir="' + x.dir + '">' + x.label + "</button>";
          }).join("");
          Array.prototype.forEach.call(menu.querySelectorAll("[data-locale]"), function (b) {
            b.addEventListener("click", function () {
              setLocale(b.getAttribute("data-locale"));
              menu.hidden = true;
              btn.setAttribute("aria-expanded", "false");
            });
          });
        }

        btn.addEventListener("click", function (e) {
          e.stopPropagation();
          menu.hidden = !menu.hidden;
          btn.setAttribute("aria-expanded", String(!menu.hidden));
        });
        document.addEventListener("click", function () {
          menu.hidden = true;
          btn.setAttribute("aria-expanded", "false");
        });

        host.appendChild(btn);
        host.appendChild(menu);
        render();
        host.__i18nRender = render;
      })(hosts[h]);
    }
  }

  /* -------------------------------------------------------------- locale -- */
  /* Paint everything that depends on the active table. Separate from the
     switch itself because the table may still be in flight. */
  function paintAll(opts) {
    apply(document);
    setAlternates();
    var hosts = document.querySelectorAll("[data-i18n-switcher]");
    for (var i = 0; i < hosts.length; i++) {
      if (typeof hosts[i].__i18nRender === "function") hosts[i].__i18nRender();
    }
    if (!opts.silent) {
      try {
        global.dispatchEvent(new CustomEvent("i18n:change", { detail: { locale: current } }));
      } catch (e) { /* older browsers */ }
    }
  }

  function setLocale(code, opts) {
    opts = opts || {};
    var wanted = String(code || "");
    if (!has(wanted)) {
      var bare = wanted.split("-")[0];               // es-MX -> es
      if (bare !== wanted && has(bare)) wanted = bare;
    }
    current = wanted;
    var l = find(wanted) || find(DEFAULT);
    document.documentElement.setAttribute("lang", wanted);
    document.documentElement.setAttribute("dir", l.dir);
    try { localStorage.setItem(STORE_KEY, wanted); } catch (e) { /* private mode */ }

    if (has(wanted)) {
      paintAll(opts);
    } else {
      loadLocale(wanted).then(function () {
        if (current === wanted) paintAll(opts);
      }, function () {
        // fall back to the baseline rather than leaving the page untranslated
        if (current === wanted) {
          current = DEFAULT;
          document.documentElement.setAttribute("lang", DEFAULT);
          document.documentElement.setAttribute("dir", "ltr");
          loadLocale(DEFAULT).then(function () { paintAll(opts); }, function () {});
        }
      });
    }
    return current;
  }

  function detect() {
    var q = null;
    try {
      q = new URLSearchParams(location.search).get("lang");
    } catch (e) { /* ignore */ }
    if (q && known(q)) return known(q);
    var stored = null;
    try { stored = localStorage.getItem(STORE_KEY); } catch (e) { /* ignore */ }
    if (stored && known(stored)) return known(stored);
    var nav = (navigator.language || navigator.userLanguage || "");
    if (known(nav)) return known(nav);
    return DEFAULT;
  }

  /* ------------------------------------------------------- rail switcher -- */
  function initRailSwitch() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-i18n-switch]");
      if (!btn) return;
      var availableCodes = LOCALES.map(function (l) { return l.code; });
      var i = availableCodes.indexOf(current);
      var next = availableCodes[(i + 1) % availableCodes.length];
      if (!next) return;
      setLocale(next);
      var l = find(next) || find(DEFAULT);
      // 用两字符语言代码替代国旗，避免依赖 emoji 字体。
      btn.textContent = next.split("-")[0].toUpperCase().slice(0, 2);
      btn.setAttribute("title", l ? l.english : next);
      btn.setAttribute("aria-label", "Language: " + next);
    });
  }

  /* ---------------------------------------------------------------- boot -- */
  function boot() {
    buildSwitcher();
    initRailSwitch();
    setLocale(detect(), { silent: true });
  }

  global.I18N = {
    LOCALES: LOCALES,
    DEFAULT: DEFAULT,
    t: t,
    apply: apply,
    setLocale: setLocale,
    locale: function () { return current; },
    locales: available,
    has: has,
    load: loadLocale,
    table: function (code) { return registry[code] || null; },
    keys: function (code) { return Object.keys(registry[code] || {}); },
    dir: function () { return (find(current) || find(DEFAULT)).dir; },
    boot: boot
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
