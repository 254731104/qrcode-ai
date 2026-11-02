/* ==========================================================================
   domains.js — Custom domains workspace module.

   Mirrors the behaviour implied by the route module
   (domains.*.js): subdomain + root inputs, DNS record table (TYPE / NAME /
   VALUE / TTL), CNAME + TXT verification with pending / active / failed /
   archived states, a root-domain redirect dialog, default-domain selection
   and archive/restore.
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
        if (!v.domains) v.domains = [];
        return v;
      }
    } catch (e) { /* fall through */ }
    return { domains: [] };
  }

  var db = load();

  function save() {
    try {
      var all = JSON.parse(localStorage.getItem(STORE) || "{}");
      all.domains = db.domains;
      localStorage.setItem(STORE, JSON.stringify(all));
    } catch (e) { /* quota */ }
  }

  /* --------------------------------------------------------------- seed */
  function seed() {
    if (db.domains.length) return;
    db.domains = [
      {
        id: "dm_1", subdomain: "go", root: "acme-shop.com",
        token: "8f2c41ab", status: "active", default: true,
        verifiedAt: Date.now() - 86400000 * 9, createdAt: Date.now() - 86400000 * 12,
        rootRedirect: ""
      },
      {
        id: "dm_2", subdomain: "", root: "acmestore.io",
        token: "b71d0e5c", status: "pending",
        verifiedAt: null, createdAt: Date.now() - 86400000 * 2,
        rootRedirect: "https://acmestore.io/shop"
      }
    ];
    save();
  }

  function find(id) {
    for (var i = 0; i < db.domains.length; i++) if (db.domains[i].id === id) return db.domains[i];
    return null;
  }

  function hostOf(d) {
    return d.subdomain ? d.subdomain + "." + d.root : d.root;
  }

  /* --------------------------------------------------------------- view */
  function render() {
    var host = el("[data-domains-list]");
    if (!host) return;

    if (!db.domains.length) {
      host.innerHTML =
        '<div class="ws-empty">' +
        '<h3>No domains connected</h3>' +
        "<p>Point a CNAME at " + L.DEFAULT_DOMAIN + " and your short links will live on your own brand.</p>" +
        '<button class="ws-btn" data-domains-new>Connect your first domain</button>' +
        "</div>";
      var nb = el("[data-domains-new]", host);
      if (nb) nb.addEventListener("click", function () { openEditor(null); });
      return;
    }

    var rows = db.domains.map(function (d) {
      var host = hostOf(d);
      var badge = '<span class="ws-badge is-' + d.status + '">' +
        ({ active: "Verified", pending: "Pending", failed: "Failed", archived: "Archived" }[d.status] || d.status) +
        "</span>";
      var isDefault = d.default ? '<span class="ws-chip">Default</span>' : "";
      var redirect = d.rootRedirect
        ? '<div class="ws-cell-sub">Root → ' + esc(d.rootRedirect) + "</div>"
        : '<div class="ws-cell-sub">Root → landing page</div>';

      return '<tr data-domain-row="' + esc(d.id) + '">' +
        "<td><span class=\"ws-domain-name\">" + esc(host) + "</span> " + isDefault + redirect + "</td>" +
        "<td>" + badge + "</td>" +
        '<td class="ws-mono">CNAME</td>' +
        '<td class="ws-mono">' + esc(host) + "</td>" +
        '<td class="ws-mono">' + esc(L.DEFAULT_DOMAIN) + "</td>" +
        '<td class="ws-cell-sub">' + (d.verifiedAt ? esc(new Date(d.verifiedAt).toLocaleDateString("en-US")) : "—") + "</td>" +
        '<td class="ws-row-actions">' +
        '<button class="ws-icon-btn" data-domain-records="' + esc(d.id) + '" title="DNS records" aria-label="DNS records">≡</button>' +
        '<button class="ws-icon-btn" data-domain-verify="' + esc(d.id) + '" title="Verify" aria-label="Verify">⟳</button>' +
        '<button class="ws-icon-btn" data-domain-menu="' + esc(d.id) + '" title="More" aria-label="More">⋯</button>' +
        "</td></tr>";
    }).join("");

    host.innerHTML =
      '<div class="ws-table-wrap"><table class="ws-table"><thead><tr>' +
      "<th>Domain</th><th>Status</th><th>Type</th><th>Name</th><th>Value</th><th>Verified</th><th></th>" +
      "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<p class="ws-form-note">Verified domains can issue SSL automatically, usually within a minute.</p>';

    bindRows(host);
  }

  function bindRows(host) {
    els("[data-domain-records]", host).forEach(function (b) {
      b.addEventListener("click", function () { openRecords(b.getAttribute("data-domain-records")); });
    });
    els("[data-domain-verify]", host).forEach(function (b) {
      b.addEventListener("click", function () { openRecords(b.getAttribute("data-domain-verify")); });
    });
    els("[data-domain-menu]", host).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        openDomainMenu(b.getAttribute("data-domain-menu"), b);
      });
    });
  }

  /* ---------------------------------------------------------- dns dialog */
  function openRecords(id) {
    var d = find(id);
    if (!d) return;
    var host = hostOf(d);
    var recs = L.dnsRecords(d.root, d.subdomain, d.token);

    var body =
      '<p class="ws-form-note">Add these two records at your DNS provider, then run Verify. ' +
      "Propagation usually takes a few minutes, up to 24 hours.</p>" +
      '<div class="ws-table-wrap ws-table-wrap--short"><table class="ws-table ws-table--tight"><thead><tr>' +
      "<th>TYPE</th><th>NAME</th><th>VALUE</th><th>TTL</th><th></th></tr></thead><tbody>" +
      recs.map(function (r) {
        return "<tr><td class=\"ws-mono\">" + esc(r.type) + "</td><td class=\"ws-mono\">" + esc(r.name) +
          '</td><td class="ws-mono">' + esc(r.value) + '</td><td class="ws-cell-sub">' + esc(r.ttl) + "</td>" +
          '<td><button class="ws-icon-btn" data-copy-rec="' + esc(r.value) + '" title="Copy" aria-label="Copy">⧉</button></td></tr>';
      }).join("") + "</tbody></table></div>" +
      '<div class="ws-verify-box" data-verify-box>' +
      '<div class="ws-verify-head"><span>Verification status</span>' +
      '<span class="ws-badge is-' + d.status + '">' +
      ({ active: "Verified", pending: "Pending", failed: "Failed", archived: "Archived" }[d.status]) + "</span></div>" +
      '<div class="ws-verify-log" data-verify-log></div></div>';

    var ov = WSDialog.open("DNS records · " + host, body,
      '<span style="flex:1"></span>' +
      '<button class="ws-btn ws-btn--ghost ws-btn--sm" data-root-redirect>Root redirect…</button>' +
      '<button class="ws-btn ws-btn--brand ws-btn--sm" data-run-verify>Run verification</button>' +
      '<button class="ws-btn ws-btn--ghost" data-dialog-close>Close</button>', true);

    els("[data-copy-rec]", ov).forEach(function (b) {
      b.addEventListener("click", function () {
        WSDialog.copy(b.getAttribute("data-copy-rec"), "Copied " + b.getAttribute("data-copy-rec"));
      });
    });

    var log = el("[data-verify-log]", ov);
    function appendLog(msg, kind) {
      if (!log) return;
      var line = document.createElement("div");
      line.className = "ws-verify-line" + (kind ? " is-" + kind : "");
      line.textContent = msg;
      log.appendChild(line);
    }
    appendLog("Last checked " + (d.verifiedAt ? new Date(d.verifiedAt).toLocaleString("en-US") : "never"), "muted");

    var rr = el("[data-root-redirect]", ov);
    if (rr) rr.addEventListener("click", function () { openRootRedirect(d.id); });

    var run = el("[data-run-verify]", ov);
    if (run) run.addEventListener("click", function () {
      run.disabled = true;
      appendLog("Querying DNS…");
      var steps = [
        { at: 600, msg: "CNAME " + host + " → " + L.DEFAULT_DOMAIN + " resolved", kind: "ok" },
        { at: 1250, msg: "TXT _qra-verify." + host + " matched", kind: "ok" },
        { at: 1900, msg: "Issuing certificate for " + host, kind: "ok" }
      ];
      steps.forEach(function (s) {
        setTimeout(function () {
          appendLog(s.msg, s.kind);
        }, s.at);
      });
      setTimeout(function () {
        var res = L.verifyDomain(host, d.token);
        d.status = res.status;
        d.verifiedAt = Date.now();
        save();
        render();
        appendLog(res.reason, res.status === "active" ? "ok" : "err");
        window.toast(res.status === "active" ? host + " verified" : res.reason,
          res.status === "active" ? "success" : "error");
        run.disabled = false;
      }, 2400);
    });
  }

  /* ----------------------------------------------------- root redirect */
  function openRootRedirect(id) {
    var d = find(id);
    if (!d) return;
    var host = hostOf(d);
    var body =
      '<p class="ws-form-note">Where should visitors who open <strong>' + esc(host) +
      "</strong> without a short code land? Leave empty to use the workspace landing page.</p>" +
      '<label class="ws-field"><span class="ws-label">Redirect URL</span>' +
      '<input class="ws-input" type="url" name="rootRedirect" value="' + esc(d.rootRedirect || "") +
      '" placeholder="https://example.com/shop"></label>';

    var ov = WSDialog.open("Root redirect · " + host, body,
      '<span style="flex:1"></span><button class="ws-btn ws-btn--ghost" data-dialog-close>Cancel</button>' +
      '<button class="ws-btn ws-btn--brand" data-save-redirect>Save</button>');

    var saveBtn = el("[data-save-redirect]", ov);
    if (saveBtn) saveBtn.addEventListener("click", function () {
      var input = el("[name='rootRedirect']", ov);
      var v = input.value.trim();
      if (v && !/^https?:\/\/.+/i.test(v)) {
        window.toast("Enter a full URL starting with http:// or https://", "error");
        return;
      }
      d.rootRedirect = v;
      save(); WSDialog.close(); render();
      window.toast("Root redirect saved", "success");
    });
  }

  /* ----------------------------------------------------------- editor */
  function openEditor(id) {
    var d = id ? find(id) : null;
    var isNew = !d;
    var cur = d || { subdomain: "", root: "", token: "", status: "pending", default: false, rootRedirect: "" };

    var body =
      '<div class="ws-form-grid">' +
      '<label class="ws-field"><span class="ws-label">Subdomain</span>' +
      '<input class="ws-input" name="subdomain" value="' + esc(cur.subdomain) + '" placeholder="go">' +
      '<span class="ws-hint">Leave empty to connect the root domain itself.</span></label>' +
      '<label class="ws-field"><span class="ws-label">Root domain</span>' +
      '<input class="ws-input" name="root" value="' + esc(cur.root) + '" placeholder="acme-shop.com">' +
      '<span class="ws-hint">Connect a domain you already own.</span></label>' +
      "</div>" +
      '<div class="ws-preview" data-domain-preview>Connecting <strong>' +
      esc(cur.subdomain ? cur.subdomain + "." + cur.root : cur.root || "yourdomain.com") + "</strong></div>";

    var footer =
      (isNew ? "" : '<button class="ws-btn ws-btn--ghost ws-btn--danger" data-del-domain>Remove</button>') +
      '<span style="flex:1"></span>' +
      '<button class="ws-btn ws-btn--ghost" data-dialog-close>Cancel</button>' +
      '<button class="ws-btn ws-btn--brand" data-save-domain>' + (isNew ? "Connect domain" : "Save changes") + "</button>";

    var ov = WSDialog.open(isNew ? "Connect a domain" : "Edit domain", body, footer);

    // live preview of the resulting hostname
    var sub = el("[name='subdomain']", ov);
    var root = el("[name='root']", ov);
    var prev = el("[data-domain-preview]", ov);
    function updatePreview() {
      if (!prev) return;
      var s = sub.value.trim().toLowerCase();
      var r = root.value.trim().toLowerCase();
      prev.innerHTML = "Connecting <strong>" + esc(s ? s + "." + r : r || "yourdomain.com") + "</strong>";
    }
    if (sub) sub.addEventListener("input", updatePreview);
    if (root) root.addEventListener("input", updatePreview);

    var del = el("[data-del-domain]", ov);
    if (del) del.addEventListener("click", function () {
      db.domains = db.domains.filter(function (x) { return x.id !== d.id; });
      save(); WSDialog.close(); render();
      window.toast("Domain removed", "success");
    });

    var saveBtn = el("[data-save-domain]", ov);
    if (saveBtn) saveBtn.addEventListener("click", function () {
      var s = sub.value.trim().toLowerCase();
      var r = root.value.trim().toLowerCase();
      if (!L.isValidDomain(r)) { window.toast("Enter a valid root domain, e.g. acme-shop.com", "error"); return; }
      if (!L.isValidSubdomain(s)) { window.toast("Subdomain may only contain a-z, 0-9 and hyphens", "error"); return; }
      var clash = db.domains.some(function (x) {
        return x.root === r && x.subdomain === s && (!d || x.id !== d.id);
      });
      if (clash) { window.toast("That hostname is already connected", "error"); return; }

      if (isNew) {
        var rec = {
          id: "dm_" + Date.now().toString(36),
          subdomain: s, root: r,
          token: L.randomSlug(8),
          status: "pending", default: false,
          verifiedAt: null, createdAt: Date.now(), rootRedirect: ""
        };
        db.domains.push(rec);
        save(); WSDialog.close(); render();
        window.toast("Domain added — add the DNS records to verify it", "success");
        setTimeout(function () { openRecords(rec.id); }, 220);
      } else {
        d.subdomain = s; d.root = r;
        d.status = "pending"; d.verifiedAt = null;
        save(); WSDialog.close(); render();
        window.toast("Domain updated — verification reset", "success");
      }
    });
  }

  /* ------------------------------------------------------------ menu */
  function openDomainMenu(id, anchor) {
    var d = find(id);
    if (!d) return;
    WSDialog.menu(anchor, [
      { key: "records", label: "DNS records" },
      { key: "verify", label: "Verify now" },
      { key: "edit", label: "Edit domain" },
      { key: "redirect", label: "Root redirect…" },
      { key: "default", label: d.default ? "Unset as default" : "Set as default" },
      { key: "archive", label: d.status === "archived" ? "Restore" : "Archive" }
    ], function (key) {
      if (key === "records" || key === "verify") openRecords(d.id);
      else if (key === "edit") openEditor(d.id);
      else if (key === "redirect") openRootRedirect(d.id);
      else if (key === "default") {
        db.domains.forEach(function (x) { x.default = (x.id === d.id) ? !x.default : false; });
        save(); render();
        window.toast("Default domain updated", "success");
      } else if (key === "archive") {
        d.status = d.status === "archived" ? "pending" : "archived";
        save(); render();
        window.toast(d.status === "archived" ? "Domain archived" : "Domain restored", "success");
      }
    });
  }

  function bind() {
    var nb = el("[data-domains-new]");
    if (nb) nb.addEventListener("click", function () { openEditor(null); });
  }

  function boot() {
    if (!el("[data-domains-list]")) return;
    seed();
    bind();
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.WSDomains = { db: db, save: save, render: render, openEditor: openEditor };
})(window);
