/* Integration test for the Smart Links / Domains views.
   Builds a minimal DOM, loads links.js + domains.js, and asserts that the
   list renders, filters narrow the rows, and the editor produces a payload. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const JS = path.join(__dirname, "..", "site", "assets", "js");

/* ------------------------------------------------------------ tiny DOM */
function El(tag, attrs = {}) {
  const el = {
    _tag: String(tag).toLowerCase(),
    _attrs: { ...attrs },
    _children: [],
    _listeners: {},
    value: attrs.value !== undefined ? attrs.value : "",
    _text: "",
    _html: "",
    hidden: false,
    disabled: false,
    checked: !!attrs.checked,
    files: [],
    type: attrs.type || (tag === "input" ? "text" : ""),
    name: attrs.name || "",
    dataset: {},
    style: {},
    parentElement: null,
    classList: makeClassList()
  };
  Object.defineProperty(el, "innerHTML", {
    get() { return el._html || ""; },
    set(v) {
      el._html = String(v);
      el._children = [];
      parseInto(el, el._html);
    }
  });
  Object.defineProperty(el, "textContent", {
    get() {
      // real DOM textContent aggregates the whole subtree
      let out = el._text || "";
      (el._children || []).forEach((c) => { out += " " + c.textContent; });
      return out.replace(/\s+/g, " ").trim();
    },
    set(v) { el._text = String(v); }
  });
  Object.defineProperty(el, "className", {
    get() { return Array.from(el.classList._set).join(" "); },
    set(v) {
      el.classList._set.clear();
      String(v || "").split(/\s+/).filter(Boolean).forEach((c) => el.classList.add(c));
    }
  });
  el.setAttribute = (k, v) => { el._attrs[k] = v; };
  el.getAttribute = (k) => (k in el._attrs ? el._attrs[k] : null);
  el.removeAttribute = (k) => { delete el._attrs[k]; };
  el.hasAttribute = (k) => k in el._attrs;
  el.appendChild = (c) => { el._children.push(c); c.parentElement = el; return c; };
  el.insertAdjacentHTML = (pos, html) => { el.innerHTML += html; parseInto(el, html); };
  el.remove = function () {
    if (el.parentElement) {
      const i = el.parentElement._children.indexOf(el);
      if (i >= 0) el.parentElement._children.splice(i, 1);
    }
  };
  el.addEventListener = (t, fn) => { (el._listeners[t] = el._listeners[t] || []).push(fn); };
  el.removeEventListener = () => {};
  el.dispatchEvent = (e) => {
    const ev = e || { type: "click", target: el };
    (el._listeners[ev.type] || []).forEach((fn) => fn(ev));
    return true;
  };
  el.click = function () { return el.dispatchEvent({ type: "click", target: el }); };
  el.focus = () => {};
  el.getBoundingClientRect = () => ({ top: 0, left: 0, bottom: 10, right: 100, width: 100, height: 10 });
  el.closest = (sel) => {
    let n = el;
    while (n) { if (matches(n, sel)) return n; n = n.parentElement; }
    return null;
  };
  el.querySelector = (s) => query(el, s)[0] || null;
  el.querySelectorAll = (s) => query(el, s);
  el.getContext = () => null;
  el.toDataURL = () => "data:image/png;base64,";
  return el;
}

function makeClassList() {
  const set = new Set();
  return {
    add: (c) => set.add(c),
    remove: (c) => set.delete(c),
    contains: (c) => set.has(c),
    toggle: (c, force) => {
      const on = force === undefined ? !set.has(c) : !!force;
      if (on) set.add(c); else set.delete(c);
      return on;
    },
    _set: set
  };
}

function matches(node, sel) {
  if (!node._tag) return false;
  sel = sel.trim();
  // tag[attr] / tag[attr=value] / tag.class
  const m = sel.match(/^([a-zA-Z][\w-]*)?((?:\[[^\]]+\]|\.[\w-]+)*)$/);
  if (!m) return false;
  if (m[1] && node._tag !== m[1].toLowerCase()) return false;
  const rest = m[2] || "";
  const attrRe = /\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]/g;
  const classRe = /\.([\w-]+)/g;
  let a, any = false;
  while ((a = attrRe.exec(rest)) !== null) {
    any = true;
    const attr = node._attrs[a[1]];
    if (attr === undefined) return false;
    if (a[2] !== undefined && String(attr) !== a[2]) return false;
  }
  while ((a = classRe.exec(rest)) !== null) {
    any = true;
    if (!node.classList.contains(a[1])) return false;
  }
  if (!any) return !!m[1];
  return true;
}

