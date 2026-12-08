/* ==========================================================================
   workspace.js — behaviour for every workspace page.

   Pages are single-document views toggled by [data-ws-view]; navigation state,
   the QR list, the analytics chart and the map all live here. Data is local
   (localStorage) because this site has no backend.
   ========================================================================== */
(function () {
  "use strict";

  var STORE = "qra-ws";

  /* --------------------------------------------------------------- store */
  var defaults = {
    links: [],
    barcodes: [],
    logos: [],
    magics: [],
    settings: {
      general: { name: "Yu Jeff", email: "yujeff@team.me", workspace: "Personal Workspace", lang: "en-US", plan: "Pro" },
      billing: { plan: "Pro", renews: "2026-12-01", seats: 1, invoices: [] },
      api: { key: "qra_live_demo_8f2c41ab9d3e", created: "2026-04-11", calls: 1284 }
    }
  };

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var v = JSON.parse(raw);
        return Object.assign({}, defaults, v, { settings: Object.assign({}, defaults.settings, v.settings) });
      }
    } catch (e) { /* fall through */ }
    return JSON.parse(JSON.stringify(defaults));
  }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(db)); } catch (e) { /* quota */ }
    renderUsage();
  }

  var db = load();
  var session = window.Session && window.Session.current();

  /* --------------------------------------------------------------- icons */
  var IC = {
    qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
    link: '<path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/>',
    barcode: '<path d="M3 5v14M6 5v14M10 5v10M13 5v14M17 5v10M20 5v14"/>',
    sparkles: '<path d="M12 3l1.8 4.6L18.4 9l-4.6 1.8L12 15.4l-1.8-4.6L5.6 9l4.6-1.4z"/><path d="M18 15l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
    wand: '<path d="M15 4V2m0 20v-2M9 9h2M20 9h2M17.8 11.8L19 13M15 9h0M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 010 18a15 15 0 010-18"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',
    tag: '<path d="M20.6 13.4L12 22l-9-9V3h10z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    webhook: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5L6.5 17M12 11.5L17.5 17"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.7 1.7 0 008 19.4a1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H2a2 2 0 110-4h.1A1.7 1.7 0 004.6 8a1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V2a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H22a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    chevUp: '<path d="M6 15l6-6 6 6"/>',
    filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
    scan: '<path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3"/>',
    click: '<path d="M9 11l-6 2 7 3 3 7 2-6"/><path d="M14 3l7 7-4 1-4 4-1 4-6-6 4-1 4-4z"/>',
    bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 113.5 2.3c-.6.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/>',
    upload: '<path d="M12 16V4m0 0L8 8m4-4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
    down: '<path d="M12 4v12m0 0l-4-4m4 4l4-4"/><path d="M4 18v2h16v-2"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
    users: '<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.9"/>'
  };

  function svg(path, size) {
    return '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 24 24" ' +
      'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
      'stroke-linejoin="round"><path d="' + path + '"/></svg>';
  }

  function el(sel, root) { return (root || document).querySelector(sel); }
  function els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* --------------------------------------------------------------- charts */
  /** 14-day scan series seeded so the shape looks organic but stays stable. */
  function series() {
    var seed = 20261022;
    var rnd = function () {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    var out = [];
    for (var i = 13; i >= 0; i--) {
      var d = new Date(2026, 9, 22 - i);
      out.push({
        label: "Oct " + d.getDate(),
        value: Math.round(120 + rnd() * 380)
      });
    }
    return out;
  }

  function drawLineChart(canvas) {
    if (!canvas) return;
    var data = series();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 600;
    var h = canvas.clientHeight || 190;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var max = Math.max.apply(null, data.map(function (d) { return d.value; })) * 1.15;
    var padY = 14;
    var stepX = w / (data.length - 1);

    // grid
    ctx.strokeStyle = "rgba(255,255,255,.05)";
    ctx.lineWidth = 1;
    for (var g = 0; g <= 4; g++) {
      var gy = padY + (h - padY * 2) * (g / 4);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    var pts = data.map(function (d, i) {
      return [i * stepX, h - padY - (d.value / max) * (h - padY * 2)];
    });

    // area fill
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(124,92,255,.28)");
    grad.addColorStop(1, "rgba(124,92,255,0)");
    ctx.beginPath();
    ctx.moveTo(pts[0][0], h);
    pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.lineTo(pts[pts.length - 1][0], h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // line
    ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.stroke();

    // last-point dot
    var last = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(last[0], last[1], 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#22d3ee";
    ctx.fill();
  }

  /** Simplified world map: dot-matrix land masses, not a real projection. */
  function drawMap(canvas) {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || 800;
    var h = canvas.clientHeight || 190;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // coarse continent outlines in normalised coordinates
    var LAND = [
      [[0.06,0.22],[0.14,0.16],[0.22,0.20],[0.24,0.30],[0.19,0.36],[0.16,0.46],[0.11,0.44],[0.07,0.34]],
      [[0.22,0.52],[0.27,0.56],[0.28,0.66],[0.24,0.84],[0.20,0.80],[0.19,0.64]],
      [[0.44,0.20],[0.52,0.16],[0.58,0.22],[0.56,0.32],[0.50,0.34],[0.45,0.28]],
      [[0.48,0.38],[0.55,0.36],[0.58,0.46],[0.55,0.60],[0.50,0.66],[0.47,0.54]],
      [[0.58,0.18],[0.72,0.14],[0.86,0.20],[0.90,0.30],[0.84,0.38],[0.70,0.36],[0.60,0.30]],
      [[0.66,0.40],[0.74,0.38],[0.80,0.48],[0.78,0.62],[0.72,0.68],[0.68,0.56]],
      [[0.86,0.62],[0.92,0.60],[0.94,0.70],[0.88,0.74]],
      [[0.40,0.80],[0.46,0.78],[0.48,0.86],[0.42,0.88]]
    ];

    var step = 5;
    ctx.fillStyle = "rgba(255,255,255,.11)";
    LAND.forEach(function (poly) {
      var minX = Math.min.apply(null, poly.map(function (p) { return p[0]; }));
      var maxX = Math.max.apply(null, poly.map(function (p) { return p[0]; }));
      var minY = Math.min.apply(null, poly.map(function (p) { return p[1]; }));
      var maxY = Math.max.apply(null, poly.map(function (p) { return p[1]; }));
      for (var py = minY; py <= maxY; py += 0.016) {
        for (var px = minX; px <= maxX; px += 0.014) {
          if (pointInPoly(px, py, poly)) {
            ctx.beginPath();
            ctx.arc(px * w, py * h, 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    });

    // scan hotspots
    var HOT = [[0.19, 0.30, 5], [0.30, 0.28, 3], [0.51, 0.26, 4], [0.53, 0.46, 3],
               [0.72, 0.30, 6], [0.74, 0.55, 4], [0.86, 0.66, 2], [0.80, 0.72, 2]];
    HOT.forEach(function (p) {
      var g = ctx.createRadialGradient(p[0] * w, p[1] * h, 0, p[0] * w, p[1] * h, 18);
      g.addColorStop(0, "rgba(34,211,238,.55)");
      g.addColorStop(1, "rgba(34,211,238,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p[0] * w, p[1] * h, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22d3ee";
      ctx.beginPath();
      ctx.arc(p[0] * w, p[1] * h, p[2] * 0.7, 0, Math.PI * 2);
      ctx.fill();
    });
    void step;
  }

  function pointInPoly(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  /* ------------------------------------------------------------- routing */
  function show(view) {
    var found = false;
    els("[data-ws-view]").forEach(function (v) {
      var on = v.getAttribute("data-ws-view") === view;
      v.hidden = !on;
      if (on) found = true;
    });
    if (!found) return;

    els("[data-ws-nav]").forEach(function (n) {
      n.classList.toggle("is-active", n.getAttribute("data-ws-nav") === view);
    });

    var meta = VIEW_META[view];
    var title = el("[data-ws-title]");
    if (title && meta) title.textContent = meta.title;

    if (view === "analytics") {
      drawLineChart(el("[data-ws-chart]"));
      drawMap(el("[data-ws-map]"));
    }
    if (view === "settings") renderUsage();
    if (view === "logos") renderLogos();
    if (view === "magics") renderMagics();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  var VIEW_META = {
    codes: { title: "QR Codes" },
    links: { title: "Smart Links" },
    barcodes: { title: "Barcodes" },
    logos: { title: "Logos Diffusion" },
    magics: { title: "QR Magics" },
    analytics: { title: "Analytics" },
    domains: { title: "Domains" },
    api: { title: "API" },
    settings: { title: "Settings" }
  };

  /* ------------------------------------------------------- usage limits */
  // 原来 used 恒为 0，配额条只是装饰。改为从工作区实际数据计算，
  // 每次 save() 后都会重新渲染，创建/删除记录会真实反映在用量上。
  function usageLimits() {
    return [
      { key: "ai", title: "AI Generation", total: 5, note: "Unlimited on Pro",
        used: (db.logos || []).length + (db.magics || []).length },
      { key: "qr", title: "QR Code", total: 3, note: "",
        used: (db.codes || db.qr || []).length },
      { key: "links", title: "Smart Links", total: 3, note: "",
        used: (db.links || []).length },
      { key: "barcodes", title: "Barcodes", total: 3, note: "",
        used: (db.barcodes || []).length }
    ];
  }

  function renderUsage() {
    var host = el("[data-ws-usage]");
    if (!host) return;
    host.innerHTML = usageLimits().map(function (l) {
      var pct = (l.used / l.total) * 100;
      var full = pct >= 100;
      return '<div class="ws-meter">' +
        '<div class="ws-meter-head">' +
        '<span class="ws-meter-title">' + esc(l.title) +
        (l.note ? ' <span style="color:var(--ws-faint);font-weight:400">· ' + esc(l.note) + "</span>" : "") +
        "</span>" +
        '<span class="ws-meter-count">' + l.used + " / " + l.total + "</span></div>" +
        '<div class="ws-meter-bar"><i class="ws-meter-fill' + (full ? " is-full" : "") +
        '" style="width:' + pct + '%"></i></div></div>';
    }).join("");
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* ------------------------------------------------------------- logos */
  function renderLogos() {
    var host = el("[data-ws-logos]");
    if (!host) return;
    if (!db.logos.length) {
      host.innerHTML =
        '<div class="ws-upload" data-ws-upload>' +
        '<span class="ws-upload-plus">' + svg(IC.plus, 20) + "</span></div>" +
        '<p style="font-size:12.5px;color:var(--ws-faint);margin-top:14px;max-width:320px;text-align:center">' +
        "Upload a logo and it will be diffused into a scannable pattern. " +
        "PNG, JPG or WebP up to 4 MB.</p>";
      bindUpload(host);
      return;
    }
    host.innerHTML = db.logos.map(function (l, i) {
      return '<div style="text-align:center">' +
        '<div class="ws-upload has-image" style="cursor:default"><img src="' + l.data + '" alt="' + esc(l.name) + '"></div>' +
        '<p style="font-size:11.5px;color:var(--ws-faint);margin-top:8px">' + esc(l.name) + "</p>" +
        '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-ws-logo-del="' + i + '" style="margin-top:6px">Remove</button>' +
        "</div>";
    }).join("");
    els("[data-ws-logo-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        db.logos.splice(Number(b.getAttribute("data-ws-logo-del")), 1);
        save();
        renderLogos();
      });
    });
  }

  function bindUpload(host) {
    var tile = host.querySelector("[data-ws-upload]");
    if (!tile) return;
    tile.addEventListener("click", function () {
      var input = document.createElement("input");
      input.type = "file";
      input.accept = "image/png,image/jpeg,image/webp,image/svg+xml";
      input.addEventListener("change", function () {
        var f = input.files && input.files[0];
        if (!f) return;
        if (f.size > 4 * 1024 * 1024) { window.toast("Image must be under 4 MB", "error"); return; }
        var reader = new FileReader();
        reader.onload = function () {
          db.logos.push({ name: f.name, data: reader.result, at: Date.now() });
          save();
          renderLogos();
          window.toast("Logo diffused — " + f.name, "success");
        };
        reader.readAsDataURL(f);
      });
      input.click();
    });
  }

  /* ------------------------------------------------------------ magics */
  function renderMagics() {
    var host = el("[data-ws-magics]");
    if (!host) return;
    if (host.dataset.ready === "1") return;
    host.dataset.ready = "1";
    if (!window.QRCodeCore) return;

    host.innerHTML = "";
    for (var i = 0; i < 5; i++) {
      var card = document.createElement("div");
      card.className = "ws-magic-card";
      var cv = document.createElement("canvas");
      cv.width = 300; cv.height = 440;
      card.appendChild(cv);
      host.appendChild(card);

      var qr;
      try { qr = window.QRCodeCore.create((window.SITE_CONFIG && window.SITE_CONFIG.siteUrl || "") + "/magic/" + (i + 1), { ecLevel: "Q" }); }
      catch (e) { continue; }

      var ctx = cv.getContext("2d");
      var palettes = [
        ["#0b2a5b", "#1e6fd9", "#7dd3fc"],
        ["#2b1055", "#7c3aed", "#f0abfc"],
        ["#052e2b", "#0d9488", "#5eead4"],
        ["#3b1a05", "#ea580c", "#fdba74"],
        ["#1a1033", "#6d28d9", "#c4b5fd"]
      ][i];
      // background wash
      var g = ctx.createLinearGradient(0, 0, 300, 440);
      g.addColorStop(0, palettes[0]);
      g.addColorStop(1, palettes[1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 300, 440);
      // scattered light blobs
      for (var b = 0; b < 26; b++) {
        var bg = ctx.createRadialGradient(
          Math.random() * 300, Math.random() * 440, 0,
          Math.random() * 300, Math.random() * 440, 20 + Math.random() * 40
        );
        bg.addColorStop(0, palettes[2] + "55");
        bg.addColorStop(1, palettes[2] + "00");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 300, 440);
      }
      // QR core
      var off = document.createElement("canvas");
      off.width = off.height = 210;
      window.QRCodeCore.render(off.getContext("2d"), qr, {
        moduleSize: 210 / (qr.size + 8), margin: 4,
        foreground: "#ffffff", background: "#00000000",
        transparentBackground: true,
        dotShape: i % 2 ? "star" : "dot",
        eyeShape: "circle"
      });
      ctx.drawImage(off, (300 - 210) / 2, (440 - 210) / 2);
    }
  }

  /* ------------------------------------------------------------- boot */
  function boot() {
    if (!el("[data-ws-nav]")) return;

    els("[data-ws-nav]").forEach(function (n) {
      n.addEventListener("click", function (e) {
        if (e.target.closest("[data-ws-plus]")) return;
        show(n.getAttribute("data-ws-nav"));
        var rail = el("[data-ws-rail]");
        if (rail) rail.classList.remove("is-open");
        var scrim = el("[data-ws-scrim]");
        if (scrim) scrim.classList.remove("is-open");
      });
    });

    els("[data-ws-plus]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        window.toast("New " + b.getAttribute("data-ws-plus") + " — the wizard opens here in the full build", "success");
      });
    });

    var burger = el("[data-ws-burger]");
    if (burger) {
      burger.addEventListener("click", function () {
        var rail = el("[data-ws-rail]");
        var scrim = el("[data-ws-scrim]");
        if (rail) rail.classList.toggle("is-open");
        if (scrim) scrim.classList.toggle("is-open");
      });
    }
    var scrim = el("[data-ws-scrim]");
    if (scrim) {
      scrim.addEventListener("click", function () {
        var rail = el("[data-ws-rail]");
        if (rail) rail.classList.remove("is-open");
        scrim.classList.remove("is-open");
      });
    }

    // tabs inside pages
    els("[data-ws-tabgroup]").forEach(function (group) {
      var tabs = els("[data-ws-tab]", group);
      tabs.forEach(function (t) {
        t.addEventListener("click", function () {
          tabs.forEach(function (x) { x.classList.toggle("is-active", x === t); });
          var key = t.getAttribute("data-ws-tab");
          var scope = document.querySelector(group.getAttribute("data-ws-tabgroup"));
          if (scope) {
            els("[data-ws-tabpanel]", scope).forEach(function (p) {
              p.hidden = p.getAttribute("data-panel") !== key;
            });
          }
        });
      });
    });

    // API accordion
    els("[data-ws-acc]").forEach(function (a) {
      a.addEventListener("click", function () {
        var open = a.classList.toggle("is-open");
        var sub = a.nextElementSibling;
        if (sub) sub.hidden = !open;
      });
    });

    var themeBtn = el("[data-ws-theme]");
    if (themeBtn) {
      themeBtn.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("qra-theme", next); } catch (e) { /* ignore */ }
      });
    }

    // header upload button drives the same hidden file input
    var upBtn = el("[data-logo-upload-btn]");
    var upInput = el("#logoUpload");
    if (upBtn && upInput) {
      upBtn.addEventListener("click", function () { upInput.click(); });
      upInput.addEventListener("change", function () {
        var f = upInput.files && upInput.files[0];
        if (!f) return;
        if (f.size > 4 * 1024 * 1024) { window.toast("Image must be under 4 MB", "error"); return; }
        var reader = new FileReader();
        reader.onload = function () {
          db.logos.push({ name: f.name, data: reader.result, at: Date.now() });
          save();
          renderLogos();
          window.toast("Logo diffused — " + f.name, "success");
        };
        reader.readAsDataURL(f);
      });
    }

    // count-up animation for the analytics stat cards
    function animateCounts() {
      els("[data-count]").forEach(function (node) {
        var target = Number(node.getAttribute("data-count"));
        var start = performance.now();
        var dur = 900;
        function tick(now) {
          var p = Math.min(1, (now - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          node.textContent = Math.round(target * eased).toLocaleString("en-US");
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }
    var origShow = show;
    show = function (v) {
      origShow(v);
      if (v === "analytics") animateCounts();
    };

    // account chip reflects the signed-in session
    if (session) {
      els("[data-ws-name]").forEach(function (n) { n.textContent = session.name; });
      els("[data-ws-email]").forEach(function (n) { n.textContent = session.email; });
      els("[data-ws-role]").forEach(function (n) {
        n.textContent = window.Session.roleLabel(session.role);
      });
      els("[data-ws-plan]").forEach(function (n) { n.textContent = session.plan || "Free"; });
      var initials = (session.name || "?").split(" ").map(function (w) { return w[0]; })
        .join("").slice(0, 2).toUpperCase();
      els("[data-ws-avatar]").forEach(function (n) { n.textContent = initials; });
    }

    var copyBtn = el("[data-copy-key]");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var key = el(".ws-row-val");
        if (navigator.clipboard) {
          navigator.clipboard.writeText("qra_live_demo_8f2c41ab9d3e").then(function () {
            window.toast("API key copied", "success");
          });
        }
        void key;
      });
    }

    renderUsage();
    renderLogos();
    renderMagics();

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        drawLineChart(el("[data-ws-chart]"));
        drawMap(el("[data-ws-map]"));
      }, 200);
    });

    // deep-link support: ?view=analytics
    var q = new URLSearchParams(location.search).get("view");
    show(q || "codes");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.WS = { db: db, save: save, show: show, svg: svg, IC: IC, usage: usageLimits, drawLineChart: drawLineChart, drawMap: drawMap };
})();