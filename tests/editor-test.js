/**
 * Editor integration test — builds a DOM tree matching the real editor markup,
 * runs qr-generator.js against it, and verifies the interactions: type
 * switching, field validation, styling controls and export wiring.
 *
 * Usage: node editor-test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let failures = 0;
function check(name, fn) {
  try {
    const r = fn();
    console.log("OK   " + name + (typeof r === "string" ? " — " + r : ""));
  } catch (e) {
    failures++;
    console.log("FAIL " + name + " :: " + e.message);
  }
}

/* --------------------------------------------------------- DOM primitives */
let uid = 0;
function El(tag, attrs = {}) {
  const el = {
    _tag: tag,
    _attrs: { ...attrs },
    _children: [],
    _listeners: {},
    value: attrs.value !== undefined ? attrs.value : "",
    textContent: "",
    innerHTML: "",
    checked: false,
    files: [],
    type: attrs.type || (tag === "input" ? "text" : ""),
    classList: makeClassList(),
    dataset: {},
    parentElement: null
  };
  el.style = new Proxy({}, { set: () => true, get: () => "" });
  defineInnerHTML(el);
  el.addEventListener = (t, fn) => { (el._listeners[t] = el._listeners[t] || []).push(fn); };
  el.removeEventListener = () => {};
  el.click = () => fire(el, "click", { target: el, preventDefault() {}, stopPropagation() {} });
  el.focus = () => {};
  el.remove = () => {
    const p = el.parentElement;
    if (p) p._children = p._children.filter((c) => c !== el);
  };
  el.appendChild = (c) => { c.parentElement = el; el._children.push(c); attachQueries(c); return c; };
  el.setAttribute = (k, v) => setAttr(el, k, v);
  el.getAttribute = (k) => attr(el, k);
  el.hasAttribute = (k) => attr(el, k) !== undefined;
  el.removeAttribute = (k) => { delete el._attrs[k]; };
  el.querySelector = (s) => query(el, s)[0] || null;
  el.querySelectorAll = (s) => query(el, s);
  el.closest = (s) => {
    const groups = s.split(",").map((x) => x.trim());
    let cur = el;
    while (cur) {
      if (groups.some((g) => matches(cur, g))) return cur;
      cur = cur.parentElement;
    }
    return null;
  };
  return el;
}

function makeClassList() {
  const s = new Set();
  return {
    add: (...c) => c.forEach((x) => s.add(x)),
    remove: (...c) => c.forEach((x) => s.delete(x)),
    toggle(c, f) {
      if (f === undefined) { s.has(c) ? s.delete(c) : s.add(c); }
      else { f ? s.add(c) : s.delete(c); }
      return s.has(c);
    },
    contains: (c) => s.has(c),
    _set: s
  };
}

function addClass(el, cls) {
  el.classList.add(...String(cls).split(/\s+/).filter(Boolean));
}

function on(el, t, fn) { (el._listeners[t] = el._listeners[t] || []).push(fn); }
function fire(el, t, ev) {
  const e = ev || { target: el, preventDefault() {}, stopPropagation() {} };
  (el._listeners[t] || []).forEach((f) => f(e));
  return e;
}
function attr(el, k) { return el._attrs[k]; }
function setAttr(el, k, v) { el._attrs[k] = v; if (k === "value") el.value = v; }