function walk(root, out = []) {
  (root._children || []).forEach((c) => { out.push(c); walk(c, out); });
  return out;
}

function query(root, sel) {
  const groups = sel.split(",").map((s) => s.trim());
  return walk(root).filter((n) => groups.some((g) => matches(n, g)));
}

const VOID = new Set(["input", "br", "hr", "img", "meta", "link"]);
function parseInto(root, html) {
  const re = /<\/?[a-zA-Z][\w-]*(?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*\s*\/?\s*>|<!--[\s\S]*?-->|[^<]+/g;
  let m, stack = [root];
  while ((m = re.exec(html)) !== null) {
    const raw = m[0];
    if (!raw.startsWith("<")) {
      const t = raw.replace(/\s+/g, " ").trim();
      if (t) {
        const top = stack[stack.length - 1];
        top._text = (top._text ? top._text + " " : "") + t;
      }
      continue;
    }
    if (raw.startsWith("<!--")) continue;
    const open = raw.startsWith("</");
    const nameM = raw.match(/^<\/?([a-zA-Z][\w-]*)/);
    const tag = nameM[1].toLowerCase();
    const attrStr = (raw.slice(nameM[0].length).match(/[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/g) || []).join(" ");
    const close = open;
    if (close) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const node = El(tag);
    const attrRe = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let a;
    while ((a = attrRe.exec(attrStr)) !== null) {
      const val = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : "";
      node._attrs[a[1]] = val;
      if (a[1] === "name") node.name = val;
      if (a[1] === "value") node.value = val;
      if (a[1] === "checked") node.checked = true;
      if (a[1] === "class") val.split(/\s+/).filter(Boolean).forEach((c) => node.classList.add(c));
    }
    stack[stack.length - 1].appendChild(node);
    var selfClosing = /\/\s*>$/.test(raw);
    if (!VOID.has(tag) && !selfClosing) stack.push(node);
  }
}

/* --------------------------------------------------------- environment */
const store = {};
const body = El("body");
const document = {
  body,
  readyState: "complete",
  documentElement: El("html"),
  createElement: (t) => El(t),
  querySelector: (s) => query(body, s)[0] || null,
  querySelectorAll: (s) => query(body, s),
  addEventListener: () => {}
};

const sandbox = {
  window: null, document, console,
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
  },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  location: { search: "" },
  setTimeout, clearTimeout, setInterval, clearInterval,
  URLSearchParams, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, parseInt, parseFloat, isNaN,
  requestAnimationFrame: (fn) => fn(0),
  performance: { now: () => 0 },
  FileReader: function () { this.readAsText = () => {}; this.readAsDataURL = () => {}; },
  toast: (msg, kind) => { void msg; void kind; }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

/* ------------------------------------------------------------- helpers */
let pass = 0, fail = 0;
function check(name, fn) {
  try {
    const msg = fn();
    pass++;
    console.log("  ok   " + name + (msg ? " — " + msg : ""));
  } catch (e) {
    fail++;
    console.log("  FAIL " + name + " — " + e.message);
  }
}
function eq(a, b, msg) {
  if (a !== b) throw new Error((msg || "expected") + ": got " + JSON.stringify(a) + ", want " + JSON.stringify(b));
}
function activeOverlay() {
  const all = query(body, ".ws-overlay");
  const visible = all.filter((o) => !o.hidden);
  return visible.length ? visible[visible.length - 1] : null;
}
function rows() { return query(body, "tr[data-link-row]"); }
function domainRows() { return query(body, "tr[data-domain-row]"); }
function fire(node, type) {
  (node._listeners[type] || []).forEach((fn) => fn({ type, target: node }));
}

/* --------------------------------------------------------- page markup */
body.innerHTML = `
  <div>
    <input data-links-search>
    <select data-links-status>
      <option value="all" selected>All</option>
      <option value="active">Active</option>
      <option value="archived">Archived</option>
    </select>
    <select data-links-folder><option value="all">All</option></select>
    <select data-links-sort><option value="recent" selected>Recent</option><option value="clicks">Clicks</option></select>
    <button data-links-new></button>
    <button data-links-export></button>
    <button data-links-import></button>
    <div data-links-list></div>
    <button data-domains-new></button>
    <div data-domains-list></div>
  </div>`;

/* ------------------------------------------------------------- load */
["ws-logic.js", "ws-ui.js", "links.js", "domains.js"].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(JS, f), "utf8"), sandbox);
});

