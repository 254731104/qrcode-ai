/* ==========================================================================
   tools.js — interactive builders on the tool pages (UTM, deep link,
   contextual routing, app download link, custom domain, shortener, team
   workspaces). Everything runs locally; links are composed in the browser and
   optionally rendered into a QR code by qr-core.js.
   ========================================================================== */
(function () {
  "use strict";

  var BRIDGE = "https://qr.example.com/go";

  function $(id) { return document.getElementById(id); }

  /* --------------------------------------------------- copy-to-clipboard glue */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-copy-target]");
    if (!btn) return;
    var input = $(btn.getAttribute("data-copy-target"));
    if (!input) return;
    var text = input.value;
    if (!text) { window.toast("Nothing to copy yet", "error"); return; }
    var done = function () { window.toast("Copied to clipboard", "success"); };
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

  /* ------------------------------------------------ preview a link as a code */
  function attachQrPreview(buttonId, getUrl) {
    var btn = $(buttonId);
    if (!btn) return;
    btn.addEventListener("click", function () {
      var url = getUrl();
      if (!url) { window.toast("Fill in the required fields first", "error"); return; }
      try {
        var qr = window.QRCodeCore.create(url, { ecLevel: "M" });
        var canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        var ctx = canvas.getContext("2d");
        var total = qr.size + 8;
        window.QRCodeCore.render(ctx, qr, {
          moduleSize: 512 / total,
          margin: 4,
          foreground: "#111111",
          background: "#ffffff",
          dotShape: "rounded",
          eyeShape: "rounded"
        });
        canvas.toBlob(function (blob) {
          var a = document.createElement("a");
          var href = URL.createObjectURL(blob);
          a.href = href;
          a.download = "qr-short-link.png";
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(href); }, 2000);
          window.toast("QR code for this link downloaded", "success");
        }, "image/png");
      } catch (err) {
        window.toast("Could not encode that link: " + err.message, "error");
      }
    });
  }

  /* -------------------------------------------------------------- UTM builder */
  function initUtm() {
    var build = $("uBuild");
    if (!build) return;
    var params = [
      ["uSource", "utm_source"],
      ["uMedium", "utm_medium"],
      ["uCampaign", "utm_campaign"],
      ["uTerm", "utm_term"],
      ["uContent", "utm_content"]
    ];

    function compose() {
      var base = $("uUrl").value.trim();
      if (!base) return "";
      if (!/^https?:\/\//i.test(base)) {
        if (/^[\w-]+(\.[\w-]+)+/.test(base)) base = "https://" + base;
        else return "";
      }
      var parts = [];
      params.forEach(function (p) {
        var v = $(p[0]).value.trim();
        if (v) parts.push(p[1] + "=" + encodeURIComponent(v));
      });
      if (!parts.length) return base;
      return base + (base.indexOf("?") >= 0 ? "&" : "?") + parts.join("&");
    }

    function run() {
      var out = compose();
      var input = $("uUrl");
      var err = input.closest(".field").querySelector(".field-error");
      if (!out) {
        input.classList.add("is-error");
        if (err) err.classList.add("is-visible");
        window.toast("Enter a valid destination URL", "error");
        return;
      }
      input.classList.remove("is-error");
      if (err) err.classList.remove("is-visible");
      $("uResult").value = out;
      window.toast("Tagged URL built", "success");
    }

    build.addEventListener("click", run);
    ["uUrl", "uSource", "uMedium", "uCampaign", "uTerm", "uContent"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { $("uResult").value = compose() || ""; });
    });
    var reset = $("uReset");
    if (reset) {
      reset.addEventListener("click", function () {
        ["uSource", "uMedium", "uCampaign", "uTerm", "uContent"].forEach(function (id) { $(id).value = ""; });
        $("uResult").value = "";
        window.toast("Cleared campaign parameters");
      });
    }
    attachQrPreview("uQr", function () {
      var out = compose();
      if (!out) window.toast("Enter a valid destination URL first", "error");
      return out;
    });
    run();
  }

  /* ---------------------------------------------------------- deep link builder */
  function initDeepLink() {
    var build = $("dBuild");
    if (!build) return;
    function compose() {
      var app = $("dApp").value.trim();
      var web = $("dWeb").value.trim();
      if (!app || !/^[a-z][a-z0-9+.-]*:\/\//i.test(app)) return "";
      if (!web || !/^https?:\/\//i.test(web)) return "";
      var q = ["to=" + encodeURIComponent(app), "web=" + encodeURIComponent(web)];
      var ios = $("dIos").value.trim();
      var android = $("dAndroid").value.trim();
      if (ios) q.push("ios=" + encodeURIComponent(ios));
      if (android) q.push("android=" + encodeURIComponent(android));
      return BRIDGE + "?" + q.join("&") + "&os=auto";
    }
    function run() {
      var out = compose();
      if (!out) { window.toast("Enter a valid app URI and web fallback", "error"); return; }
      $("dResult").value = out;
      window.toast("Deep link built", "success");
    }
    build.addEventListener("click", run);
    ["dApp", "dWeb", "dIos", "dAndroid"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { $("dResult").value = compose() || ""; });
    });
    attachQrPreview("dQr", compose);
    run();
  }

  /* ------------------------------------------------------ contextual routing */
  function initContextual() {
    var build = $("cBuild");
    if (!build) return;
    function compose() {
      var def = $("cDefault").value.trim();
      if (!def || !/^https?:\/\//i.test(def)) return "";
      var q = ["url=" + encodeURIComponent(def)];
      var a = $("cAndroid").value.trim();
      var i = $("cIos").value.trim();
      var c = $("cCampaign").value.trim();
      if (a) q.push("android=" + encodeURIComponent(a));
      if (i) q.push("ios=" + encodeURIComponent(i));
      if (c) q.push("campaign=" + encodeURIComponent(c));
      return BRIDGE + "?" + q.join("&");
    }
    function run() {
      var out = compose();
      if (!out) { window.toast("Enter a valid default destination", "error"); return; }
      $("cResult").value = out;
      window.toast("Routing link built", "success");
    }
    build.addEventListener("click", run);
    ["cDefault", "cAndroid", "cIos", "cCampaign"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { $("cResult").value = compose() || ""; });
    });
    attachQrPreview("cQr", compose);
    run();
  }

  /* --------------------------------------------------------- app download link */
  function initAppLink() {
    var build = $("aBuild");
    if (!build) return;
    function compose() {
      var ios = $("aIos").value.trim();
      var android = $("aAndroid").value.trim();
      var web = $("aWeb").value.trim();
      var pref = $("aPlatform").value;
      if (!/^https?:\/\//i.test(web)) return "";
      var q = ["web=" + encodeURIComponent(web)];
      if (pref === "ios") {
        if (!/^https?:\/\//i.test(ios)) return "";
        q = ["to=" + encodeURIComponent(ios), "web=" + encodeURIComponent(web), "os=ios"];
      } else if (pref === "android") {
        if (!/^https?:\/\//i.test(android)) return "";
        q = ["to=" + encodeURIComponent(android), "web=" + encodeURIComponent(web), "os=android"];
      } else if (pref === "web") {
        q = ["to=" + encodeURIComponent(web), "web=" + encodeURIComponent(web), "os=web"];
      } else {
        if (/^https?:\/\//i.test(ios)) q.push("ios=" + encodeURIComponent(ios));
        if (/^https?:\/\//i.test(android)) q.push("android=" + encodeURIComponent(android));
        q.push("os=auto");
      }
      return BRIDGE + "?" + q.join("&");
    }
    function run() {
      var out = compose();
      if (!out) { window.toast("Check the URLs and store preference", "error"); return; }
      $("aResult").value = out;
      window.toast("App link built", "success");
    }
    build.addEventListener("click", run);
    ["aIos", "aAndroid", "aWeb", "aPlatform"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener(el.tagName === "SELECT" ? "change" : "input",
        function () { $("aResult").value = compose() || ""; });
    });
    attachQrPreview("aQr", compose);
    run();
  }

  /* --------------------------------------------------------- custom domain */
  function initCustomDomain() {
    var build = $("cdBuild");
    if (!build) return;
    function compose() {
      var domain = $("cdDomain").value.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
      var slug = $("cdSlug").value.trim().replace(/[^a-zA-Z0-9-_]/g, "");
      var dest = $("cdDest").value.trim();
      if (!domain || domain.indexOf(".") < 0 || !slug || !/^https?:\/\//i.test(dest)) return "";
      return "https://" + domain + "/" + slug;
    }
    function run() {
      var out = compose();
      if (!out) { window.toast("Enter a domain, a slug and a valid destination", "error"); return; }
      $("cdResult").value = out;
      window.toast("Branded link created", "success");
    }
    build.addEventListener("click", run);
    ["cdDomain", "cdSlug", "cdDest"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { $("cdResult").value = compose() || ""; });
    });
    attachQrPreview("cdQr", compose);
    run();
  }

  /* ------------------------------------------------------------- shortener */
  function initShortener() {
    var create = $("sCreate");
    if (!create) return;
    function slugify(s) {
      return String(s).toLowerCase().replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "").slice(0, 24) || "qr";
    }
    function compose() {
      var dest = $("sDest").value.trim();
      if (!/^https?:\/\//i.test(dest)) return "";
      var slug = $("sSlug").value.trim().replace(/[^a-zA-Z0-9-_]/g, "") || slugify(dest);
      return "https://qr.example.com/" + slug;
    }
    function run() {
      var dest = $("sDest").value.trim();
      var out = compose();
      if (!out) {
        $("sDest").classList.add("is-error");
        $("sDest").closest(".field").querySelector(".field-error").classList.add("is-visible");
        window.toast("Enter a valid destination URL", "error");
        return;
      }
      $("sDest").classList.remove("is-error");
      $("sDest").closest(".field").querySelector(".field-error").classList.remove("is-visible");
      $("sResult").value = out;
      window.toast("Short link created locally", "success");
    }
    create.addEventListener("click", run);
    ["sDest", "sSlug"].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener("input", function () { $("sResult").value = compose() || ""; });
    });
    attachQrPreview("sQr", compose);
    run();
  }

  /* --------------------------------------------------- team workspaces extras */
  function initTeam() {
    var save = $("tSave");
    if (save) {
      save.addEventListener("click", function () {
        window.toast("Brand preset saved for this workspace", "success");
      });
    }
    document.querySelectorAll('[role="switch"][aria-label="Require approval"]').forEach(function (sw) {
      sw.addEventListener("click", function () {
        sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true"));
      });
    });
  }

  /* ---------------------------------------------------------- tracking page */
  function initTracking() {
    var ranges = {
      tRange7: [128940, 3721, 18, 3.4],
      tRange30: [541220, 12084, 64, 2.9]
    };
    function apply(key) {
      var vals = ranges[key];
      document.querySelectorAll("[data-count-to]").forEach(function (el, i) {
        el.setAttribute("data-count-to", String(vals[i]));
      });
      window.toast(key === "tRange7" ? "Showing last 7 days" : "Showing last 30 days");
      animateAll();
    }
    function animateAll() {
      document.querySelectorAll("[data-count-to]").forEach(function (el) {
        var target = Number(el.getAttribute("data-count-to"));
        var suffix = el.getAttribute("data-suffix") || "";
        var start = performance.now();
        var dur = 900;
        function tick(now) {
          var p = Math.min(1, (now - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = (target >= 1000 ? Math.round(target * eased).toLocaleString("en-US")
                                              : Math.round(target * eased * 10) / 10) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
    var b7 = $("tRange7"), b30 = $("tRange30"), ex = $("tExport");
    if (b7) b7.addEventListener("click", function () { apply("tRange7"); });
    if (b30) b30.addEventListener("click", function () { apply("tRange30"); });
    if (ex) {
      ex.addEventListener("click", function () {
        var rows = [["country", "scans"], ["United States", "38214"], ["France", "21880"],
                    ["Germany", "16402"], ["Japan", "12955"], ["Brazil", "9731"]];
        var csv = rows.map(function (r) { return r.join(","); }).join("\n");
        var blob = new Blob([csv], { type: "text/csv" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "qra-scan-report.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.toast("CSV exported", "success");
      });
    }
    if (document.querySelector("[data-analytics]")) setTimeout(animateAll, 120);
  }

  /* ---------------------------------------------------------------- bootstrap */
  function boot() {
    initUtm();
    initDeepLink();
    initContextual();
    initAppLink();
    initCustomDomain();
    initShortener();
    initTeam();
    initTracking();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
