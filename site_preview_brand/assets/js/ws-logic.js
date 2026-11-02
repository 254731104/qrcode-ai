/* ==========================================================================
   ws-logic.js — DOM-free business rules shared by the workspace modules.

   Everything in this file is a pure function so it can be unit-tested in Node
   without a browser. The views (links.js, domains.js) only orchestrate DOM.
   ========================================================================== */
(function (global) {
  "use strict";

  /* ------------------------------------------------------------ slugs */

  var SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  var DEFAULT_DOMAIN = "qr.example.com";

  /** Turn free text into a URL-safe short code. */
  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64)
      .replace(/-+$/g, "");
  }

  function isValidSlug(s) {
    return SLUG_RE.test(String(s || ""));
  }

  /**
   * Random short code. `rand` is injectable so tests can pin the output.
   */
  function randomSlug(len, rand) {
    var n = len || 6;
    var alphabet = "abcdefghijkmnpqrstuvwxyz23456789"; // no look-alikes
    var r = rand || Math.random;
    var out = "";
    for (var i = 0; i < n; i++) {
      out += alphabet[Math.floor(r() * alphabet.length)];
    }
    return out;
  }

  /** Full short URL for a link. */
  function buildShortUrl(domain, slug) {
    var host = domain || DEFAULT_DOMAIN;
    return "https://" + host + "/" + String(slug || "").replace(/^\/+/, "");
  }

  /* --------------------------------------------------------------- UTM */

  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

  function isUtmKey(k) {
    return UTM_KEYS.indexOf(k) >= 0;
  }

  /** Append UTM parameters to a URL, preserving any existing query + hash. */
  function applyUtm(url, utm) {
    var base = String(url || "");
    if (!utm) return base;
    var parts = [];
    UTM_KEYS.forEach(function (k) {
      var v = utm[k];
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(String(v).trim()));
      }
    });
    if (!parts.length) return base;

    var hash = "";
    var hi = base.indexOf("#");
    if (hi >= 0) { hash = base.slice(hi); base = base.slice(0, hi); }
    var sep = base.indexOf("?") >= 0 ? (base.slice(-1) === "?" || base.slice(-1) === "&" ? "" : "&") : "?";
    return base + sep + parts.join("&") + hash;
  }

  /** Read UTM parameters back out of a URL. */
  function parseUtm(url) {
    var out = {};
    var m = String(url || "").match(/[?&](utm_[a-z_]+)=([^&#]*)/gi);
    if (!m) return out;
    m.forEach(function (pair) {
      var p = pair.replace(/^[?&]/, "");
      var i = p.indexOf("=");
      if (i < 0) return;
      var k = p.slice(0, i).toLowerCase();
      if (!isUtmKey(k)) return;
      out[k] = decodeURIComponent(p.slice(i + 1).replace(/\+/g, " "));
    });
    return out;
  }

  /** The destination actually served to a given platform. */
  function resolveTarget(link, platform) {
    if (!link) return "";
    var routes = link.routes || {};
    var pick = routes[platform];
    if (pick && String(pick).trim()) return String(pick).trim();
    return String(link.destination || "").trim();
  }

  /** Which platform a user-agent string belongs to. */
  function platformOf(ua) {
    var s = String(ua || "").toLowerCase();
    if (/iphone|ipad|ipod/.test(s)) return "ios";
    if (/android/.test(s)) return "android";
    return "web";
  }

  /* ------------------------------------------------------------ status */

  var STATUSES = ["active", "scheduled", "expired", "broken", "archived"];

  /**
   * Effective state of a smart link, derived from its own fields.
   * Order matters: an archived link stays archived even if it also expired.
   */
  function deriveStatus(link, now) {
    if (!link) return "active";
    var t = now || Date.now();
    if (link.archived) return "archived";
    if (link.startsAt && new Date(link.startsAt).getTime() > t) return "scheduled";
    if (link.expiresAt && new Date(link.expiresAt).getTime() <= t) return "expired";
    if (link.broken) return "broken";
    return "active";
  }

  /** A link is live only when it is active right now. */
  function isLive(link, now) {
    return deriveStatus(link, now) === "active";
  }

  /** Milliseconds until expiry; null when the link never expires. */
  function msToExpiry(link, now) {
    if (!link || !link.expiresAt) return null;
    return new Date(link.expiresAt).getTime() - (now || Date.now());
  }

  /* --------------------------------------------------------------- CSV */

  function csvCell(v) {
    var s = v === undefined || v === null ? "" : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  /**
   * Serialise rows to CSV. `columns` is [{ key, label }].
   */
  function toCsv(rows, columns) {
    var cols = columns || [];
    var head = cols.map(function (c) { return csvCell(c.label || c.key); }).join(",");
    var body = (rows || []).map(function (r) {
      return cols.map(function (c) {
        var v = c.value ? c.value(r) : r[c.key];
        return csvCell(v);
      }).join(",");
    });
    return [head].concat(body).join("\r\n");
  }

  /** Parse CSV text into an array of row objects keyed by the header line. */
  function fromCsv(text) {
    var rows = [];
    var errors = [];
    var src = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    var field = "";
    var record = [];
    var inQuotes = false;
    var i = 0;
    var rowIndex = 0;
    var header = null;

    function pushField() { record.push(field); field = ""; }
    function pushRecord() {
      pushField();
      if (record.length === 1 && record[0] === "") return; // blank line
      if (!header) {
        header = record.map(function (h) { return h.trim(); });
      } else {
        var obj = {};
        header.forEach(function (h, idx) { obj[h] = record[idx] !== undefined ? record[idx] : ""; });
        rows.push(obj);
      }
      record = [];
      rowIndex++;
    }

    while (i < src.length) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') { field += '"'; i += 2; continue; }
          inQuotes = false; i++; continue;
        }
        field += ch; i++; continue;
      }
      if (ch === '"') { inQuotes = true; i++; continue; }
      if (ch === ",") { pushField(); i++; continue; }
      if (ch === "\n") { pushRecord(); i++; continue; }
      field += ch; i++;
    }
    if (field !== "" || record.length) pushRecord();

    if (!header) errors.push("CSV has no header row");
    return { header: header || [], rows: rows, errors: errors };
  }

  /* ----------------------------------------------------------- domains */

  var DOMAIN_RE = /^(?=.{4,253}$)(?!-)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  var SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

  function isValidDomain(d) {
    return DOMAIN_RE.test(String(d || "").toLowerCase());
  }

  function isValidSubdomain(s) {
    if (s === undefined || s === null || s === "") return true; // optional
    return SUBDOMAIN_RE.test(String(s).toLowerCase());
  }

  function normalizeDomain(d) {
    return String(d || "").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").trim();
  }

  /** Registrable part, i.e. the last two labels of the hostname. */
  function rootOf(host) {
    var parts = String(host || "").split(".").filter(Boolean);
    if (parts.length <= 2) return parts.join(".");
    return parts.slice(-2).join(".");
  }

  /** Split user input into an optional subdomain and the root domain. */
  function splitDomain(input) {
    var host = normalizeDomain(input);
    var root = rootOf(host);
    var sub = "";
    if (host !== root && host.endsWith("." + root)) {
      sub = host.slice(0, host.length - root.length - 1);
    }
    return { subdomain: sub, root: root, host: host };
  }

  /** DNS records the user must create for a custom domain. */
  function dnsRecords(root, subdomain, token) {
    var host = subdomain ? subdomain + "." + root : root;
    return [
      { type: "CNAME", name: host, value: DEFAULT_DOMAIN, ttl: "Auto" },
      { type: "TXT", name: "_qra-verify." + host, value: "qra-verify=" + (token || ""), ttl: "Auto" }
    ];
  }

  /** DNS states a domain can be in. */
  var DOMAIN_STATUSES = ["pending", "active", "failed", "archived"];

  /** Simulated DNS verification outcome. Deterministic for tests. */
  function verifyDomain(host, token) {
    if (!isValidDomain(host)) {
      return { status: "failed", reason: "That hostname is not a valid domain." };
    }
    if (!token) {
      return { status: "pending", reason: "Waiting for the TXT verification record to appear." };
    }
    return { status: "active", reason: "CNAME and TXT records verified." };
  }

  /* ------------------------------------------------------------ export */

  var API = {
    SLUG_RE: SLUG_RE,
    DEFAULT_DOMAIN: DEFAULT_DOMAIN,
    UTM_KEYS: UTM_KEYS,
    STATUSES: STATUSES,
    DOMAIN_STATUSES: DOMAIN_STATUSES,
    slugify: slugify,
    isValidSlug: isValidSlug,
    randomSlug: randomSlug,
    buildShortUrl: buildShortUrl,
    applyUtm: applyUtm,
    parseUtm: parseUtm,
    isUtmKey: isUtmKey,
    resolveTarget: resolveTarget,
    platformOf: platformOf,
    deriveStatus: deriveStatus,
    isLive: isLive,
    msToExpiry: msToExpiry,
    toCsv: toCsv,
    fromCsv: fromCsv,
    isValidDomain: isValidDomain,
    isValidSubdomain: isValidSubdomain,
    normalizeDomain: normalizeDomain,
    rootOf: rootOf,
    splitDomain: splitDomain,
    dnsRecords: dnsRecords,
    verifyDomain: verifyDomain
  };

  global.WSLogic = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