/* ---------------------------------------------------------------- tests */
const L_UTM_KEYS = sandbox.WSLogic.UTM_KEYS;
console.log("\n[Smart Links view]");
check("seed data renders a table row per link", () => {
  const n = rows().length;
  if (n < 3) throw new Error("expected seeded rows, got " + n);
  return n + " rows";
});
check("every row exposes the core actions", () => {
  const r = rows()[0];
  ["data-link-edit", "data-link-copy", "data-link-share", "data-link-hist", "data-link-menu"]
    .forEach((k) => {
      if (!r.querySelector("[" + k + "]")) throw new Error("missing " + k);
    });
});
check("search narrows the visible rows", () => {
  const input = document.querySelector("[data-links-search]");
  input.value = "wifi";
  fire(input, "input");
  const n = rows().length;
  if (n !== 1) throw new Error("expected 1 row for 'wifi', got " + n);
  input.value = "";
  fire(input, "input");
  return "1 of " + rows().length + " matched";
});
check("status filter narrows the visible rows", () => {
  const sel = document.querySelector("[data-links-status]");
  sel.value = "archived";
  fire(sel, "change");
  const n = rows().length;
  if (n !== 0) throw new Error("expected 0 archived rows, got " + n);
  sel.value = "all";
  fire(sel, "change");
});
check("sorting by clicks puts the busiest link first", () => {
  const sel = document.querySelector("[data-links-sort]");
  sel.value = "clicks";
  fire(sel, "change");
  const first = rows()[0];
  const name = first.querySelector("[data-link-edit]").textContent;
  if (name !== "Spring menu") throw new Error("unexpected first row: " + name);
  sel.value = "recent";
  fire(sel, "change");
  return name;
});
check("the editor dialog opens with the full form", () => {
  document.querySelector("[data-links-new]").click();
  const ov = activeOverlay();
  if (!ov) throw new Error("no overlay created");
  if (ov.hidden) throw new Error("overlay hidden");
  const names = query(ov, "input, select").map((n) => n.name).filter(Boolean);
  ["name", "slug", "destination", "password", "expiresAt", "route_ios", "route_android"].forEach((n) => {
    if (names.indexOf(n) < 0) throw new Error("missing field: " + n);
  });
  L_UTM_KEYS.forEach((k) => {
    if (names.indexOf(k) < 0) throw new Error("missing UTM field: " + k);
  });
  return names.length + " fields";
});
check("the editor refuses to save without a name", () => {
  const ov = activeOverlay();
  fire(ov.querySelector("[data-save-link]"), "click");
  const links = sandbox.WSLinks.db.links;
  if (links.some((l) => l.name === "")) throw new Error("an empty link was saved");
  return "no empty link persisted";
});
check("the editor creates a link and applies UTM parameters", () => {
  const ov = activeOverlay();
  const set = (n, v) => { const f = ov.querySelector("[name='" + n + "']"); f.value = v; };
  set("name", "Test Campaign");
  set("slug", "test-campaign");
  set("destination", "https://example.com/landing");
  set("utm_source", "print");
  set("utm_campaign", "winter");
  fire(ov.querySelector("[data-save-link]"), "click");
  const created = sandbox.WSLinks.db.links.find((l) => l.slug === "test-campaign");
  if (!created) throw new Error("link not created");
  if (created.destination.indexOf("utm_source=print") < 0) throw new Error("utm_source missing: " + created.destination);
  if (created.destination.indexOf("utm_campaign=winter") < 0) throw new Error("utm_campaign missing");
  return created.destination;
});
check("the new link shows up in the table", () => {
  const names = rows().map((r) => r.querySelector("[data-link-edit]").textContent);
  if (names.indexOf("Test Campaign") < 0) throw new Error("not rendered");
});
check("a duplicate short code is rejected", () => {
  document.querySelector("[data-links-new]").click();
  const ov = activeOverlay();
  const set = (n, v) => { const f = ov.querySelector("[name='" + n + "']"); f.value = v; };
  set("name", "Clash");
  set("slug", "test-campaign");
  set("destination", "https://example.com/other");
  const before = sandbox.WSLinks.db.links.length;
  fire(ov.querySelector("[data-save-link]"), "click");
  eq(sandbox.WSLinks.db.links.length, before, "a duplicate slug was accepted");
});
check("the share dialog renders a QR preview", () => {
  const ov = activeOverlay();
  const row = rows().find((r) => r.querySelector("[data-link-edit]").textContent === "Test Campaign");
  fire(row.querySelector("[data-link-share]"), "click");
  const ov2 = activeOverlay();
  if (!ov2.querySelector("[data-share-qr]")) throw new Error("no QR host");
  const url = ov2.querySelector("[data-share-url]").value;
  if (url.indexOf("test-campaign") < 0) throw new Error("unexpected short url: " + url);
  return url;
});
check("closing the dialog hides the overlay", () => {
  const ov = activeOverlay();
  fire(ov.querySelector("[data-dialog-close]"), "click");
  if (!ov.hidden) throw new Error("overlay still visible");
});