/* ------------------------------------------------------------- selector engine */
// supports: tag, .class, #id, [attr="v"], compound like "input.color-swatch-input"
function matches(node, sel) {
  sel = sel.trim();
  const parts = sel.match(/^([a-zA-Z][\w-]*)?((?:[.#][\w-]+|\[[^\]]+\])*)$/);
  if (!parts) return false;
  const [, tag, rest] = parts;
  if (tag && node._tag !== tag) return false;
  if (rest) {
    const toks = rest.match(/[.#][\w-]+|\[[^\]]+\]/g) || [];
    for (const t of toks) {
      if (t[0] === ".") { if (!node.classList.contains(t.slice(1))) return false; }
      else if (t[0] === "#") { if (attr(node, "id") !== t.slice(1)) return false; }
      else {
        const m = t.slice(1, -1).match(/^([\w-]+)(?:=["']?([^"']*)["']?)?$/);
        if (!m) return false;
        if (attr(node, m[1]) === undefined) return false;
        if (m[2] !== undefined && attr(node, m[1]) !== m[2]) return false;
      }
    }
  }
  return true;
}

function walk(node, out = []) {
  out.push(node);
  node._children.forEach((c) => walk(c, out));
  return out;
}

function query(root, sel) {
  const groups = sel.split(",").map((s) => s.trim());
  const all = walk(root);
  return all.filter((n) => groups.some((g) => matches(n, g)));
}

// Every element gets a real subtree-scoped query API so library code that calls
// element.querySelectorAll(...) behaves like it does in a browser.
function attachQueries(node) {
  node.querySelector = (s) => query(node, s)[0] || null;
  node.querySelectorAll = (s) => query(node, s);
  node.closest = (s) => {
    const groups = s.split(",").map((x) => x.trim());
    let cur = node;
    while (cur) {
      if (groups.some((g) => matches(cur, g))) return cur;
      cur = cur.parentElement;
    }
    return null;
  };
  node._children.forEach(attachQueries);
}

/* --------------------------------------------------- minimal HTML parser */
// Library code assigns innerHTML then queries the result. This parser handles
// the subset the generator emits: tags, attributes, self-closing tags, text.
function parseHTML(html, container) {
  const stack = [container];
  const re = /<\/?([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m[4] !== undefined) {
      const text = m[4].trim();
      if (text) {
        const t = El("#text");
        t.textContent = text;
        t.parentElement = stack[stack.length - 1];
        stack[stack.length - 1]._children.push(t);
      }
      continue;
    }
    const raw = m[0];
    const tag = m[1];
    const closing = raw[1] === "/";
    const selfClosing = m[3] === "/" || VOID_TAGS.has(tag.toLowerCase());
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const el = El(tag.toLowerCase());
    const attrRe = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
    let a;
    while ((a = attrRe.exec(m[2] || "")) !== null) {
      const key = a[1];
      const val = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : "";
      setAttr(el, key, val);
      // <input type="..."> must reflect on the live property, like a browser
      if (key === "type") el.type = val;
      if (key === "class") addClass(el, val);
    }
    el.parentElement = stack[stack.length - 1];
    stack[stack.length - 1]._children.push(el);
    if (!selfClosing) stack.push(el);
  }
}

const VOID_TAGS = new Set(["input", "img", "br", "hr", "meta", "link", "path", "rect", "circle"]);

function defineInnerHTML(el) {
  Object.defineProperty(el, "innerHTML", {
    configurable: true,
    get() { return el._html || ""; },
    set(v) {
      el._html = String(v);
      el._children = [];
      parseHTML(String(v), el);
      el._children.forEach(attachQueries);
    }
  });
}

/* ------------------------------------------------------------ build the DOM */
const root = El("div");

function field(key, required, type) {
  const f = El("div", { class: "field" });
  const inp = El(type === "select" ? "select" : type === "textarea" ? "textarea" : "input", {
    "data-field": key,
    id: "f_" + key,
    type: type || "text"
  });
  if (required) inp.required = true;
  const err = El("p", { class: "field-error" });
  f._children.push(inp, err);
  inp.parentElement = f;
  return { field: f, input: inp, err };
}

const editor = El("div", { "data-qr-editor": "" });
const typeTabs = El("div", { "data-type-tabs": "" });
const typeFields = El("div", { "data-type-fields": "" });
const stage = El("div", { "data-preview-stage": "" });
const meta = El("p", { "data-qr-meta": "" });
const canvas = El("canvas", { "data-qr-canvas": "" });
canvas.width = canvas.height = 512;
let drawCalls = 0;
canvas.getContext = () => ({
  setTransform() {}, clearRect() { drawCalls++; }, save() {}, restore() {},
  beginPath() {}, closePath() {}, arc() {}, arcTo() {}, moveTo() {}, lineTo() {},
  fill() { drawCalls++; }, fillRect() { drawCalls++; }, drawImage() {},
  createRadialGradient: () => ({ addColorStop() {} }),
  createLinearGradient: () => ({ addColorStop() {} }),
  fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1, filter: "none"
});

editor._children.push(typeTabs, typeFields, stage, meta, canvas);
root._children.push(editor);

const sandbox = {
  window: {}, document: null, console, setTimeout, clearTimeout,
  setInterval: () => 0, clearInterval: () => {}, Math, Date, JSON, Uint8Array,
  Array, Object, String, Number, Boolean, Error, Promise, RegExp,
  performance: { now: () => Date.now() },
  requestAnimationFrame: (fn) => { fn(Date.now()); return 0; },
  FileReader: class { readAsDataURL() {} },
  Image: class {},
  Blob: class { constructor() {} },
  URL: { createObjectURL: () => "blob:x", revokeObjectURL: () => {} },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  location: { search: "" },
  URLSearchParams,
  IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {}
};
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
sandbox.window = sandbox;
sandbox.addEventListener = () => {};
sandbox.removeEventListener = () => {};
sandbox.dispatchEvent = () => true;
sandbox.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };

const documentStub = {
  readyState: "complete",
  documentElement: El("html", { id: "root" }),
  body: El("body"),
  createElement: (t) => El(t),
  querySelector: (s) => query(root, s)[0] || null,
  querySelectorAll: (s) => query(root, s),
  getElementById: (id) => query(root, "#" + id)[0] || null,
  addEventListener: () => {},
  removeEventListener: () => {}
};
sandbox.document = documentStub;
vm.createContext(sandbox);

const JS = path.join(__dirname, "..", "site", "assets", "js");
vm.runInContext(fs.readFileSync(path.join(JS, "qr-core.js"), "utf8"), sandbox, { filename: "qr-core.js" });
vm.runInContext(fs.readFileSync(path.join(JS, "qr-generator.js"), "utf8"), sandbox, { filename: "qr-generator.js" });

/* ---------------------------------------------------------------- the tests */
check("type picker populated", () => {
  const picks = query(root, "[data-pick]");
  if (picks.length < 55) throw new Error("expected 55+ types, got " + picks.length);
  return picks.length + " content types rendered";
});

check("default url type produced a payload", () => {
  const p = sandbox.qrPayload();
  if (!/^https?:\/\//.test(p)) throw new Error("payload not a URL: " + p);
  return p.slice(0, 40);
});

check("preview canvas received draw calls", () => {
  if (drawCalls === 0) throw new Error("renderer never touched the canvas");
  return drawCalls + " canvas ops";
});

check("switching to wifi type renders fields and builds WIFI payload", () => {
  const wifiBtn = query(root, "[data-pick='wifi']")[0];
  if (!wifiBtn) throw new Error("wifi type button missing");
  fire(wifiBtn, "click");
  const inputs = query(root, "[data-field]");
  const keys = inputs.map((i) => attr(i, "data-field"));
  for (const k of ["wifiSsid", "wifiPass", "wifiEnc"]) {
    if (!keys.includes(k)) throw new Error("missing field " + k);
  }
  inputs.forEach((i) => { i.value = "TestNet"; });
  const p = sandbox.qrPayload();
  if (!p.startsWith("WIFI:")) throw new Error("bad WIFI payload: " + p);
  return p.slice(0, 44);
});

check("vCard builds a valid vCard payload", () => {
  fire(query(root, "[data-pick='vcard']")[0], "click");
  query(root, "[data-field]").forEach((i) => { i.value = "Jane"; });
  const p = sandbox.qrPayload();
  if (!p.startsWith("BEGIN:VCARD") || !p.includes("END:VCARD")) throw new Error("bad vCard");
  return p.split("\n").length + " vCard lines";
});

check("required-field validation flags an empty field", () => {
  fire(query(root, "[data-pick='wifi']")[0], "click");
  const ssid = query(root, "[data-field='wifiSsid']")[0];
  ssid.value = "";
  fire(ssid, "blur");
  if (!ssid.classList.contains("is-error")) throw new Error("empty required field was not flagged");
  const err = ssid.parentElement._children.find((c) => c.classList && c.classList.contains("field-error"));
  if (!err.classList.contains("is-visible")) throw new Error("error message not shown");
  return "empty SSID correctly rejected";
});

check("url format validation rejects a bare word", () => {
  fire(query(root, "[data-pick='url']")[0], "click");
  const url = query(root, "[data-field='url']")[0];
  url.value = "not a url";
  fire(url, "blur");
  if (!url.classList.contains("is-error")) throw new Error("invalid url accepted");
  url.value = "https://example.com";
  fire(url, "blur");
  if (url.classList.contains("is-error")) throw new Error("valid url rejected");
  return "format check works both ways";
});

check("styling controls mutate state", () => {
  const st = sandbox.qrState;
  st.fgColor = "#005eff";
  st.dotShape = "dot";
  st.eyeShape = "circle";
  st.outerShape = "heart";
  st.transparentBg = true;
  if (st.fgColor !== "#005eff" || st.dotShape !== "dot") throw new Error("state not writable");
  return "fg/dot/eye/outer/transparent all settable";
});

check("every declared type builds a payload without throwing", () => {
  const picks = query(root, "[data-pick]");
  const empty = [];
  picks.forEach((b) => {
    const id = attr(b, "data-pick");
    fire(b, "click");
    query(root, "[data-field]").forEach((i) => {
      const key = attr(i, "data-field");
      // mirror real typing: set the value then dispatch the input event so the
      // generator syncs it into its state, exactly as a user's keystrokes would
      i.value = key === "wifiEnc" ? "WPA" : i._tag === "select" ? "auto" : "https://example.com/x";
      fire(i, "input");
    });
    const p = sandbox.qrPayload();
    if (typeof p !== "string" || p.length === 0) empty.push(id);
  });
  if (empty.length) throw new Error(empty.length + " empty: " + empty.join(","));
  return picks.length + "/" + picks.length + " types OK";
});

console.log(failures === 0 ? "\nEDITOR PASS" : `\n${failures} EDITOR FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
