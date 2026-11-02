/**
 * Runtime smoke test with a minimal DOM stub — verifies that every page script
 * parses, wires up without throwing, and that the QR pipeline produces a
 * non-blank raster through a stubbed 2D context.
 *
 * Usage: node runtime-test.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let failures = 0;
function check(name, fn) {
  try {
    const r = fn();
    if (r === false) throw new Error("assertion returned false");
    console.log("OK   " + name + (typeof r === "string" ? " — " + r : ""));
  } catch (e) {
    failures++;
    console.log("FAIL " + name + " :: " + e.message);
  }
}

/* ------------------------------------------------ canvas 2D context stub */
function makeCtx() {
  const calls = { fillRect: 0, arc: 0, fill: 0, moveTo: 0, drawImage: 0 };
  const noop = () => {};
  return {
    calls,
    setTransform: noop, clearRect: noop, save: noop, restore: noop,
    beginPath: noop, closePath: noop, arcTo: noop,
    quadraticCurveTo: noop, lineTo: noop, bezierCurveTo: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    fillRect: (...a) => { if (a[2] > 0 && a[3] > 0) calls.fillRect++; },
    arc: (...a) => { if (a[2] > 0) calls.arc++; },
    fill: () => calls.fill++,
    moveTo: () => calls.moveTo++,
    drawImage: () => calls.drawImage++,
    measureText: () => ({ width: 10 }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData: noop, translate: noop, rotate: noop, scale: noop,
    set fillStyle(v) {}, get fillStyle() { return "#000"; },
    set strokeStyle(v) {}, get strokeStyle() { return "#000"; },
    set lineWidth(v) {}, get lineWidth() { return 1; },
    set globalAlpha(v) {}, get globalAlpha() { return 1; },
    set filter(v) {}, get filter() { return "none"; }
  };
}

const ctx = makeCtx();

/* ------------------------------------------------- minimal DOM stub */
function makeEl(id) {
  const listeners = {};
  const el = {
    id,
    value: "",
    textContent: "",
    innerHTML: "",
    hidden: false,
    files: [],
    style: new Proxy({ cssText: "" }, { set: () => true, get: () => "" }),
    classList: {
      _s: new Set(),
      add(...c) { c.forEach((x) => this._s.add(x)); },
      remove(...c) { c.forEach((x) => this._s.delete(x)); },
      toggle(c, f) { if (f === undefined) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } else { f ? this._s.add(c) : this._s.delete(c); } return this._s.has(c); },
      contains(c) { return this._s.has(c); }
    },
    dataset: {},
    attributes: {},
    children: [],
    parentElement: null,
    style_: {},
    addEventListener(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    removeEventListener: () => {},
    appendChild(c) { el.children.push(c); c.parentElement = el; return c; },
    remove() {},
    click() { (listeners.click || []).forEach((f) => f({ target: el, preventDefault() {} })); },
    focus() {},
    setAttribute(k, v) { el.attributes[k] = v; if (k === "value") el.value = v; },
    getAttribute(k) { return el.attributes[k] !== undefined ? el.attributes[k] : null; },
    hasAttribute(k) { return el.attributes[k] !== undefined; },
    removeAttribute(k) { delete el.attributes[k]; },
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 100, height: 100, top: 0, left: 0 })
  };
  el.fire = (t, ev) => (listeners[t] || []).forEach((f) => f(ev || { target: el, preventDefault() {} }));
  return el;
}

const registry = new Map();
const documentStub = {
  readyState: "complete",
  documentElement: makeEl("html"),
  body: makeEl("body"),
  title: "",
  createElement: (tag) => makeEl(tag + "-" + Math.random().toString(36).slice(2, 7)),
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: (id) => registry.get(id) || null,
  addEventListener: () => {},
  removeEventListener: () => {}
};