console.log("\n[Domains view]");
check("seeded domains render rows", () => {
  const n = domainRows().length;
  if (n < 2) throw new Error("expected seeded domains, got " + n);
  return n + " rows";
});
check("the verified domain carries the active badge", () => {
  const r = domainRows().find((x) => x.textContent.indexOf("acme-shop.com") >= 0);
  if (!r.querySelector(".ws-badge.is-active")) throw new Error("no active badge");
});
check("the pending domain carries the pending badge", () => {
  const r = domainRows().find((x) => x.textContent.indexOf("acmestore.io") >= 0);
  if (!r.querySelector(".ws-badge.is-pending")) throw new Error("no pending badge");
});
check("the DNS records dialog shows a CNAME and a TXT row", () => {
  const r = domainRows()[0];
  fire(r.querySelector("[data-domain-records]"), "click");
  const ov = activeOverlay();
  const types = query(ov, "td").map((t) => t.textContent);
  if (types.indexOf("CNAME") < 0) throw new Error("no CNAME row");
  if (types.indexOf("TXT") < 0) throw new Error("no TXT row");
  return types.length + " cells";
});
check("the DNS records include the verification TXT value", () => {
  const ov = activeOverlay();
  const txt = query(ov, "td").map((t) => t.textContent).join("|");
  if (txt.indexOf("qra-verify=") < 0) throw new Error("no TXT token");
});
check("the add-domain form rejects an invalid root domain", () => {
  fire(document.querySelector("[data-dialog-close]"), "click");
  document.querySelector("[data-domains-new]").click();
  const ov = activeOverlay();
  ov.querySelector("[name='root']").value = "not a domain";
  ov.querySelector("[name='subdomain']").value = "go";
  const before = sandbox.WSDomains.db.domains.length;
  fire(ov.querySelector("[data-save-domain]"), "click");
  eq(sandbox.WSDomains.db.domains.length, before, "an invalid domain was accepted");
});
check("the add-domain form rejects a duplicate hostname", () => {
  const ov = activeOverlay();
  ov.querySelector("[name='root']").value = "acme-shop.com";
  ov.querySelector("[name='subdomain']").value = "go";
  const before = sandbox.WSDomains.db.domains.length;
  fire(ov.querySelector("[data-save-domain]"), "click");
  eq(sandbox.WSDomains.db.domains.length, before, "a duplicate hostname was accepted");
});
check("a valid domain is added and opens its DNS records", () => {
  const ov = activeOverlay();
  ov.querySelector("[name='root']").value = "newshop.com";
  ov.querySelector("[name='subdomain']").value = "link";
  fire(ov.querySelector("[data-save-domain]"), "click");
  const added = sandbox.WSDomains.db.domains.find((d) => d.root === "newshop.com");
  if (!added) throw new Error("domain not added");
  eq(added.status, "pending", "new domain should be pending");
  if (!added.token) throw new Error("no verification token");
  return "token " + added.token;
});
check("the new domain appears in the table", () => {
  const text = domainRows().map((r) => r.textContent).join("|");
  if (text.indexOf("link.newshop.com") < 0) throw new Error("not rendered");
});
check("the root redirect dialog saves a URL", () => {
  const r = domainRows().find((x) => x.textContent.indexOf("acmestore.io") >= 0);
  fire(r.querySelector("[data-domain-records]"), "click");
  const ov = activeOverlay();
  fire(ov.querySelector("[data-root-redirect]"), "click");
  const ov2 = activeOverlay();
  const input = ov2.querySelector("[name='rootRedirect']");
  if (!input) throw new Error("no redirect field");
  input.value = "https://acmestore.io/landing";
  fire(ov2.querySelector("[data-save-redirect]"), "click");
  const d = sandbox.WSDomains.db.domains.find((x) => x.root === "acmestore.io");
  eq(d.rootRedirect, "https://acmestore.io/landing");
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
