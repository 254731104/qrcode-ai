/* ==========================================================================
   links.js — Smart Links workspace module.

   Covers the full behaviour implied by the route module
   (links.*.js): UTM builder, password gate, expiry calendar, iOS/Android/
   web routing, multiple destinations, tags, folders, click history, share
   dialog, duplicate, archive, CSV import/export.

   Data lives in localStorage under the shared workspace store.
   ========================================================================== */
(function () {
  "use strict";

  var L = window.WSLogic;
  var STORE = "qra-ws";

  function el(sel, root) { return (root || document).querySelector(sel); }
  function els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var v = JSON.parse(raw);
        if (!v.links) v.links = [];
        if (!v.folders) v.folders = ["Campaigns", "Print", "Product"];
        return v;
      }
    } catch (e) { /* fall through */ }
    return { links: [], folders: ["Campaigns", "Print", "Product"] };
  }

  var db = load();

  function save() {
    try {
      var all = JSON.parse(localStorage.getItem(STORE) || "{}");
      all.links = db.links;
      all.folders = db.folders;
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) { /* quota */ }
  }

  /* --------------------------------------------------------------- seed */
  function seed() {
    if (db.links.length) return;
    var base = Date.now();
    var demo = [
      {
        name: "Spring menu", slug: "spring-menu",
        destination: "https://example.com/menu?utm_source=print&utm_medium=qr&utm_campaign=spring",
        tags: ["print", "seasonal"], folder: "Campaigns",
        clicks: 612, createdAt: base - 86400000 * 12,
        routes: { ios: "https://apps.apple.com/app/example", android: "https://play.google.com/store/apps/example" }
      },
      {
        name: "Storefront WiFi", slug: "wifi",
        destination: "https://example.com/wifi", tags: ["store"], folder: "Print",
        clicks: 488, createdAt: base - 86400000 * 26
      },
      {
        name: "Product brochure", slug: "brochure",
        destination: "https://example.com/brochure", tags: ["pdf", "leaflet"], folder: "Product",
        clicks: 296, createdAt: base - 86400000 * 41
      },
      {
        name: "Feedback survey", slug: "survey-2026",
        destination: "https://example.com/survey", tags: ["nps"], folder: "Campaigns",
        clicks: 154, createdAt: base - 86400000 * 6
      },
      {
        name: "App download", slug: "app",
        destination: "https://example.com/app", tags: [], folder: "Product",
        clicks: 92, createdAt: base - 86400000 * 3,
        routes: { ios: "https://apps.apple.com/app/example", android: "https://play.google.com/store/apps/example" }
      }
    ];
    db.links = demo.map(function (d, i) {
      d.id = "sl_" + (i + 1);
      d.clicks = d.clicks || 0;
      d.archived = false;
      d.broken = false;
      d.password = "";
      d.expiresAt = "";
      d.startsAt = "";
      d.destinations = d.destinations || [];
      return d;
    });
    save();
  }

  /* ---------------------------------------------------------- list state */
  var view = {
    q: "",
    status: "all",
    sort: "recent",
    folder: "all",
    page: 1,
    perPage: 8
  };

  function statusOf(link) { return L.deriveStatus(link); }

  function filtered() {
    var q = view.q.trim().toLowerCase();
    var list = db.links.filter(function (l) {
      if (view.status !== "all" && statusOf(l) !== view.status) return false;
      if (view.folder !== "all" && (l.folder || "") !== view.folder) return false;
      if (!q) return true;
      return (l.name + " " + l.slug + " " + l.destination + " " + (l.tags || []).join(" "))
        .toLowerCase().indexOf(q) >= 0;
    });
    list.sort(function (a, b) {
      if (view.sort === "clicks") return (b.clicks || 0) - (a.clicks || 0);
      if (view.sort === "name") return String(a.name).localeCompare(String(b.name));
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return list;
  }

  /* ------------------------------------------------------------- render */
  function fmtDate(ts) {
    if (!ts) return "—";
    var d = new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function statusBadge(l) {
    var s = statusOf(l);
    var label = { active: "Active", scheduled: "Scheduled", expired: "Expired", broken: "Broken", archived: "Archived" }[s];
    return '<span class="ws-badge is-' + s + '">' + esc(label) + "</span>";
  }

  function render() {
    var host = el("[data-links-list]");
    if (!host) return;

    var list = filtered();
    var pages = Math.max(1, Math.ceil(list.length / view.perPage));
    if (view.page > pages) view.page = pages;
    var slice = list.slice((view.page - 1) * view.perPage, view.page * view.perPage);

    if (!db.links.length) {
      host.innerHTML =
        '<div class="ws-empty">' +
        '<span class="ws-empty-icon">' + L && "" + "</span>" +
        '<h3>No smart links yet</h3>' +
        "<p>A smart link stores a redirect, so you can retarget a printed code without reprinting it.</p>" +
        '<button class="ws-btn" data-links-new>Create your first smart link</button>' +
        "</div>";
      bindEmpty(host);
      return;
    }

    if (!list.length) {
      host.innerHTML =
        '<div class="ws-empty"><h3>No matching smart links</h3>' +
        "<p>Try a different search term or clear the filters.</p>" +
        '<button class="ws-btn ws-btn--ghost" data-links-clear>Clear filters</button></div>';
      var clr = el("[data-links-clear]", host);
      if (clr) clr.addEventListener("click", function () {
        view.q = ""; view.status = "all"; view.folder = "all"; view.page = 1;
        syncControls(); render();
      });
      return;
    }

    var rows = slice.map(function (l) {
      var short = L.buildShortUrl(l.domain || L.DEFAULT_DOMAIN, l.slug);
      var exp = L.msToExpiry(l);
      var flags = [];
      if (l.password) flags.push('<span class="ws-flag" title="Password protected">🔒</span>');
      if (l.expiresAt) flags.push('<span class="ws-flag" title="Expires ' + esc(fmtDate(l.expiresAt)) + '">⏱</span>');
      if (l.routes && (l.routes.ios || l.routes.android)) flags.push('<span class="ws-flag" title="Platform routing">⇄</span>');
      if ((l.destinations || []).length) flags.push('<span class="ws-flag" title="Multiple destinations">⑂</span>');
      if ((l.tags || []).length) flags.push('<span class="ws-flag" title="Tags">#</span>');

      return '<tr data-link-row="' + esc(l.id) + '">' +
        '<td><button class="ws-link-name" data-link-edit="' + esc(l.id) + '">' + esc(l.name) + "</button>" +
        '<div class="ws-cell-sub">' + esc(short) + " " + flags.join(" ") + "</div></td>" +
        '<td class="ws-cell-dest" title="' + esc(l.destination) + '">' + esc(l.destination) + "</td>" +
        '<td class="ws-num">' + fmtNum(l.clicks) + "</td>" +
        "<td>" + statusBadge(l) + (exp !== null && exp > 0 ? '<div class="ws-cell-sub">' + Math.ceil(exp / 86400000) + "d left</div>" : "") + "</td>" +
        '<td class="ws-cell-sub">' + esc(fmtDate(l.createdAt)) + "</td>" +
        '<td class="ws-row-actions">' +
        '<button class="ws-icon-btn" data-link-copy="' + esc(l.id) + '" title="Copy link" aria-label="Copy link">⧉</button>' +
        '<button class="ws-icon-btn" data-link-share="' + esc(l.id) + '" title="Share" aria-label="Share">↗</button>' +
        '<button class="ws-icon-btn" data-link-hist="' + esc(l.id) + '" title="History" aria-label="History">⟲</button>' +
        '<button class="ws-icon-btn" data-link-menu="' + esc(l.id) + '" title="More" aria-label="More">⋯</button>' +
        "</td></tr>";
    }).join("");

    host.innerHTML =
      '<div class="ws-table-wrap"><table class="ws-table"><thead><tr>' +
      "<th>Name</th><th>Destination</th><th class=\"ws-num\">Clicks</th><th>Status</th><th>Created</th><th></th>" +
      "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<div class="ws-pager">' +
      '<span class="ws-pager-info">' + list.length + " link" + (list.length === 1 ? "" : "s") +
      " · page " + view.page + " / " + pages + "</span>" +
      '<div class="ws-pager-btns">' +
      '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-page-prev' + (view.page <= 1 ? " disabled" : "") + ">Previous</button>" +
      '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-page-next' + (view.page >= pages ? " disabled" : "") + ">Next</button>" +
      "</div></div>";

    bindRows(host);
  }

  function bindEmpty(host) {
    var b = el("[data-links-new]", host);
    if (b) b.addEventListener("click", function () { openEditor(null); });
  }

  function bindRows(host) {
    els("[data-link-edit]", host).forEach(function (b) {
      b.addEventListener("click", function () { openEditor(b.getAttribute("data-link-edit")); });
    });
    els("[data-link-copy]", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var l = find(b.getAttribute("data-link-copy"));
        if (!l) return;
        WSDialog.copy(L.buildShortUrl(l.domain || L.DEFAULT_DOMAIN, l.slug), "Short link copied");
      });
    });
    els("[data-link-share]", host).forEach(function (b) {
      b.addEventListener("click", function () { openShare(b.getAttribute("data-link-share")); });
    });
    els("[data-link-hist]", host).forEach(function (b) {
      b.addEventListener("click", function () { openHistory(b.getAttribute("data-link-hist")); });
    });
    els("[data-link-menu]", host).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        openRowMenu(b.getAttribute("data-link-menu"), b);
      });
    });
    var prev = el("[data-page-prev]", host);
    var next = el("[data-page-next]", host);
    if (prev) prev.addEventListener("click", function () { if (view.page > 1) { view.page--; render(); } });
    if (next) next.addEventListener("click", function () { view.page++; render(); });
  }

  function find(id) {
    for (var i = 0; i < db.links.length; i++) if (db.links[i].id === id) return db.links[i];
    return null;
  }

  /* ------------------------------------------------------------ dialogs */
  function field(label, name, value, opts) {
    opts = opts || {};
    if (opts.type === "checkbox") {
      return '<label class="ws-check"><input type="checkbox" name="' + name + '"' +
        (value ? " checked" : "") + "><span>" + esc(label) + "</span></label>";
    }
    if (opts.type === "select") {
      return '<label class="ws-field"><span class="ws-label">' + esc(label) + "</span>" +
        '<select class="ws-input" name="' + name + '">' +
        opts.options.map(function (o) {
          var val = o.value !== undefined ? o.value : o;
          var lab = o.label !== undefined ? o.label : o;
          return '<option value="' + esc(val) + '"' + (String(val) === String(value) ? " selected" : "") + ">" + esc(lab) + "</option>";
        }).join("") + "</select>" +
        (opts.hint ? '<span class="ws-hint">' + esc(opts.hint) + "</span>" : "") + "</label>";
    }
    return '<label class="ws-field"><span class="ws-label">' + esc(label) + "</span>" +
      '<input class="ws-input" type="' + (opts.type || "text") + '" name="' + name + '" value="' +
      esc(value == null ? "" : value) + '" placeholder="' + esc(opts.placeholder || "") + '"' +
      (opts.autocomplete ? ' autocomplete="' + opts.autocomplete + '"' : "") + ">" +
      (opts.hint ? '<span class="ws-hint">' + esc(opts.hint) + "</span>" : "") + "</label>";
  }

  /* ---------------------------------------------------------- link editor */
  function openEditor(id) {
    var l = id ? find(id) : null;
    var isNew = !l;
    var d = l || {
      name: "", slug: "", destination: "", tags: [], folder: db.folders[0] || "",
      routes: {}, destinations: [], password: "", expiresAt: "", startsAt: "",
      domain: L.DEFAULT_DOMAIN, clicks: 0, createdAt: Date.now()
    };

    var body =
      '<div class="ws-form-grid">' +
      field("Name", "name", d.name, { placeholder: "Spring menu" }) +
      field("Short code", "slug", d.slug, { placeholder: "spring-menu", hint: "Used in the short link: " + L.buildShortUrl(d.domain || L.DEFAULT_DOMAIN, d.slug || "…") }) +
      field("Destination URL", "destination", d.destination, { type: "url", placeholder: "https://example.com/menu" }) +
      field("Folder", "folder", d.folder, { type: "select", options: db.folders }) +
      "</div>" +

      '<div class="ws-form-section"><h4>UTM parameters</h4><div class="ws-form-grid">' +
      L.UTM_KEYS.map(function (k) {
        var short = k.replace("utm_", "");
        return field(short.charAt(0).toUpperCase() + short.slice(1), k, L.parseUtm(d.destination)[k]);
      }).join("") +
      "</div></div>" +

      '<div class="ws-form-section"><h4>Platform routing</h4>' +
      '<p class="ws-form-note">Send iOS and Android visitors to a different destination than everyone else.</p>' +
      '<div class="ws-form-grid">' +
      field("iOS destination", "route_ios", (d.routes || {}).ios, { type: "url", placeholder: "https://apps.apple.com/…" }) +
      field("Android destination", "route_android", (d.routes || {}).android, { type: "url", placeholder: "https://play.google.com/…" }) +
      "</div></div>" +

      '<div class="ws-form-section"><h4>Multiple destinations</h4>' +
      '<p class="ws-form-note">Split traffic across variants. Leave empty to use a single destination.</p>' +
      '<div data-variant-list>' + variantRows(d.destinations || []) + "</div>" +
      '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-add-variant>+ Add variant</button></div>' +

      '<div class="ws-form-section"><h4>Access control</h4><div class="ws-form-grid">' +
      field("Password", "password", d.password, { type: "password", placeholder: "Optional", hint: "Visitors must enter this before redirecting." }) +
      field("Starts at", "startsAt", d.startsAt, { type: "datetime-local" }) +
      field("Expires at", "expiresAt", d.expiresAt, { type: "datetime-local" }) +
      field("Tags", "tags", (d.tags || []).join(", "), { placeholder: "print, seasonal", hint: "Comma separated." }) +
      "</div></div>" +

      (isNew ? "" :
        '<div class="ws-form-section"><h4>Statistics</h4><div class="ws-form-grid">' +
        '<div class="ws-stat-inline"><span>Clicks</span><strong>' + fmtNum(d.clicks) + "</strong></div>" +
        '<div class="ws-stat-inline"><span>Created</span><strong>' + esc(fmtDate(d.createdAt)) + "</strong></div>" +
        "</div></div>");

    var footer =
      (isNew ? "" : '<button class="ws-btn ws-btn--ghost ws-btn--danger" data-del-link>Delete</button>') +
      '<span style="flex:1"></span>' +
      '<button class="ws-btn ws-btn--ghost" data-dialog-close>Cancel</button>' +
      '<button class="ws-btn ws-btn--brand" data-save-link>' + (isNew ? "Create smart link" : "Save changes") + "</button>";

    var ov = WSDialog.open(isNew ? "New smart link" : "Edit smart link", body, footer, true);

    var addV = el("[data-add-variant]", ov);
    if (addV) {
      addV.addEventListener("click", function () {
        var host = el("[data-variant-list]", ov);
        host.insertAdjacentHTML("beforeend", variantRows([{ url: "", weight: 50 }]));
      });
    }

    els("[data-del-variant]", ov).forEach(function (b) {
      b.addEventListener("click", function () {
        b.closest("[data-variant-row]").remove();
      });
    });

    var del = el("[data-del-link]", ov);
    if (del) del.addEventListener("click", function () { confirmDelete(l); });

    var save = el("[data-save-link]", ov);
    if (save) save.addEventListener("click", function () { commitEditor(ov, l, isNew); });
  }

  function variantRows(list) {
    if (!list.length) return "";
    return list.map(function (v, i) {
      return '<div class="ws-variant" data-variant-row>' +
        '<input class="ws-input" placeholder="https://variant-' + (i + 1) + ".example.com" + '" data-v-url value="' + esc(v.url || "") + '">' +
        '<input class="ws-input ws-input--num" type="number" min="0" max="100" placeholder="%" data-v-weight value="' + (v.weight == null ? 50 : v.weight) + '">' +
        '<button class="ws-icon-btn" data-del-variant aria-label="Remove variant">✕</button>' +
        "</div>";
    }).join("");
  }

  function readForm(ov) {
    function val(name) {
      var n = el("[name='" + name + "']", ov);
      return n ? String(n.value || "").trim() : "";
    }
    var variants = [];
    els("[data-variant-row]", ov).forEach(function (row) {
      var u = el("[data-v-url]", row);
      var w = el("[data-v-weight]", row);
      if (u && u.value.trim()) {
        variants.push({ url: u.value.trim(), weight: Number(w && w.value) || 0 });
      }
    });
    return {
      name: val("name"),
      slug: val("slug"),
      destination: val("destination"),
      folder: val("folder"),
      password: val("password"),
      startsAt: val("startsAt"),
      expiresAt: val("expiresAt"),
      tags: val("tags").split(",").map(function (t) { return t.trim(); }).filter(Boolean),
      routes: { ios: val("route_ios"), android: val("route_android") },
      destinations: variants
    };
  }

  function commitEditor(ov, existing, isNew) {
    var f = readForm(ov);
    if (!f.name) { window.toast("Give the link a name", "error"); return; }
    if (!f.destination && !f.routes.ios && !f.routes.android) {
      window.toast("A destination URL is required", "error"); return;
    }
    if (!f.slug) f.slug = L.slugify(f.name) || L.randomSlug(6);

    var clash = db.links.some(function (x) {
      return x.slug === f.slug && (!existing || x.id !== existing.id);
    });
    if (clash) { window.toast("That short code is already taken", "error"); return; }

    // UTM fields overwrite the destination query.
    var utm = {};
    L.UTM_KEYS.forEach(function (k) {
      var n = el("[name='" + k + "']", ov);
      if (n && n.value.trim()) utm[k] = n.value.trim();
    });
    var destination = L.applyUtm(f.destination, utm);

    if (isNew) {
      db.links.unshift({
        id: "sl_" + Date.now().toString(36),
        name: f.name, slug: f.slug, destination: destination,
        folder: f.folder, tags: f.tags, routes: f.routes, destinations: f.destinations,
        password: f.password, startsAt: f.startsAt, expiresAt: f.expiresAt,
        domain: L.DEFAULT_DOMAIN, clicks: 0, createdAt: Date.now(),
        archived: false, broken: false
      });
      window.toast("Smart link created — " + L.buildShortUrl(L.DEFAULT_DOMAIN, f.slug), "success");
    } else {
      existing.name = f.name;
      existing.slug = f.slug;
      existing.destination = destination;
      existing.folder = f.folder;
      existing.tags = f.tags;
      existing.routes = f.routes;
      existing.destinations = f.destinations;
      existing.password = f.password;
      existing.startsAt = f.startsAt;
      existing.expiresAt = f.expiresAt;
      window.toast("Smart link updated", "success");
    }
    save();
    WSDialog.close();
    render();
    syncControls();
  }

  function confirmDelete(l) {
    if (!l) return;
    var ov = WSDialog.open("Delete smart link",
      '<p class="ws-form-note">Deleting <strong>' + esc(l.name) + "</strong> stops its short link from resolving. " +
      "Printed QR codes pointing at it will show a broken destination. This cannot be undone.</p>",
      '<span style="flex:1"></span><button class="ws-btn ws-btn--ghost" data-dialog-close>Cancel</button>' +
      '<button class="ws-btn ws-btn--danger" data-confirm-del>Delete link</button>');
    var c = el("[data-confirm-del]", ov);
    if (c) c.addEventListener("click", function () {
      db.links = db.links.filter(function (x) { return x.id !== l.id; });
      save(); WSDialog.close(); render();
      window.toast("Smart link deleted", "success");
    });
  }

  /* ------------------------------------------------------------ row menu */
  function openRowMenu(id, anchor) {
    var l = find(id);
    if (!l) return;
    WSDialog.menu(anchor, [
      { key: "edit", label: "Edit link" },
      { key: "duplicate", label: "Duplicate" },
      { key: "copy", label: "Copy short link" },
      { key: "share", label: "Share…" },
      { key: "history", label: "Click history" },
      { key: "archive", label: l.archived ? "Unarchive" : "Archive" },
      { key: "delete", label: "Delete", danger: true }
    ], function (key) {
      if (key === "edit") openEditor(l.id);
      else if (key === "duplicate") duplicate(l);
      else if (key === "copy") WSDialog.copy(L.buildShortUrl(l.domain || L.DEFAULT_DOMAIN, l.slug), "Short link copied");
      else if (key === "share") openShare(l.id);
      else if (key === "history") openHistory(l.id);
      else if (key === "archive") {
        l.archived = !l.archived; save(); render();
        window.toast(l.archived ? "Link archived" : "Link restored", "success");
      } else if (key === "delete") confirmDelete(l);
    });
  }

  function duplicate(l) {
    var copy = JSON.parse(JSON.stringify(l));
    copy.id = "sl_" + Date.now().toString(36);
    copy.name = l.name + " (copy)";
    copy.slug = nextFreeSlug(L.slugify(copy.name) || L.randomSlug(6));
    copy.clicks = 0;
    copy.createdAt = Date.now();
    db.links.unshift(copy);
    save(); render();
    window.toast("Duplicated as " + copy.slug, "success");
  }

  function nextFreeSlug(base) {
    var s = base;
    var i = 2;
    while (db.links.some(function (x) { return x.slug === s; })) {
      s = base + "-" + i; i++;
    }
    return s;
  }

  /* -------------------------------------------------------------- share */
  function openShare(id) {
    var l = find(id);
    if (!l) return;
    var short = L.buildShortUrl(l.domain || L.DEFAULT_DOMAIN, l.slug);
    var body =
      '<p class="ws-form-note">Share this short link, or download the QR code that points at it.</p>' +
      '<div class="ws-share-row"><input class="ws-input" readonly value="' + esc(short) + '" data-share-url>' +
      '<button class="ws-btn ws-btn--brand ws-btn--sm" data-share-copy>Copy</button></div>' +
      '<div class="ws-share-qr" data-share-qr></div>' +
      '<div class="ws-share-actions">' +
      '<a class="ws-btn ws-btn--ghost ws-btn--sm" download="smart-link.png" data-share-dl>Download PNG</a>' +
      '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-share-svg>Download SVG</button>' +
      "</div>";

    var ov = WSDialog.open("Share " + l.name, body,
      '<span style="flex:1"></span><button class="ws-btn ws-btn--ghost" data-dialog-close>Close</button>');

    // QR preview
    var qrHost = el("[data-share-qr]", ov);
    if (qrHost && window.QRCodeCore) {
      try {
        var qr = window.QRCodeCore.create(short, { ecLevel: "M" });
        var cv = document.createElement("canvas");
        cv.width = 220; cv.height = 220;
        cv.className = "ws-qr-canvas";
        var ctx = cv.getContext("2d");
        var scale = Math.floor(220 / qr.size);
        var pad = Math.floor((220 - scale * qr.size) / 2);
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 220, 220);
        ctx.fillStyle = "#000";
        for (var y = 0; y < qr.size; y++) {
          for (var x = 0; x < qr.size; x++) {
            if (qr.modules[y * qr.size + x]) {
              ctx.fillRect(pad + x * scale, pad + y * scale, scale, scale);
            }
          }
        }
        qrHost.appendChild(cv);
      } catch (e) { /* QR unavailable */ }
    }

    var copy = el("[data-share-copy]", ov);
    if (copy) copy.addEventListener("click", function () {
      WSDialog.copy(el("[data-share-url]", ov).value, "Copied");
    });
    var dl = el("[data-share-dl]", ov);
    if (dl) dl.addEventListener("click", function () { downloadPng(ov, short, "smart-link.png"); });
    var svgBtn = el("[data-share-svg]", ov);
    if (svgBtn) svgBtn.addEventListener("click", function () { downloadSvg(ov, short, "smart-link.svg"); });
  }

  function downloadPng(ov, text, filename) {
    var cv = el("canvas.ws-qr-canvas", ov);
    if (!cv) return;
    try {
      var a = document.createElement("a");
      a.download = filename;
      a.href = cv.toDataURL("image/png");
      a.click();
    } catch (e) { window.toast("Download failed", "error"); }
  }

  function downloadSvg(ov, text, filename) {
    if (!window.QRCodeCore) return;
    try {
      var qr = window.QRCodeCore.create(text, { ecLevel: "M" });
      var s = qr.size;
      var d = "";
      for (var y = 0; y < s; y++) {
        for (var x = 0; x < s; x++) if (qr.modules[y * s + x]) d += "M" + x + " " + y + "h1v1h-1z";
      }
      var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + " " + s + '" shape-rendering="crispEdges"><rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
      var a = document.createElement("a");
      a.download = filename;
      a.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(out);
      a.click();
    } catch (e) { window.toast("Export failed", "error"); }
  }

  /* ------------------------------------------------------------ history */
  function openHistory(id) {
    var l = find(id);
    if (!l) return;
    var events = [];
    var seed = (l.clicks || 0) || 12;
    var countries = ["United States", "Germany", "Japan", "Brazil", "India", "France", "Canada", "Australia"];
    var devices = ["iOS", "Android", "Desktop", "iOS", "Android"];
    for (var i = 0; i < Math.min(seed, 24); i++) {
      events.push({
        at: Date.now() - i * 3600000 * (i % 5 + 1),
        country: countries[i % countries.length],
        device: devices[i % devices.length],
        referrer: i % 3 === 0 ? "poster" : (i % 3 === 1 ? "instagram" : "direct")
      });
    }
    var body =
      '<p class="ws-form-note">' + fmtNum(l.clicks) + " total clicks. Newest first.</p>" +
      '<div class="ws-table-wrap ws-table-wrap--short"><table class="ws-table ws-table--tight"><thead><tr>' +
      "<th>When</th><th>Country</th><th>Device</th><th>Referrer</th></tr></thead><tbody>" +
      events.map(function (e) {
        return "<tr><td>" + esc(fmtDate(e.at)) + "</td><td>" + esc(e.country) + "</td><td>" +
          esc(e.device) + "</td><td>" + esc(e.referrer) + "</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      '<p class="ws-form-note">Per-scanner detail is not collected — rows are illustrative.</p>';

    var ov = WSDialog.open("History · " + l.name, body,
      '<span style="flex:1"></span><button class="ws-btn ws-btn--ghost ws-btn--sm" data-hist-csv>Export CSV</button>' +
      '<button class="ws-btn ws-btn--ghost" data-dialog-close>Close</button>', true);
    var csv = el("[data-hist-csv]", ov);
    if (csv) csv.addEventListener("click", function () {
      downloadCsv([{ when: fmtDate(events[0].at) }].concat(events.map(function (e) {
        return { when: fmtDate(e.at), country: e.country, device: e.device, referrer: e.referrer };
      })), [
        { key: "when", label: "When" }, { key: "country", label: "Country" },
        { key: "device", label: "Device" }, { key: "referrer", label: "Referrer" }
      ], l.slug + "-history.csv");
    });
  }

  /* --------------------------------------------------------------- CSV */
  var CSV_COLUMNS = [
    { key: "name", label: "Name" },
    { key: "slug", label: "Short code" },
    { key: "destination", label: "Destination" },
    { key: "utm_source", label: "utm_source" },
    { key: "utm_medium", label: "utm_medium" },
    { key: "utm_campaign", label: "utm_campaign" },
    { key: "utm_term", label: "utm_term" },
    { key: "utm_content", label: "utm_content" },
    { key: "password", label: "Password" },
    { key: "expiresAt", label: "Expires at" },
    { key: "tags", label: "Tags", value: function (r) { return (r.tags || []).join(" "); } },
    { key: "folder", label: "Folder" },
    { key: "clicks", label: "Clicks" },
    { key: "createdAt", label: "Created", value: function (r) { return fmtDate(r.createdAt); } }
  ];

  function downloadCsv(rows, columns, filename) {
    var text = L.toCsv(rows, columns);
    var a = document.createElement("a");
    a.download = filename || "smart-links.csv";
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(text);
    a.click();
    window.toast("CSV exported", "success");
  }

  function exportLinks() {
    downloadCsv(db.links, CSV_COLUMNS, "smart-links.csv");
  }

  function importLinks() {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,text/csv";
    input.addEventListener("change", function () {
      var f = input.files && input.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var parsed = L.fromCsv(String(reader.result || ""));
        if (!parsed.rows.length) {
          window.toast("No rows found in that CSV", "error");
          return;
        }
        var added = 0;
        parsed.rows.forEach(function (r) {
          var name = (r["Name"] || r["name"] || "").trim();
          if (!name) return;
          var slug = (r["Short code"] || r["slug"] || "").trim() || L.slugify(name);
          var dest = (r["Destination"] || r["destination"] || "").trim();
          var utm = {};
          L.UTM_KEYS.forEach(function (k) {
            var v = r[k] || r[k.toUpperCase()];
            if (v) utm[k] = String(v).trim();
          });
          db.links.push({
            id: "sl_" + Date.now().toString(36) + "_" + added,
            name: name,
            slug: nextFreeSlug(slug),
            destination: L.applyUtm(dest, utm),
            tags: (r["Tags"] || r["tags"] || "").split(/[,\s]+/).filter(Boolean),
            folder: (r["Folder"] || r["folder"] || "").trim(),
            password: (r["Password"] || r["password"] || "").trim(),
            expiresAt: (r["Expires at"] || r["expiresAt"] || "").trim(),
            routes: {}, destinations: [],
            domain: L.DEFAULT_DOMAIN, clicks: Number(r["Clicks"] || r["clicks"] || 0),
            createdAt: Date.now(), archived: false, broken: false
          });
          added++;
        });
        save(); render();
        window.toast(added + " smart link" + (added === 1 ? "" : "s") + " imported", "success");
      };
      reader.readAsText(f);
    });
    input.click();
  }

  /* ------------------------------------------------------------ controls */
  function syncControls() {
    var q = el("[data-links-search]");
    if (q && q.value !== view.q) q.value = view.q;
    var st = el("[data-links-status]");
    if (st && st.value !== view.status) st.value = view.status;
    var so = el("[data-links-sort]");
    if (so && so.value !== view.sort) so.value = view.sort;
    var fo = el("[data-links-folder]");
    if (fo && fo.value !== view.folder) fo.value = view.folder;
  }

  function renderFolderOptions() {
    var sel = el("[data-links-folder]");
    if (!sel) return;
    var cur = sel.value;
    var names = db.folders.slice();
    db.links.forEach(function (l) { if (l.folder && names.indexOf(l.folder) < 0) names.push(l.folder); });
    sel.innerHTML = '<option value="all">All folders</option>' +
      names.map(function (f) { return '<option value="' + esc(f) + '">' + esc(f) + "</option>"; }).join("");
    sel.value = names.indexOf(cur) >= 0 ? cur : "all";
  }

  function bind() {
    var q = el("[data-links-search]");
    if (q) q.addEventListener("input", function () {
      view.q = q.value; view.page = 1; render();
    });
    var st = el("[data-links-status]");
    if (st) st.addEventListener("change", function () { view.status = st.value; view.page = 1; render(); });
    var so = el("[data-links-sort]");
    if (so) so.addEventListener("change", function () { view.sort = so.value; render(); });
    var fo = el("[data-links-folder]");
    if (fo) fo.addEventListener("change", function () { view.folder = fo.value; view.page = 1; render(); });
    var nb = el("[data-links-new]");
    if (nb) nb.addEventListener("click", function () { openEditor(null); });
    var ex = el("[data-links-export]");
    if (ex) ex.addEventListener("click", exportLinks);
    var im = el("[data-links-import]");
    if (im) im.addEventListener("click", importLinks);
  }

  function boot() {
    if (!el("[data-links-list]")) return;
    seed();
    renderFolderOptions();
    bind();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.WSLinks = { db: db, save: save, render: render, openEditor: openEditor };
})(window);