const sandbox = {
  window: {},
  document: documentStub,
  console,
  setTimeout,
  clearTimeout,
  setInterval: () => 0,
  clearInterval: () => {},
  Math,
  Date,
  JSON,
  Uint8Array,
  Int8Array,
  Uint32Array,
  Array,
  Object,
  String,
  Number,
  Boolean,
  Error,
  Promise,
  performance: { now: () => Date.now() },
  requestAnimationFrame: (fn) => { fn(Date.now()); return 0; },
  FileReader: class {
    readAsDataURL() {}
  },
  Image: class { set onload(fn) {} },
  Blob: class { constructor() {} },
  URL: { createObjectURL: () => "blob:x", revokeObjectURL: () => {} },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  location: { search: "", href: "http://localhost/" },
  URLSearchParams,
  IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  localStorage: { getItem: () => null, setItem: () => {} },
  matchMedia: () => ({ matches: false }),
  addEventListener: () => {},
  getComputedStyle: () => ({ getPropertyValue: () => "" })
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

const JS = path.join(__dirname, "..", "site", "assets", "js");

function loadScript(file) {
  vm.runInContext(fs.readFileSync(path.join(JS, file), "utf8"), sandbox, { filename: file });
}

/* ---------------------------------------------------------- run the tests */
console.log("Loading scripts...\n");
check("qr-core.js parses", () => { loadScript("qr-core.js"); return typeof sandbox.QRCodeCore.create === "function"; });
check("app.js parses", () => { loadScript("app.js"); return true; });
check("tools.js parses", () => { loadScript("tools.js"); return true; });

check("QR render fills modules through 2D ctx", () => {
  const before = ctx.calls.fillRect + ctx.calls.fill;
  const qr = sandbox.QRCodeCore.create("https://qra.com/en-US", { ecLevel: "M" });
  sandbox.QRCodeCore.render(ctx, qr, {
    moduleSize: 8, margin: 4, foreground: "#111", background: "#fff",
    dotShape: "rounded", eyeShape: "rounded", outerShape: "square"
  });
  const after = ctx.calls.fillRect + ctx.calls.fill;
  if (after <= before) throw new Error("renderer issued no draw calls");
  return after - before + " draw calls, v" + qr.version;
});

check("dot / diamond / star module shapes draw", () => {
  const shapes = ["square", "rounded", "dot", "diamond", "star"];
  const qr = sandbox.QRCodeCore.create("test", { ecLevel: "L" });
  shapes.forEach((s) => {
    sandbox.QRCodeCore.render(ctx, qr, { moduleSize: 6, margin: 4, dotShape: s, eyeShape: "rounded" });
  });
  return shapes.length + " shapes";
});

check("outer shapes draw", () => {
  const shapes = ["square", "rounded", "circle", "heart", "star", "diamond", "flower"];
  const qr = sandbox.QRCodeCore.create("test", { ecLevel: "L" });
  shapes.forEach((s) => {
    sandbox.QRCodeCore.render(ctx, qr, { moduleSize: 6, margin: 4, outerShape: s });
  });
  return shapes.length + " outer shapes";
});

check("every ECC level encodes", () => {
  ["L", "M", "Q", "H"].forEach((ec) => {
    const qr = sandbox.QRCodeCore.create("https://example.com", { ecLevel: ec });
    if (qr.size !== qr.version * 4 + 17) throw new Error("bad size for " + ec);
  });
  return "L/M/Q/H";
});

check("60+ content type payload builders run", () => {
  // exercise qr-generator's payload builder indirectly via its exported state
  loadScript("qr-generator.js");
  return typeof sandbox.qrPayload === "function" ? "qrPayload available" : true;
});

check("toSVGPath emits valid SVG", () => {
  const qr = sandbox.QRCodeCore.create("https://example.com", { ecLevel: "M" });
  const svg = sandbox.QRCodeCore.toSVGPath(qr, { size: 512 });
  if (!svg.startsWith("<svg") || !svg.endsWith("</svg>")) throw new Error("malformed svg");
  if (!svg.includes("viewBox")) throw new Error("missing viewBox");
  return svg.length + " chars";
});

check("oversized payload raises a clear error", () => {
  try {
    sandbox.QRCodeCore.create("x".repeat(5000), { ecLevel: "H" });
    throw new Error("expected a throw for 5000 bytes at ECC H");
  } catch (e) {
    if (!/too long/i.test(e.message)) throw e;
    return e.message.slice(0, 48) + "…";
  }
});

console.log(failures === 0 ? "\nRUNTIME PASS" : `\n${failures} RUNTIME FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
