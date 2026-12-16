/* ==========================================================================
   app.js — shared runtime for every page.
   Handles: theme toggle, mobile nav, FAQ accordion, toasts, nav dropdowns,
   support bubble, scroll state and the year stamp.
   ========================================================================== */
(function () {
  "use strict";

  var THEME_KEY = (window.SITE_CONFIG && window.SITE_CONFIG.themeStorageKey) || "qrcode-theme";

  /* ---------------------------------------------------------- theme toggle */
  function initTheme() {
    var stored = null;
    try { stored = localStorage.getItem(THEME_KEY); } catch (e) { /* private mode */ }
    if (stored !== "dark" && stored !== "light") {
      try { stored = localStorage.getItem("qra-theme"); } catch (e) { /* legacy key fallback */ }
    }
    if (stored !== "dark" && stored !== "light") {
      stored = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.setAttribute("data-theme", stored);

    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-theme-toggle]");
      if (!btn) return;
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* ignore */ }
      btn.setAttribute("aria-label", next === "dark" ? "Light mode" : "Dark mode");
      window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: next } }));
    });
  }

  /* ----------------------------------------------------------- mobile nav */
  function initMobileNav() {
    var toggle = document.querySelector("[data-mobile-nav-toggle]");
    var panel = document.getElementById("mobile-nav");
    var scrim = document.querySelector("[data-nav-scrim]");
    if (!toggle || !panel) return;

    function setOpen(open) {
      panel.classList.toggle("is-open", open);
      if (scrim) scrim.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    }

    toggle.addEventListener("click", function () {
      setOpen(!panel.classList.contains("is-open"));
    });
    if (scrim) scrim.addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
    panel.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { setOpen(false); });
    });

    panel.querySelectorAll("[data-submenu-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sub = btn.nextElementSibling;
        if (!sub) return;
        var open = sub.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ------------------------------------------------------ desktop dropdown */
  function initDropdowns() {
    document.querySelectorAll("[data-dropdown-trigger]").forEach(function (trigger) {
      var wrap = trigger.closest(".nav-item");
      if (!wrap) return;
      trigger.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          var open = trigger.getAttribute("aria-expanded") === "true";
          trigger.setAttribute("aria-expanded", String(!open));
        }
      });
      trigger.addEventListener("click", function (e) {
        e.preventDefault();
        var open = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!open));
      });
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".nav-item")) {
        document.querySelectorAll("[data-dropdown-trigger][aria-expanded='true']").forEach(function (t) {
          t.setAttribute("aria-expanded", "false");
        });
      }
    });
  }

  /* ------------------------------------------------------- FAQ accordions */
  function initFaq() {
    document.querySelectorAll("[data-faq]").forEach(function (item) {
      var q = item.querySelector(".faq-q");
      if (!q) return;
      q.addEventListener("click", function () {
        var open = item.classList.toggle("is-open");
        q.setAttribute("aria-expanded", String(open));
      });
    });
  }

  /* ------------------------------------------------------------- support */
  function initSupport() {
    var bubble = document.querySelector("[data-support-toggle]");
    var panel = document.querySelector("[data-support-panel]");
    if (!bubble || !panel) return;
    bubble.addEventListener("click", function () {
      var open = panel.classList.toggle("is-open");
      bubble.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") panel.classList.remove("is-open");
    });
    var form = panel.querySelector("form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var input = form.querySelector("input");
        if (!input || !input.value.trim()) {
          toast("Please enter a message", "error");
          return;
        }
        toast("Message sent — we reply within one business day", "success");
        form.reset();
        panel.classList.remove("is-open");
      });
    }
  }

  /* --------------------------------------------------------------- toasts */
  function toastHost() {
    var host = document.querySelector(".toast-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "toast-host";
      host.setAttribute("role", "status");
      host.setAttribute("aria-live", "polite");
      document.body.appendChild(host);
    }
    return host;
  }

  window.toast = function (message, kind) {
    var host = toastHost();
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " is-" + kind : "");
    el.textContent = message;
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add("is-out");
      setTimeout(function () { el.remove(); }, 220);
    }, 2600);
  };

  /* --------------------------------------------------------- scroll state */
  function initScrollState() {
    var nav = document.querySelector(".nav-wrapper");
    if (!nav) return;
    function onScroll() {
      nav.classList.toggle("is-scrolled", window.scrollY > 8);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------ form copy */
  function initCopyButtons() {
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-copy]");
      if (!btn) return;
      var text = btn.getAttribute("data-copy");
      var done = function () {
        var old = btn.textContent;
        btn.textContent = "Copied!";
        window.toast("Copied to clipboard", "success");
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text, done); });
      } else {
        fallback(text, done);
      }
    });
    function fallback(text, done) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (err) { window.toast("Copy failed", "error"); }
      ta.remove();
    }
  }

  /* ---------------------------------------------------------- form copies */
  function initContactForms() {
    document.querySelectorAll("[data-demo-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = true;
        form.querySelectorAll("[required]").forEach(function (field) {
          var wrap = field.closest(".field");
          var err = wrap ? wrap.querySelector(".field-error") : null;
          var valid = field.type === "checkbox" ? field.checked : field.value.trim().length > 0;
          var emailOk = field.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value);
          var good = valid && emailOk;
          field.classList.toggle("is-error", !good);
          if (err) err.classList.toggle("is-visible", !good);
          if (!good && ok) { field.focus(); ok = false; }
        });
        if (!ok) { window.toast("Please fix the highlighted fields", "error"); return; }
        window.toast(form.getAttribute("data-demo-form") || "Submitted — this is a local demo, nothing was sent", "success");
        form.reset();
      });
      form.querySelectorAll("input, textarea, select").forEach(function (field) {
        field.addEventListener("input", function () {
          field.classList.remove("is-error");
          var wrap = field.closest(".field");
          var err = wrap ? wrap.querySelector(".field-error") : null;
          if (err) err.classList.remove("is-visible");
        });
      });
    });
  }

  /* --------------------------------------------------------- misc widgets */
  function initMisc() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });

    // tab groups
    document.querySelectorAll("[data-tabs]").forEach(function (group) {
      var tabs = group.querySelectorAll("[role='tab']");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (t) {
            t.classList.toggle("is-active", t === tab);
            t.setAttribute("aria-selected", String(t === tab));
          });
          var target = tab.getAttribute("data-tab");
          group.querySelectorAll("[role='tabpanel']").forEach(function (p) {
            p.hidden = p.getAttribute("data-panel") !== target;
          });
        });
      });
    });

    // FAQ / template filters
    document.querySelectorAll("[data-filter-group]").forEach(function (group) {
      var buttons = group.querySelectorAll("[data-filter]");
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          buttons.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
          var key = btn.getAttribute("data-filter");
          var scope = document.querySelector(group.getAttribute("data-filter-group"));
          if (!scope) return;
          scope.querySelectorAll("[data-cat]").forEach(function (card) {
            card.hidden = key !== "all" && card.getAttribute("data-cat") !== key;
          });
        });
      });
    });
  }

  /* ------------------------------------------------------------- bootstrap */
  function boot() {
    initTheme();
    initMobileNav();
    initDropdowns();
    initFaq();
    initSupport();
    initScrollState();
    initCopyButtons();
    initContactForms();
    initMisc();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
