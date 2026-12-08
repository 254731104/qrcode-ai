/* ==========================================================================
   console.js — the landing-page generator console.

   Three independent tools behind one tab bar:

     QR Codes      payload type strip → style/design → live QR preview
     Smart Links   destination type strip → short code + link preview →
                   UTM / expiration / password / A-B / destinations chips
     Barcodes      symbology picker → value fields → appearance controls

   Each tab keeps its own state, validation and preview. Switching tabs
   swaps the whole panel; nothing is shared except the scannability meter.
   ========================================================================== */
(function () {
  "use strict";

  var D = window.ConsoleData;
  var IC = window.ConsoleIcons || {};

  /** Resolve an element by id, or by CSS selector when one is given. */
  function el(id, root) {
    if (typeof id !== "string") return null;
    if (id.charAt(0) === "#") return document.getElementById(id.slice(1));
    if (id.charAt(0) === "[") return (root || document).querySelector(id);
    return document.getElementById(id);
  }
  function els(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function isUrl(v) { return /^https?:\/\/.+/i.test(String(v || "").trim()); }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim()); }

  /* ============================================================ state === */
  var state = {
    tab: "qr",

    qr: {
      type: "url-website-link",
      value: "https://website.com",
      style: "custom",
      fg: "#111111",
      bg: "#ffffff",
      logo: null,
      shapes: { dot: "square", eye: "square", outer: "square" }
    },

    link: {
      type: "url-website-link",
      destination: "https://website.com",
      slug: "",
      title: "",
      description: "",
      utm: { utm_source: "", utm_medium: "", utm_campaign: "", utm_term: "", utm_content: "" },
      expiresAt: "",
      password: "",
      routes: { ios: "", android: "", web: "" },
      variants: [],
      activeTools: {}
    },

    barcode: {
      type: "code128",
      value: "",
      isbn: "",
      ai: "",
      addon: "",
      fg: "#000000",
      bg: "#ffffff",
      showText: true,
      margin: 10
    }
  };

  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

  /* Types whose destination is a handle ("@yourbrand") instead of a URL.
     Keeps qrValid() in sync with placeholderFor() so every one of the 58
     types accepts its own documented example. */
  var HANDLE_TYPES = [
    "instagram", "facebook", "twitter-x", "linkedin", "tiktok", "telegram",
    "snapchat", "pinterest", "bio-link", "twitch", "soundcloud", "wechat",
    "paypal", "calendly", "etsy", "tiktok-shop", "github", "line"
  ];

  /* ================================================== payload builders === */
  function qrPayload() {
    var t = state.qr.type;
    var v = String(state.qr.value || "").trim();
    switch (t) {
      case "url-website-link": {
        if (v) return v;
        var base = (window.SITE_CONFIG && window.SITE_CONFIG.siteUrl) || "";
        // 未填品牌域名时回退空串，绝不能把 __SITE_URL__ 编进二维码。
        return base.indexOf("__") === 0 ? "" : base;
      }
      case "pdf-document": return v;
      case "app-store-play-store": return v;
      case "form": return v;
      case "youtube": return v;
      case "email": return "mailto:" + v.replace(/^mailto:/, "");
      case "phone-call": return "tel:" + v.replace(/^tel:/, "");
      case "message-sms": return "SMSTO:" + v.replace(/^SMSTO:/, "");
      case "plain-text": return v;
      case "wifi": return "WIFI:T:WPA;S:" + v + ";P:;"; ;
      case "instagram": return "https://instagram.com/" + v.replace(/^@/, "") + "/";
      case "facebook": return "https://facebook.com/" + v.replace(/^@/, "");
      case "twitter-x": return "https://x.com/" + v.replace(/^@/, "");
      case "linkedin": return "https://linkedin.com/in/" + v.replace(/^@/, "");
      case "tiktok": return "https://tiktok.com/@" + v.replace(/^@/, "");
      case "whatsapp": return "https://wa.me/" + v.replace(/[^0-9]/g, "");
      case "telegram": return "https://t.me/" + v.replace(/^@/, "");
      case "discord": return v;
      case "event": return v;
      case "location": return "geo:" + v;
      case "product": return v;
      case "customer": return v;
      case "menu": return v;
      case "coupon": return v;
      case "gallery": return v;
      case "feedback": return v;
      case "app-download": return v;
      case "spotify": return v;
      case "mp3": return v;
      case "video": return v;
      case "google-maps": return v;
      case "google-reviews": return v;
      case "deep-link": return v;
      case "crypto": return "bitcoin:" + v;
      case "text-message": return v;
      /* --- the 23 added types: every one encodes a real, scannable payload --- */
      case "vcard": return "BEGIN:VCARD\nVERSION:3.0\nFN:" + v + "\nEND:VCARD";
      case "mecard": return "MECARD:N:" + v + ";;";
      case "snapchat": return "https://www.snapchat.com/add/" + v;
      case "pinterest": return "https://www.pinterest.com/" + v;
      case "bio-link": return "https://bio.link/" + v;
      case "twitch": return "https://www.twitch.tv/" + v;
      case "soundcloud": return "https://soundcloud.com/" + v;
      case "line": return "https://line.me/R/ti/p/" + v.replace(/^@/, "");
      case "wechat": return "https://weixin.qq.com/r/" + v;
      case "paypal": return "https://paypal.me/" + v;
      case "ethereum": return "ethereum:" + v;
      case "pix": return "pix:" + v;
      case "booking": return v;
      case "calendly": return "https://calendly.com/" + v;
      case "amazon": return "https://www.amazon.com/dp/" + v;
      case "etsy": return "https://www.etsy.com/shop/" + v;
      case "tiktok-shop": return "https://shop.tiktok.com/" + v.replace(/^@/, "");
      case "github": return "https://github.com/" + v;
      case "google-drive": return v;
      case "google-docs": return v;
      case "google-slides": return v;
      case "contextual-routing": return v;
      case "multi-text": return v;
      default: return v || (window.SITE_CONFIG && window.SITE_CONFIG.siteUrl) || "";
    }
  }

  function qrValid() {
    var t = state.qr.type;
    var v = String(state.qr.value || "").trim();
    if (!v) return { ok: false, msg: "Enter a destination to generate your QR code." };
    // QR 容量上限约 2953 字节；超限时给出明确错误，而不是让底层编码器抛异常。
    // 不用 Blob：现有 console-tabs-test.js 在 vm 沙箱里跑，该上下文没有 Blob。
    var bytes = 0;
    for (var bi = 0; bi < v.length; bi++) {
      var bc = v.charCodeAt(bi);
      bytes += bc < 128 ? 1 : (bc < 2048 ? 2 : (bc >= 55296 && bc <= 56319 ? 4 : 3));
    }
    if (bytes > 2900) return { ok: false, msg: "Content is too long for a QR code (max ~2900 bytes)." };
    if (t === "email") return isEmail(v) ? { ok: true } : { ok: false, msg: "That does not look like a valid email address." };
    if (t === "phone-call" || t === "message-sms") return /^[+\d][\d\s\-().]{4,}$/.test(v) ? { ok: true } : { ok: false, msg: "Enter a phone number including the country code." };
    if (t === "plain-text" || t === "wifi") return { ok: true };
    if (t === "whatsapp") return /^[\d]{6,}$/.test(v.replace(/[^0-9]/g, "")) ? { ok: true } : { ok: false, msg: "Enter a phone number with country code." };
    /* free-form text payloads: anything non-empty scans */
    if (t === "vcard" || t === "mecard" || t === "multi-text" || t === "plain-text" || t === "wifi") {
      return { ok: true };
    }
    /* handle-only destinations (no domain, no scheme) — these are the ones
       whose placeholder is a @handle rather than a full URL. */
    if (HANDLE_TYPES.indexOf(t) >= 0) {
      return /^@?[\w.\-]{2,64}$/.test(v)
        ? { ok: true }
        : { ok: false, msg: "Enter a handle such as " + placeholderFor(t).replace(/^@/, "") + "." };
    }
    if (t === "crypto") {
      return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(v)
        ? { ok: true }
        : { ok: false, msg: "Enter a wallet address, for example 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa." };
    }
    /* key/address style payloads */
    if (t === "amazon") return /^[A-Z0-9]{10}$/i.test(v) ? { ok: true } : { ok: false, msg: "Enter a 10-character ASIN." };
    if (t === "ethereum") return /^0x[0-9a-fA-F]{40}$/.test(v) ? { ok: true } : { ok: false, msg: "Enter a 0x address (40 hex characters)." };
    if (t === "pix") return /^[\w.+-]+@[\w.-]+$|^[\d+\-().\s]{6,}$/.test(v)
      ? { ok: true }
      : { ok: false, msg: "Enter a PIX key (email, phone or random key)." };
    return isUrl(v) || /^[\w-]+(\.[\w-]+)+/.test(v)
      ? { ok: true }
      : { ok: false, msg: "That value does not look like a valid destination." };
  }

  /* ------------------------------------------------------- smart link --- */
  function linkShortUrl() {
    var slug = state.link.slug || state.link.destination.replace(/^https?:\/\//, "").split("/")[0] || "example";
    return "https://qr.example.com/" + slug;
  }

  function linkPayload() {
    var base = String(state.link.destination || "").trim();
    var parts = [];
    UTM_KEYS.forEach(function (k) {
      var v = state.link.utm[k];
      if (v) parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
    });
    if (parts.length) {
      base += (base.indexOf("?") >= 0 ? "&" : "?") + parts.join("&");
    }
    return base || linkShortUrl();
  }

  function linkValid() {
    var v = String(state.link.destination || "").trim();
    if (!v) return { ok: false, msg: "Enter a destination to create your Smart Link." };
    var t = state.link.type;
    if (t === "app-store-play-store") {
      var has = state.link.routes.ios || state.link.routes.android || state.link.routes.web;
      if (!has) return { ok: false, msg: "Enter at least one App Store, Play Store or website link." };
    }
    if (t === "email") return isEmail(v) ? { ok: true } : { ok: false, msg: "That does not look like a valid email address." };
    if (t === "message" || t === "feedback" || t === "coupon" || t === "menu" || t === "gallery" || t === "mp3") {
      return { ok: true };
    }
    return isUrl(v) ? { ok: true } : { ok: false, msg: "That value does not look like a valid destination." };
  }

  /* ----------------------------------------------------------- barcode --- */
  function barcodeType() {
    var list = D.BARCODE_TYPES;
    for (var i = 0; i < list.length; i++) if (list[i].id === state.barcode.type) return list[i];
    return list[0];
  }

  function barcodeValue() {
    var t = barcodeType();
    switch (t.field) {
      case "isbn": return String(state.barcode.isbn || "").trim();
      case "ai": return String(state.barcode.ai || "").trim();
      default: return String(state.barcode.value || "").trim();
    }
  }

  function barcodeValid() {
    var t = barcodeType();
    var v = barcodeValue();
    if (!v) return { ok: false, msg: "Enter the value to encode." };
    if (t.digits) {
      if (!/^\d+$/.test(v)) return { ok: false, msg: "Enter " + t.digits + " digits, for example " + t.placeholder.replace(/^.*for example /, "") };
      if (v.length !== t.digits) return { ok: false, msg: "Enter " + t.digits + " digits, for example " + t.placeholder.replace(/^.*for example /, "") };
    }
    if (t.charset && !t.charset.test(v)) {
      return { ok: false, msg: t.hint || "This format accepts printable ASCII characters only." };
    }
    if (t.maxLength && v.length > t.maxLength) {
      return { ok: false, msg: t.hint || "This format accepts up to " + t.maxLength + " characters." };
    }
    if (t.id === "isbn") {
      if (!/^(\d{9}[\dXx]|(\d-?){13})$/.test(v.replace(/-/g, ""))) {
        return { ok: false, msg: t.error };
      }
    }
    if (t.id === "gs1-128") {
      if (!/\(\d{2,4}\)/.test(v)) return { ok: false, msg: t.error };
      var ais = v.match(/\(\d{2,4}\)/g) || [];
      if (ais.length > 8) return { ok: false, msg: "A GS1-128 barcode supports up to 8 Application Identifiers" };
    }
    return { ok: true };
  }

  /* ================================================== scannability ===== */
  function luminance(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || ""));
    if (!m) return 0;
    var f = function (v) {
      v = parseInt(v, 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(m[1]) + 0.7152 * f(m[2]) + 0.0722 * f(m[3]);
  }

  function contrast(a, b) {
    var l1 = luminance(a), l2 = luminance(b);
    var hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  /** Scannability score 0..1 — contrast weighted, penalised by density and logo. */
  function scannability(qr, fg, bg, hasLogo) {
    var c = contrast(fg, bg);
    var density = qr ? qr.modules.filter(function (v) { return v; }).length / (qr.size * qr.size) : 0.3;
    var score = 0.30 + Math.min(c, 21) / 21 * 0.55 - density * 0.18 - (hasLogo ? 0.10 : 0);
    return Math.max(0, Math.min(1, score));
  }

  function setMeter(s, label) {
    var labelEl = el("scanLabel");
    var thumb = el("scanThumb");
    if (labelEl) labelEl.textContent = label;
    if (thumb) thumb.style.left = Math.round(s * 100) + "%";
    var wrap = el("scanMeter");
    if (wrap) {
      wrap.setAttribute("aria-valuenow", Math.round(s * 100));
      wrap.setAttribute("aria-valuetext", label);
    }
  }

  /* ====================================================== QR painting === */
  function paintQr() {
    var canvas = el("qrCanvas");
    if (!canvas || !window.QRCodeCore) return null;
    var ctx = canvas.getContext("2d");
    var size = canvas.width;
    var payload = qrPayload();
    var qr;
    try {
      qr = window.QRCodeCore.create(payload, {
        ecLevel: state.qr.logo ? "H" : "M",
        dotShape: state.qr.shapes.dot,
        eyeShape: state.qr.shapes.eye,
        outerShape: state.qr.shapes.outer
      });
    } catch (e) {
      qr = null;
    }
    ctx.fillStyle = state.qr.bg;
    ctx.fillRect(0, 0, size, size);
    if (!qr) return null;
    var scale = Math.floor(size / qr.size);
    var pad = Math.floor((size - scale * qr.size) / 2);
    ctx.fillStyle = state.qr.fg;
    for (var y = 0; y < qr.size; y++) {
      for (var x = 0; x < qr.size; x++) {
        if (qr.modules[y * qr.size + x]) {
          ctx.fillRect(pad + x * scale, pad + y * scale, scale, scale);
        }
      }
    }
    if (state.qr.logo) {
      try {
        var img = new Image();
        img.onload = function () {
          var l = Math.floor(size * 0.22);
          ctx.drawImage(img, (size - l) / 2, (size - l) / 2, l, l);
        };
        img.src = state.qr.logo;
      } catch (e) { /* ignore */ }
    }
    return qr;
  }

  /* --------------------------------------------------- barcode drawing -- */
  function paintBarcode() {
    var canvas = el("barcodeCanvas");
    if (!canvas || !window.BarcodeCore) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    ctx.fillStyle = state.barcode.bg;
    ctx.fillRect(0, 0, W, H);
    var v = barcodeValue();
    if (!v) return;
    var res;
    try {
      res = window.BarcodeCore.encode(state.barcode.type, v);
    } catch (e) {
      res = null;
    }
    if (!res || !res.bits || !res.bits.length) return;
    var m = Math.floor(state.barcode.margin / 2);
    var availH = H - m * 2 - (state.barcode.showText ? 26 : 0);
    var availW = W - m * 2;
    var unit = Math.max(1, Math.floor(availW / res.bits.length));
    var barW = unit * res.bits.length;
    var x0 = Math.floor((W - barW) / 2);
    ctx.fillStyle = state.barcode.fg;
    for (var i = 0; i < res.bits.length; i++) {
      if (res.bits[i]) ctx.fillRect(x0 + i * unit, m, unit, availH);
    }
    if (state.barcode.showText) {
      ctx.fillStyle = state.barcode.fg;
      ctx.font = "600 15px var(--f-text), sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(res.text || v, W / 2, H - 8);
    }
  }

  /* ====================================================== tab switching == */
  function showTab(tab) {
    state.tab = tab;
    els("[data-console-tab]").forEach(function (b) {
      var on = b.getAttribute("data-console-tab") === tab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    els("[data-console-panel]").forEach(function (p) {
      p.hidden = p.getAttribute("data-console-panel") !== tab;
    });
    if (tab === "qr") { paintQr(); updateQrNote(); }
    else if (tab === "link") { paintLink(); updateLinkNote(); }
    else if (tab === "barcode") { paintBarcode(); updateBarcodeNote(); }
  }

  /* ==================================================== QR panel build == */
  function buildQrTypes() {
    var host = el("qrTypeStrip");
    if (!host) return;
    // The strip shows the first six, matching the landing layout.
    var shown = D.QR_TYPES.slice(0, 6);
    host.innerHTML = shown.map(function (t) {
      return '<button type="button" class="type-chip' + (t.id === state.qr.type ? " is-active" : "") +
        '" data-qr-type="' + t.id + '" title="' + esc(t.label) + '">' +
        '<span class="type-dot" style="background:' + t.tint + '"></span>' +
        '<span class="type-label">' + esc(t.label) + "</span></button>";
    }).join("") +
      '<button type="button" class="type-chip type-chip--more" data-qr-more>' +
      '<span class="type-dot" style="background:#94a3b8"></span>' +
      '<span class="type-label">VIEW MORE</span>' +
      '<span class="type-badge">+ ' + (D.QR_TYPES.length - shown.length) + "</span></button>";

    els("[data-qr-type]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        state.qr.type = b.getAttribute("data-qr-type");
        var t = D.QR_TYPES.filter(function (x) { return x.id === state.qr.type; })[0];
        var input = el("qrInput");
        if (input) {
          input.value = t.id === "url-website-link" ? "https://website.com" : "";
          input.placeholder = placeholderFor(t.id);
        }
        els("[data-qr-type]", host).forEach(function (x) {
          x.classList.toggle("is-active", x === b);
        });
        updateQrNote();
        paintQr();
      });
    });
    var more = el("[data-qr-more]", host);
    if (more) {
      more.addEventListener("click", function () {
        openTypeSheet();
      });
    }
  }

  function placeholderFor(id) {
    switch (id) {
      case "email": return "name@example.com";
      case "phone-call": return "+1 555 000 1234";
      case "message-sms": return "+1 555 000 1234";
      case "plain-text": return "Any text you like";
      case "wifi": return "NetworkName";
      case "instagram": return "@yourbrand";
      case "twitter-x": return "@yourbrand";
      case "linkedin": return "your-handle";
      case "tiktok": return "@yourbrand";
      case "whatsapp": return "+1 555 000 1234";
      case "telegram": return "@yourbrand";
      case "facebook": return "@yourbrand";
      case "crypto": return "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa";
      case "location": return "37.7749,-122.4194";
      /* --- the 23 added types --- */
      case "vcard": return "Jane Doe";
      case "mecard": return "Jane Doe";
      case "snapchat": return "yourbrand";
      case "pinterest": return "yourbrand";
      case "bio-link": return "yourbrand";
      case "twitch": return "yourbrand";
      case "soundcloud": return "yourbrand";
      case "line": return "@yourbrand";
      case "wechat": return "yourbrand";
      case "paypal": return "yourbrand";
      case "ethereum": return "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
      case "pix": return "yourname@bank.com";
      case "booking": return "https://booking.com/hotel/your-property";
      case "calendly": return "your-name";
      case "amazon": return "B0CHX1W1XY";
      case "etsy": return "yourshop";
      case "tiktok-shop": return "@yourbrand";
      case "github": return "yourhandle";
      case "google-drive": return "https://drive.google.com/file/d/your-id/view";
      case "google-docs": return "https://docs.google.com/document/d/your-id/edit";
      case "google-slides": return "https://docs.google.com/presentation/d/your-id/edit";
      case "contextual-routing": return "https://website.com";
      case "multi-text": return "Any text you like";
      default: return "https://website.com";
    }
  }

  function openTypeSheet() {
    var host = el("qrTypeSheet");
    if (!host) return;
    host.innerHTML =
      '<div class="sheet-card" role="dialog" aria-label="QR Code type">' +
      '<div class="sheet-head"><h3>Choose a QR Code type</h3>' +
      '<button class="sheet-close" data-sheet-close aria-label="Close">✕</button></div>' +
      '<input class="sheet-search" id="qrTypeSearch" placeholder="Search a QR Code type…" aria-label="Search">' +
      '<div class="sheet-grid">' +
      D.QR_TYPES.map(function (t) {
        return '<button type="button" class="sheet-item" data-qr-type="' + t.id + '">' +
          '<span class="type-dot" style="background:' + t.tint + '"></span>' +
          '<span>' + esc(t.label) + "</span></button>";
      }).join("") +
      "</div></div>";
    host.hidden = false;

    var search = el("qrTypeSearch");
    search.addEventListener("input", function () {
      var q = search.value.toLowerCase();
      els(".sheet-item", host).forEach(function (b) {
        b.hidden = b.textContent.toLowerCase().indexOf(q) < 0;
      });
    });
    els("[data-sheet-close]", host).forEach(function (b) {
      b.addEventListener("click", function () { host.hidden = true; });
    });
    els("[data-qr-type]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-qr-type");
        state.qr.type = id;
        // keep the panel in sync with the strip chips (B2: placeholders apply)
        var input = el("qrInput");
        if (input) {
          input.value = id === "url-website-link" ? "https://website.com" : "";
          input.placeholder = placeholderFor(id);
        }
        buildQrTypes();
        paintQr();
        updateQrNote();
        host.hidden = true;
      });
    });
    search.focus();
  }

  function buildQrStyles() {
    var host = el("qrStyleRow");
    if (!host) return;
    host.innerHTML = D.QR_STYLES.map(function (s) {
      return '<button type="button" class="style-card' + (s.id === state.qr.style ? " is-active" : "") +
        '" data-qr-style="' + s.id + '">' +
        '<canvas class="style-thumb" width="44" height="44" data-style-thumb="' + s.id + '"></canvas>' +
        '<span class="style-name">' + esc(s.label) + "</span>" +
        '<span class="style-sub">' + esc(s.subtitle) + "</span></button>";
    }).join("");
    els("[data-qr-style]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        state.qr.style = b.getAttribute("data-qr-style");
        els("[data-qr-style]", host).forEach(function (x) {
          x.classList.toggle("is-active", x === b);
        });
        paintQr();
      });
    });
    paintStyleThumbs();
  }

  function paintStyleThumbs() {
    els("[data-style-thumb]").forEach(function (c) {
      var id = c.getAttribute("data-style-thumb");
      var seed = id === "image" ? 3 : id === "art" ? 7 : 1;
      var qr;
      try {
        qr = window.QRCodeCore.create((window.SITE_CONFIG && window.SITE_CONFIG.siteUrl || "") + "/" + seed, { ecLevel: "M" });
      } catch (e) { return; }
      if (!c.getContext) return;            // defensive: thumb must be a <canvas>
      var ctx = c.getContext("2d");
      var size = c.width;
      ctx.fillStyle = id === "art" ? "#0f2a1e" : id === "image" ? "#3b2f6b" : "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = id === "art" ? "#ffffff" : "#111111";
      var scale = Math.max(1, Math.floor(size / qr.size));
      var pad = Math.floor((size - scale * qr.size) / 2);
      for (var y = 0; y < qr.size; y++) {
        for (var x = 0; x < qr.size; x++) {
          if (qr.modules[y * qr.size + x]) {
            ctx.fillRect(pad + x * scale, pad + y * scale, scale, scale);
          }
        }
      }
    });
  }

  function updateQrNote() {
    var note = el("qrNote");
    if (!note) return;
    var v = qrValid();
    note.textContent = v.ok ? "Your QR code is ready to download." : v.msg;
    note.classList.toggle("is-error", !v.ok);
    note.classList.toggle("is-ok", v.ok);
    var qr = paintQr();
    var s = scannability(qr, state.qr.fg, state.qr.bg, !!state.qr.logo);
    var label = s >= 0.72 ? "High Scannability" : s >= 0.45 ? "Medium Scannability" : "Low Scannability";
    setMeter(s, label);
  }

  /* ================================================ Smart Link panel ===== */
  function buildLinkTypes() {
    var host = el("linkTypeStrip");
    if (!host) return;
    var shown = D.LINK_TYPES.slice(0, 6);
    host.innerHTML = shown.map(function (t) {
      return '<button type="button" class="type-chip' + (t.id === state.link.type ? " is-active" : "") +
        '" data-link-type="' + t.id + '" title="' + esc(t.label) + '">' +
        '<span class="type-dot" style="background:' + t.tint + '"></span>' +
        '<span class="type-label">' + esc(t.label) + "</span></button>";
    }).join("") +
      '<button type="button" class="type-chip type-chip--more" data-link-more>' +
      '<span class="type-dot" style="background:#94a3b8"></span>' +
      '<span class="type-label">VIEW MORE</span>' +
      '<span class="type-badge">+ ' + (D.LINK_TYPES.length - shown.length) + "</span></button>";

    els("[data-link-type]", host).forEach(function (b) {
      b.addEventListener("click", function () { selectLinkType(b.getAttribute("data-link-type")); });
    });
    var more = el("[data-link-more]", host);
    if (more) more.addEventListener("click", openLinkSheet);
  }

  function selectLinkType(id) {
    state.link.type = id;
    els("[data-link-type]").forEach(function (x) {
      x.classList.toggle("is-active", x.getAttribute("data-link-type") === id);
    });
    var t = D.LINK_TYPES.filter(function (x) { return x.id === id; })[0];
    var input = el("linkInput");
    if (input && t) {
      input.placeholder = D.LINK_PLACEHOLDERS[id] || "https://website.com";
      input.value = "";
    }
    // refresh the step heading + optional subtitle
    var title = el("linkStepTitle");
    if (title && t) title.textContent = "Make a Smart Link from " + t.short;
    var sub = el("linkStepSubtitle");
    if (sub) {
      var s = D.LINK_SUBTITLES[id] || "";
      sub.textContent = s;
      sub.hidden = !s;
    }
    // app-store needs the destination rules block
    var routes = el("linkRoutesBlock");
    if (routes) routes.hidden = id !== "app-store-play-store";
    updateLinkNote();
    paintLink();
  }

  function openLinkSheet() {
    var host = el("linkTypeSheet");
    if (!host) return;
    host.innerHTML =
      '<div class="sheet-card" role="dialog" aria-label="Smart Link destination types">' +
      '<div class="sheet-head"><h3>Smart Link destination types</h3>' +
      '<button class="sheet-close" data-sheet-close aria-label="Close">✕</button></div>' +
      '<input class="sheet-search" id="linkTypeSearch" placeholder="Search a Smart Link type…" aria-label="Search">' +
      '<div class="sheet-grid">' +
      D.LINK_TYPES.map(function (t) {
        return '<button type="button" class="sheet-item" data-link-type="' + t.id + '">' +
          '<span class="type-dot" style="background:' + t.tint + '"></span>' +
          "<span>" + esc(t.label) + "</span></button>";
      }).join("") +
      "</div></div>";
    host.hidden = false;
    var search = el("linkTypeSearch");
    search.addEventListener("input", function () {
      var q = search.value.toLowerCase();
      els(".sheet-item", host).forEach(function (b) {
        b.hidden = b.textContent.toLowerCase().indexOf(q) < 0;
      });
    });
    els("[data-sheet-close]", host).forEach(function (b) {
      b.addEventListener("click", function () { host.hidden = true; });
    });
    els("[data-link-type]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        selectLinkType(b.getAttribute("data-link-type"));
        host.hidden = true;
      });
    });
    search.focus();
  }

  function buildLinkTools() {
    var host = el("linkToolRow");
    if (!host) return;
    host.innerHTML = D.LINK_TOOLS.map(function (c) {
      return '<button type="button" class="chip" data-link-tool="' + c.id + '">' +
        esc(c.label) + "</button>";
    }).join("");
    els("[data-link-tool]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-link-tool");
        state.link.activeTools[id] = !state.link.activeTools[id];
        b.classList.toggle("is-active", !!state.link.activeTools[id]);
        var panel = el("linkToolPanel");
        if (panel) renderLinkToolPanel(id, panel);
      });
    });
  }

  function renderLinkToolPanel(id, panel) {
    var on = !!state.link.activeTools[id];
    if (!on) { panel.innerHTML = ""; panel.hidden = true; return; }
    panel.hidden = false;
    if (id === "utm") {
      panel.innerHTML = '<div class="tool-grid">' +
        UTM_KEYS.map(function (k) {
          var short = k.replace("utm_", "");
          return '<label class="tool-field"><span>' + short.charAt(0).toUpperCase() + short.slice(1) + "</span>" +
            '<input class="console-input" data-utm="' + k + '" value="' + esc(state.link.utm[k]) + '"></label>';
        }).join("") + "</div>";
      els("[data-utm]", panel).forEach(function (i) {
        i.addEventListener("input", function () {
          state.link.utm[i.getAttribute("data-utm")] = i.value;
          paintLink();
        });
      });
    } else if (id === "expiration") {
      panel.innerHTML = '<label class="tool-field"><span>Expiration</span>' +
        '<input class="console-input" type="datetime-local" data-expires value="' + esc(state.link.expiresAt) + '"></label>';
      var inp = el("[data-expires]", panel);
      if (inp) inp.addEventListener("input", function () {
        state.link.expiresAt = inp.value; paintLink();
      });
    } else if (id === "password") {
      panel.innerHTML = '<label class="tool-field"><span>Password</span>' +
        '<input class="console-input" type="password" data-pw placeholder="Visitors enter this before redirecting" value="' +
        esc(state.link.password) + '"></label>';
      var pw = el("[data-pw]", panel);
      if (pw) pw.addEventListener("input", function () {
        state.link.password = pw.value; paintLink();
      });
    } else if (id === "ab") {
      panel.innerHTML = '<div class="tool-note">Split traffic across destinations. Visitors are sent to the first matching variant.</div>' +
        '<div data-variant-list class="tool-grid"></div>' +
        '<button class="chip" data-add-variant>+ Add variant</button>';
      var list = el("[data-variant-list]", panel);
      var add = el("[data-add-variant]", panel);
      if (add) add.addEventListener("click", function () {
        state.link.variants.push({ url: "", weight: 50 });
        renderLinkToolPanel("ab", panel);
      });
      if (list) renderVariants(list);
    } else if (id === "routing") {
      panel.innerHTML = '<div class="tool-grid">' +
        '<label class="tool-field"><span>iOS</span><input class="console-input" data-route="ios" value="' + esc(state.link.routes.ios) + '"></label>' +
        '<label class="tool-field"><span>Android</span><input class="console-input" data-route="android" value="' + esc(state.link.routes.android) + '"></label>' +
        '<label class="tool-field"><span>Web</span><input class="console-input" data-route="web" value="' + esc(state.link.routes.web) + '"></label>' +
        "</div>" +
        '<div class="tool-note">The separate iOS and Android destinations are ignored while destination rules are active.</div>';
      els("[data-route]", panel).forEach(function (i) {
        i.addEventListener("input", function () {
          state.link.routes[i.getAttribute("data-route")] = i.value; paintLink();
        });
      });
    }
  }

  function renderVariants(list) {
    list.innerHTML = state.link.variants.map(function (v, i) {
      return '<label class="tool-field"><span>Variant ' + (i + 1) + "</span>" +
        '<input class="console-input" data-variant="' + i + '" value="' + esc(v.url) + '" placeholder="https://variant-' + (i + 1) + ".example.com\"></label>";
    }).join("");
    els("[data-variant]", list).forEach(function (i) {
      i.addEventListener("input", function () {
        state.link.variants[Number(i.getAttribute("data-variant"))].url = i.value;
        paintLink();
      });
    });
  }

  function updateLinkNote() {
    var note = el("linkNote");
    if (!note) return;
    var v = linkValid();
    note.textContent = v.ok ? "Your Smart Link is ready." : v.msg;
    note.classList.toggle("is-error", !v.ok);
    note.classList.toggle("is-ok", v.ok);
    paintLink();
  }

  /* -------------------------------------------------------- link preview -- */
  function paintLink() {
    var host = el("linkPreviewCard");
    if (!host) return;
    var url = linkPayload();
    var title = state.link.title || (window.SITE_CONFIG && window.SITE_CONFIG.brandName) || "";
    var desc = state.link.description || "Free QR code generator with AI-powered art.";
    var platform = "Twitter";
    var time = "12:42";

    host.innerHTML =
      '<div class="lp-brand"><span class="lp-avatar"></span><span class="lp-site">' +
      esc(url.replace(/^https?:\/\//, "").split("/")[0]) + "</span></div>" +
      '<div class="lp-title">' + esc(title) + "</div>" +
      '<div class="lp-desc">' + esc(desc) + "</div>" +
      '<div class="lp-foot"><span>' + esc(platform) + "</span><span>·</span><span>" + time + "</span></div>";

    // the phone frame mirrors the preview column
    var phone = el("linkPhoneScreen");
    if (phone) {
      phone.innerHTML =
        '<div class="lp-status"><span>9:41</span><span>▮▮▮</span></div>' +
        '<div class="lp-bar"><span class="lp-x">✕</span><span class="lp-bar-line"></span></div>' +
        '<div class="lp-card">' +
        '<div class="lp-card-head"><span class="lp-avatar"></span><span class="lp-card-name">' +
        esc(url.replace(/^https?:\/\//, "").split("/")[0]) + "</span></div>" +
        '<div class="lp-card-img"></div>' +
        '<div class="lp-card-title">' + esc(title) + "</div>" +
        '<div class="lp-card-text">' + esc(desc) + "</div>" +
        "</div>";
    }
  }

  /* ================================================== Barcode panel ===== */
  function buildBarcodeTypes() {
    var host = el("barcodeTypeRow");
    if (!host) return;
    host.innerHTML = D.BARCODE_TYPES.map(function (t) {
      return '<button type="button" class="type-chip' + (t.id === state.barcode.type ? " is-active" : "") +
        '" data-barcode-type="' + t.id + '">' +
        '<span class="type-dot" style="background:' + t.tint + '"></span>' +
        '<span class="type-label">' + esc(t.label) + "</span></button>";
    }).join("");
    els("[data-barcode-type]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        state.barcode.type = b.getAttribute("data-barcode-type");
        els("[data-barcode-type]", host).forEach(function (x) {
          x.classList.toggle("is-active", x === b);
        });
        var t = barcodeType();
        var input = el("barcodeInput");
        if (input) input.placeholder = t.placeholder;
        var label = el("barcodeFieldLabel");
        if (label) {
          label.textContent = t.field === "isbn" ? "ISBN-10 or ISBN-13"
            : t.field === "ai" ? "Application Identifier"
            : "Value";
        }
        updateBarcodeNote();
      });
    });
  }

  function updateBarcodeNote() {
    var note = el("barcodeNote");
    if (!note) return;
    var v = barcodeValid();
    note.textContent = v.ok ? "Your barcode is ready to download." : v.msg;
    note.classList.toggle("is-error", !v.ok);
    note.classList.toggle("is-ok", v.ok);
    paintBarcode();
    var s = scannability(null, state.barcode.fg, state.barcode.bg, false);
    setMeter(s, s >= 0.72 ? "High Scannability" : s >= 0.45 ? "Medium Scannability" : "Low Scannability");
  }

  /* ============================================================ wiring == */
  function bindTabs() {
    els("[data-console-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        showTab(b.getAttribute("data-console-tab"));
      });
    });
  }

  function bindQrPanel() {
    var input = el("qrInput");
    if (input) {
      input.addEventListener("input", function () {
        state.qr.value = input.value;
        updateQrNote();
      });
    }
    var fg = el("qrFg");
    if (fg) fg.addEventListener("input", function () { state.qr.fg = fg.value; updateQrNote(); });
    var bg = el("qrBg");
    if (bg) bg.addEventListener("input", function () { state.qr.bg = bg.value; updateQrNote(); });
    var logo = el("qrLogo");
    if (logo) {
      logo.addEventListener("change", function () {
        var f = logo.files && logo.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () { state.qr.logo = reader.result; updateQrNote(); };
        reader.readAsDataURL(f);
      });
    }
    var clear = el("qrClear");
    if (clear) clear.addEventListener("click", function () {
      state.qr.value = ""; state.qr.logo = null;
      if (input) input.value = "";
      updateQrNote();
    });
    var dl = el("qrDownload");
    if (dl) dl.addEventListener("click", function () { exportConsole("qr", "png"); });
    var svgBtn = el("qrDownloadSvg");
    if (svgBtn) svgBtn.addEventListener("click", function () { exportConsole("qr", "svg"); });
  }

  function bindLinkPanel() {
    var input = el("linkInput");
    if (input) {
      input.addEventListener("input", function () {
        state.link.destination = input.value;
        updateLinkNote();
      });
    }
    var slug = el("linkSlug");
    if (slug) {
      slug.addEventListener("input", function () {
        state.link.slug = slug.value.replace(/[^a-z0-9-]/gi, "").toLowerCase();
        slug.value = state.link.slug;
        paintLink();
      });
    }
    var title = el("linkTitle");
    if (title) title.addEventListener("input", function () {
      state.link.title = title.value; paintLink();
    });
    var desc = el("linkDescription");
    if (desc) desc.addEventListener("input", function () {
      state.link.description = desc.value; paintLink();
    });
    var social = el("linkSocialRow");
    if (social) {
      social.innerHTML = D.SOCIAL_TARGETS.map(function (s) {
        return '<button type="button" class="social-btn" data-social="' + s.id + '" title="' +
          esc("Preview on " + s.label) + '">' + esc(s.label.charAt(0)) + "</button>";
      }).join("");
      els("[data-social]", social).forEach(function (b) {
        b.addEventListener("click", function () {
          els("[data-social]", social).forEach(function (x) {
            x.classList.toggle("is-active", x === b);
          });
          var label = el("linkSocialLabel");
          if (label) {
            var s = D.SOCIAL_TARGETS.filter(function (x) { return x.id === b.getAttribute("data-social"); })[0];
            label.textContent = s ? s.label : "Twitter";
          }
        });
      });
    }
  }

  function bindBarcodePanel() {
    var input = el("barcodeInput");
    if (input) {
      input.addEventListener("input", function () {
        state.barcode.value = input.value;
        updateBarcodeNote();
      });
    }
    var fg = el("barcodeFg");
    if (fg) fg.addEventListener("input", function () { state.barcode.fg = fg.value; updateBarcodeNote(); });
    var bg = el("barcodeBg");
    if (bg) bg.addEventListener("input", function () { state.barcode.bg = bg.value; updateBarcodeNote(); });
    var text = el("barcodeShowText");
    if (text) text.addEventListener("change", function () {
      state.barcode.showText = text.checked; updateBarcodeNote();
    });
    var margin = el("barcodeMargin");
    if (margin) margin.addEventListener("input", function () {
      state.barcode.margin = Number(margin.value); updateBarcodeNote();
    });
    var dl = el("barcodeDownload");
    if (dl) dl.addEventListener("click", function () { exportConsole("barcode", "png"); });
  }

  /* ============================================================ exports === */
  function consoleQr() {
    if (!window.QRCodeCore) return null;
    try {
      return window.QRCodeCore.create(qrPayload(), { ecLevel: state.qr.logo ? "H" : "M" });
    } catch (e) { return null; }
  }

  function consoleBars() {
    var v = barcodeValue();
    if (!v || !window.BarcodeCore) return null;
    try {
      var r = window.BarcodeCore.encode(state.barcode.type, v);
      return (r && r.bits && r.bits.length) ? r : null;
    } catch (e) { return null; }
  }

  function qrSvgText(qr) {
    var d = "";
    for (var y = 0; y < qr.size; y++) {
      for (var x = 0; x < qr.size; x++) if (qr.modules[y * qr.size + x]) d += "M" + x + " " + y + "h1v1h-1z";
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + qr.size + " " + qr.size +
      '" shape-rendering="crispEdges"><rect width="' + qr.size + '" height="' + qr.size +
      '" fill="' + state.qr.bg + '"/><path d="' + d + '" fill="' + state.qr.fg + '"/></svg>';
  }

  function barRuns(bits) {
    var bars = [], i = 0;
    while (i < bits.length) {
      if (!bits[i]) { i++; continue; }
      var s = i;
      while (i < bits.length && bits[i]) i++;
      bars.push([s, i - s]);
    }
    return bars;
  }

  function barcodeSvgText(res) {
    var bars = barRuns(res.bits);
    var body = bars.map(function (b) {
      return '<rect x="' + b[0] + '" y="0" width="' + b[1] + '" height="60"/>';
    }).join("");
    var text = state.barcode.showText
      ? '<text x="' + (res.bits.length / 2) + '" y="78" font-family="monospace" font-size="11" ' +
        'text-anchor="middle" fill="' + state.barcode.fg + '">' + esc(res.text || "") + "</text>"
      : "";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + res.bits.length + " 84" +
      '" shape-rendering="crispEdges"><rect width="' + res.bits.length + '" height="84" fill="' +
      state.barcode.bg + '"/>' + body + text + "</svg>";
  }

  function renderQrCanvas(px) {
    var qr = consoleQr();
    if (!qr || !window.QRCodeCore.render) return null;
    var c = document.createElement("canvas");
    c.width = px; c.height = px;
    var total = qr.size + 4;
    window.QRCodeCore.render(c.getContext("2d"), qr, {
      moduleSize: px / total,
      margin: 2,
      foreground: state.qr.fg,
      background: state.qr.bg,
      transparentBackground: false,
      dotShape: state.qr.shapes.dot,
      eyeShape: state.qr.shapes.eye,
      outerShape: state.qr.shapes.outer,
      clear: true
    });
    return c;
  }

  function exportConsole(group, format) {
    var EC = window.ExportCore;
    if (!EC) { window.toast("Export engine not loaded", "error"); return; }
    var fail = function (e) { window.toast("Export failed: " + (e && e.message ? e.message : e), "error"); };
    var name = (group === "barcode" ? "barcode-ai-" : "qrcode-ai-") + Date.now();

    if (group === "barcode") {
      var res = consoleBars();
      if (!res) { window.toast("Enter a value to generate a barcode first", "error"); return; }
      var opts = {
        name: name,
        background: state.barcode.bg,
        foreground: state.barcode.fg,
        title: "Barcode · " + state.barcode.type,
        caption: res.text,
        svg: function () { return barcodeSvgText(res); },
        eps: {
          kind: "bars",
          bars: barRuns(res.bits),
          width: res.bits.length,
          rows: 60,
          textHeight: state.barcode.showText ? 12 : 0,
          bottomMargin: 2,
          unit: 2
        }
      };
      var bcanvas = el("barcodeCanvas");
      if (format === "svg" || format === "eps") { EC.run(null, format, opts).catch(fail); return; }
      if (format === "print") { EC.print(bcanvas, { title: "Barcode", caption: res.text }); return; }
      EC.run(bcanvas, format, opts).catch(fail);
      return;
    }

    var qr = consoleQr();
    if (!qr) { window.toast("Enter a value to generate a QR code first", "error"); return; }
    var o = {
      name: name,
      background: state.qr.bg,
      foreground: state.qr.fg,
      title: "QR Code",
      svg: function () { return qrSvgText(qr); },
      eps: {
        kind: "modules",
        get: function (r, c) { return !!qr.modules[r * qr.size + c]; },
        size: qr.size,
        margin: 2,
        unit: 8
      }
    };
    if (format === "svg" || format === "eps") { EC.run(null, format, o).catch(fail); return; }
    var canvas = renderQrCanvas(1024) || el("qrCanvas");
    if (format === "print") { EC.print(canvas, { title: "QR Code" }); return; }
    EC.run(canvas, format, o).catch(fail);
  }

  function bindFormatTags() {
    document.querySelectorAll("[data-export-group]").forEach(function (wrap) {
      var group = wrap.getAttribute("data-export-group");
      wrap.querySelectorAll("[data-export]").forEach(function (b) {
        b.addEventListener("click", function () {
          exportConsole(group, b.getAttribute("data-export"));
        });
      });
    });
  }

  /* ============================================================= boot === */
  function boot() {
    if (!el("qrCanvas") && !el("linkPreviewCard") && !el("barcodeCanvas")) return;

    bindTabs();
    buildQrTypes();
    buildQrStyles();
    buildLinkTypes();
    buildLinkTools();
    buildBarcodeTypes();
    bindQrPanel();
    bindLinkPanel();
    bindBarcodePanel();
    bindFormatTags();

    var sheet = el("qrTypeSheet");
    if (sheet) {
      sheet.addEventListener("click", function (e) {
        if (e.target === sheet) sheet.hidden = true;
      });
    }
    var lsheet = el("linkTypeSheet");
    if (lsheet) {
      lsheet.addEventListener("click", function (e) {
        if (e.target === lsheet) lsheet.hidden = true;
      });
    }

    showTab("qr");
    paintStyleThumbs();
    window.addEventListener("resize", function () {
      paintStyleThumbs();
      if (state.tab === "qr") paintQr();
      if (state.tab === "barcode") paintBarcode();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.Console = { state: state, showTab: showTab, qrPayload: qrPayload, linkPayload: linkPayload };
})(window);
