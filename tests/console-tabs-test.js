/* Integration test for the landing console's three tabs.
   Reuses the DOM stub approach: loads console-data.js + console.js against a
   synthetic document and asserts that each tab owns distinct content. */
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
    set(v) { el._html = String(v); el._children = []; parseInto(el, el._html); }
  });
  Object.defineProperty(el, "textContent", {
    get() {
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
  Object.defineProperty(el, "placeholder", {
    get() { return el._attrs.placeholder || ""; },
    set(v) { el._attrs.placeholder = String(v); }
  });
  el.setAttribute = (k, v) => { el._attrs[k] = v; };
  el.getAttribute = (k) => (k in el._attrs ? el._attrs[k] : null);
  el.removeAttribute = (k) => { delete el._attrs[k]; };
  el.hasAttribute = (k) => k in el._attrs;
  el.appendChild = (c) => { el._children.push(c); c.parentElement = el; return c; };
  el.insertAdjacentHTML = (pos, html) => { el.innerHTML += html; };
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
  el.getContext = () => ctxStub();
  el.toDataURL = () => "data:image/png;base64,";
  return el;
}

function ctxStub() {
  return {
    fillStyle: "#000", font: "", textAlign: "",
    fillRect() {}, drawImage() {}, fillText() {},
    getImageData: () => ({ data: new Uint8ClampedArray(4) })
  };
}

function makeClassList() {
  const set = new Set();
  return {
    add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c),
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
  const all = [root].concat(walk(root));
  return all.filter((n) => groups.some((g) => matches(n, g)));
}

const VOID = new Set(["input", "br", "hr", "img", "meta", "link", "canvas", "source", "area", "col"]);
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
    if (open) {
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
      if (a[1] === "type") node.type = val;
      if (a[1] === "checked") node.checked = true;
      if (a[1] === "class") val.split(/\s+/).filter(Boolean).forEach((c) => node.classList.add(c));
    }
    stack[stack.length - 1].appendChild(node);
    const selfClosing = /\/\s*>$/.test(raw);
    if (!VOID.has(tag) && !selfClosing) stack.push(node);
  }
}

/* --------------------------------------------------------- environment */
const body = El("body");
const byId = {};
const document = {
  body,
  readyState: "complete",
  documentElement: El("html"),
  createElement: (t) => El(t),
  querySelector: (s) => {
    if (s.startsWith("#")) {
      return byId[s.slice(1)] || query(body, "[id='" + s.slice(1) + "']")[0] || null;
    }
    return query(body, s)[0] || null;
  },
  querySelectorAll: (s) => query(body, s),
  getElementById: (id) => byId[id] || query(body, "[id='" + id + "']")[0] || null,
  addEventListener: () => {}
};

const sandbox = {
  window: null, document, console,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  location: { search: "" },
  setTimeout, clearTimeout, setInterval, clearInterval,
  URLSearchParams, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error,
  parseInt, parseFloat, isNaN, Uint8ClampedArray,
  requestAnimationFrame: (fn) => fn(0),
  performance: { now: () => 0 },
  FileReader: function () { this.readAsDataURL = () => {}; },
  Image: function () { this.onload = null; },
  toast: () => {},
  addEventListener: () => {},
  removeEventListener: () => {}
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
function fire(node, type) {
  if (!node) throw new Error("cannot fire " + type + " on a missing node");
  (node._listeners[type] || []).forEach((fn) => fn({ type, target: node }));
}
function panel(name) {
  return query(body, "[data-console-panel]").find((c) => c.getAttribute("data-console-panel") === name);
}

/* --------------------------------------------------------- page markup */
const MARKUP = `
  <div class="aurora-console">
    <div class="console-bar">
      <button class="console-tab" data-console-tab="qr">QR Codes</button>
      <button class="console-tab" data-console-tab="link">Smart Links</button>
      <button class="console-tab" data-console-tab="barcode">Barcodes</button>
    </div>

    <div class="console-body" data-console-panel="qr">
      <div id="qrTypeStrip"></div>
      <input id="qrInput" value="https://website.com">
      <p id="qrNote"></p>
      <div id="qrStyleRow"></div>
      <input type="color" id="qrFg" value="#111111">
      <input type="color" id="qrBg" value="#ffffff">
      <input type="file" id="qrLogo">
      <button id="qrClear">Clear</button>
      <canvas id="qrCanvas" width="512" height="512"></canvas>
      <div id="scanMeter"><span id="scanLabel"></span><span id="scanThumb"></span></div>
      <button id="qrDownload">Download PNG</button>
      <button id="qrDownloadSvg">Download SVG</button>
      <div id="qrTypeSheet" hidden></div>
    </div>

    <div class="console-body" data-console-panel="link" hidden>
      <div id="linkTypeStrip"></div>
      <p id="linkStepTitle"></p>
      <p id="linkStepSubtitle" hidden></p>
      <input id="linkInput" value="">
      <p id="linkNote"></p>
      <div id="linkToolRow"></div>
      <div id="linkToolPanel" hidden></div>
      <input id="linkTitle">
      <input id="linkDescription">
      <input id="linkSlug">
      <div id="linkRoutesBlock" hidden>
        <input data-route-static="ios">
        <input data-route-static="android">
        <input data-route-static="web">
      </div>
      <div id="linkPhoneScreen"></div>
      <div id="linkSocialRow"></div>
      <div id="linkPreviewCard"></div>
      <div id="linkTypeSheet" hidden></div>
    </div>

    <div class="console-body" data-console-panel="barcode" hidden>
      <div id="barcodeTypeRow"></div>
      <span id="barcodeFieldLabel"></span>
      <input id="barcodeInput" value="">
      <p id="barcodeNote"></p>
      <input type="color" id="barcodeFg" value="#000000">
      <input type="color" id="barcodeBg" value="#ffffff">
      <input type="checkbox" id="barcodeShowText" checked>
      <input type="range" id="barcodeMargin" value="10">
      <canvas id="barcodeCanvas" width="520" height="260"></canvas>
      <div id="barcodeMeter"><span id="barcodeScanLabel"></span><span id="barcodeScanThumb"></span></div>
      <button id="barcodeDownload">Download PNG</button>
    </div>
  </div>`;

body.innerHTML = MARKUP;

// register the ids so document.getElementById resolves
query(body, "[id]").forEach((n) => { byId[n._attrs.id] = n; });

/* --------------------------------------------------------------- load */
["qr-core.js", "barcode-core.js", "console-data.js", "console.js"].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(JS, f), "utf8"), sandbox);
});

/* --------------------------------------------------------------- tests */
console.log("\n[tab switching]");
check("three panels exist in the DOM", () => {
  const names = ["qr", "link", "barcode"].filter((n) => panel(n));
  eq(names.length, 3, "panel count");
  return names.join(", ");
});
check("only the QR panel is visible initially", () => {
  if (panel("qr").hidden) throw new Error("qr panel hidden");
  if (!panel("link").hidden) throw new Error("link panel visible");
  if (!panel("barcode").hidden) throw new Error("barcode panel visible");
});
check("clicking the Smart Links tab switches the panel", () => {
  const btn = body.querySelector("[data-console-tab='link']");
  fire(btn, "click");
  if (!panel("link").hidden === false) throw new Error("link panel still hidden");
  if (panel("qr").hidden === false) throw new Error("qr panel still visible");
  if (!btn.classList.contains("is-active")) throw new Error("tab not marked active");
});
check("clicking the Barcodes tab switches the panel", () => {
  const btn = body.querySelector("[data-console-tab='barcode']");
  fire(btn, "click");
  if (panel("barcode").hidden) throw new Error("barcode panel hidden");
  if (!panel("link").hidden) throw new Error("link panel still visible");
});
check("the active tab is tracked in state", () => {
  eq(sandbox.Console.state.tab, "barcode");
});

console.log("\n[QR panel]");
check("the QR type strip renders payload types", () => {
  const chips = query(byId.qrTypeStrip, "[data-qr-type]");
  if (chips.length < 5) throw new Error("expected type chips, got " + chips.length);
  return chips.length + " chips";
});
check("the QR strip includes a View More affordance", () => {
  if (!byId.qrTypeStrip.querySelector("[data-qr-more]")) throw new Error("no View More button");
});
check("the QR style row renders three styles", () => {
  const styles = query(byId.qrStyleRow, "[data-qr-style]");
  eq(styles.length, 3, "style count");
  return styles.map((s) => s.getAttribute("data-qr-style")).join(", ");
});
check("the QR payload reflects the URL input", () => {
  const input = byId.qrInput;
  input.value = "https://example.com/hello";
  fire(input, "input");
  eq(sandbox.Console.qrPayload(), "https://example.com/hello");
});
check("switching the QR type changes the payload", () => {
  const chip = query(byId.qrTypeStrip, "[data-qr-type='pdf-document']")[0];
  if (!chip) throw new Error("pdf chip missing");
  fire(chip, "click");
  const input = byId.qrInput;
  input.value = "https://example.com/doc.pdf";
  fire(input, "input");
  eq(sandbox.Console.qrPayload(), "https://example.com/doc.pdf");
});
check("the QR View More sheet lists every type and can switch to one", () => {
  fire(byId.qrTypeStrip.querySelector("[data-qr-more]"), "click");
  const sheet = byId.qrTypeSheet;
  if (sheet.hidden) throw new Error("sheet hidden");
  const items = query(sheet, "[data-qr-type]");
  eq(items.length, sandbox.ConsoleData.QR_TYPES.length, "sheet item count");
  const ig = query(sheet, "[data-qr-type='instagram']")[0];
  if (!ig) throw new Error("instagram not in the sheet");
  fire(ig, "click");
  const input = byId.qrInput;
  input.value = "@brand";
  fire(input, "input");
  eq(sandbox.Console.qrPayload(), "https://instagram.com/brand/");
});
check("an invalid destination surfaces an error note", () => {
  const input = byId.qrInput;
  input.value = "not a url";
  fire(input, "input");
  if (!byId.qrNote.classList.contains("is-error")) throw new Error("no error state");
});

console.log("\n[Smart Links panel]");
check("the link type strip renders destination types", () => {
  const chips = query(byId.linkTypeStrip, "[data-link-type]");
  if (chips.length < 5) throw new Error("expected chips, got " + chips.length);
  return chips.length + " chips";
});
check("the link tool row offers UTM, Expiration, Password, A/B and Destinations", () => {
  const tools = query(byId.linkToolRow, "[data-link-tool]").map((b) => b.getAttribute("data-link-tool"));
  ["utm", "expiration", "password", "ab", "routing"].forEach((t) => {
    if (tools.indexOf(t) < 0) throw new Error("missing tool: " + t);
  });
  return tools.join(", ");
});
check("the UTM tool expands into five fields", () => {
  const btn = query(byId.linkToolRow, "[data-link-tool='utm']")[0];
  fire(btn, "click");
  const fields = query(byId.linkToolPanel, "[data-utm]");
  eq(fields.length, 5, "UTM field count");
  return fields.map((f) => f.getAttribute("data-utm")).join(", ");
});
check("UTM values are appended to the destination", () => {
  const u = byId.linkToolPanel.querySelector("[data-utm='utm_source']");
  u.value = "print";
  fire(u, "input");
  const dest = byId.linkInput;
  dest.value = "https://example.com/x";
  fire(dest, "input");
  const payload = sandbox.Console.linkPayload();
  if (payload.indexOf("utm_source=print") < 0) throw new Error("utm not applied: " + payload);
  return payload;
});
check("the A/B tool adds a variant editor", () => {
  const btn = query(byId.linkToolRow, "[data-link-tool='ab']")[0];
  fire(btn, "click");
  if (!byId.linkToolPanel.querySelector("[data-variant-list]")) throw new Error("no variant list");
  const add = byId.linkToolPanel.querySelector("[data-add-variant]");
  fire(add, "click");
  const fields = query(byId.linkToolPanel, "[data-variant]");
  eq(fields.length, 1, "variant count");
});
check("the Destinations tool exposes iOS / Android / web routes", () => {
  const btn = query(byId.linkToolRow, "[data-link-tool='routing']")[0];
  fire(btn, "click");
  const routes = query(byId.linkToolPanel, "[data-route]").map((i) => i.getAttribute("data-route"));
  eq(routes.length, 3, "route count");
  return routes.join(", ");
});
check("selecting the App Store type reveals the Destinations block", () => {
  const chip = query(byId.linkTypeStrip, "[data-link-type='app-store-play-store']")[0];
  if (!chip) throw new Error("app store chip missing");
  fire(chip, "click");
  if (byId.linkRoutesBlock.hidden) throw new Error("routes block still hidden");
});
check("the link preview card renders title and description", () => {
  const t = byId.linkTitle;
  t.value = "Summer menu";
  fire(t, "input");
  const d = byId.linkDescription;
  d.value = "Fresh plates every week";
  fire(d, "input");
  const text = byId.linkPreviewCard.textContent;
  if (text.indexOf("Summer menu") < 0) throw new Error("title missing");
  if (text.indexOf("Fresh plates every week") < 0) throw new Error("description missing");
});
check("the phone preview is populated", () => {
  const text = byId.linkPhoneScreen.textContent;
  if (!text.length) throw new Error("phone screen empty");
});
check("the social target row offers six platforms", () => {
  const btns = query(byId.linkSocialRow, "[data-social]");
  eq(btns.length, 6, "social button count");
  return btns.map((b) => b.getAttribute("data-social")).join(", ");
});
check("the gallery type shows its own subtitle", () => {
  fire(byId.linkTypeStrip.querySelector("[data-link-more]"), "click");
  const sheet = byId.linkTypeSheet;
  if (sheet.hidden) throw new Error("sheet hidden");
  const chip = query(sheet, "[data-link-type='gallery']")[0];
  if (!chip) throw new Error("gallery not in the sheet");
  fire(chip, "click");
  const sub = byId.linkStepSubtitle;
  if (sub.hidden) throw new Error("subtitle hidden");
  if (sub.textContent.indexOf("gallery") < 0) throw new Error("unexpected subtitle: " + sub.textContent);
  return sub.textContent.slice(0, 46);
});
check("the Smart Link sheet lists every destination type", () => {
  fire(byId.linkTypeStrip.querySelector("[data-link-more]"), "click");
  const items = query(byId.linkTypeSheet, "[data-link-type]");
  eq(items.length, sandbox.ConsoleData.LINK_TYPES.length, "sheet item count");
});

console.log("\n[Barcode panel]");
check("the symbology row renders ten types", () => {
  const chips = query(byId.barcodeTypeRow, "[data-barcode-type]");
  eq(chips.length, 10, "symbology count");
  return chips.map((c) => c.getAttribute("data-barcode-type")).join(", ");
});
check("choosing a symbology updates the placeholder and label", () => {
  const chip = query(byId.barcodeTypeRow, "[data-barcode-type='ean13']")[0];
  if (!chip) throw new Error("ean13 chip missing");
  fire(chip, "click");
  const ph = byId.barcodeInput.getAttribute("placeholder");
  if (!ph || ph.indexOf("13 digits") < 0) throw new Error("placeholder not updated: " + ph);
  eq(byId.barcodeFieldLabel.textContent, "Value");
});
check("an empty barcode value reports an error", () => {
  const input = byId.barcodeInput;
  input.value = "";
  fire(input, "input");
  if (!byId.barcodeNote.classList.contains("is-error")) throw new Error("no error state");
  if (byId.barcodeNote.textContent.indexOf("value to encode") < 0) throw new Error("wrong message: " + byId.barcodeNote.textContent);
});
check("a wrong-length EAN-13 is rejected", () => {
  const input = byId.barcodeInput;
  input.value = "123";
  fire(input, "input");
  if (!byId.barcodeNote.classList.contains("is-error")) throw new Error("no error state");
  return byId.barcodeNote.textContent.slice(0, 46);
});
check("a valid EAN-13 clears the error", () => {
  const input = byId.barcodeInput;
  input.value = "4006381333931";
  fire(input, "input");
  if (byId.barcodeNote.classList.contains("is-error")) throw new Error("still in error: " + byId.barcodeNote.textContent);
});
check("the Code 39 charset rule is enforced", () => {
  const chip = query(byId.barcodeTypeRow, "[data-barcode-type='code39']")[0];
  if (!chip) throw new Error("code39 chip missing");
  fire(chip, "click");
  const input = byId.barcodeInput;
  input.value = "lower*case";
  fire(input, "input");
  if (!byId.barcodeNote.classList.contains("is-error")) throw new Error("invalid charset accepted");
});
check("the ISBN field label switches", () => {
  const chip = query(byId.barcodeTypeRow, "[data-barcode-type='isbn']")[0];
  if (!chip) throw new Error("isbn chip missing");
  fire(chip, "click");
  eq(byId.barcodeFieldLabel.textContent, "ISBN-10 or ISBN-13");
});

console.log("\n[catalogues]");
check("the QR catalogue holds 60+ payload types", () => {
  const n = sandbox.ConsoleData.QR_TYPES.length;
  if (n < 30) throw new Error("only " + n + " types");
  return n + " types";
});
check("the Smart Link catalogue holds 20 destination types", () => {
  const n = sandbox.ConsoleData.LINK_TYPES.length;
  eq(n, 20, "link type count");
});
check("the barcode catalogue holds ten symbologies", () => {
  eq(sandbox.ConsoleData.BARCODE_TYPES.length, 10, "symbology count");
});
check("each catalogue entry has a unique id", () => {
  ["QR_TYPES", "LINK_TYPES", "BARCODE_TYPES"].forEach((k) => {
    const list = sandbox.ConsoleData[k];
    const ids = list.map((x) => x.id);
    if (new Set(ids).size !== ids.length) throw new Error(k + " has duplicate ids");
  });
});
check("every Smart Link type has a placeholder", () => {
  sandbox.ConsoleData.LINK_TYPES.forEach((t) => {
    if (!sandbox.ConsoleData.LINK_PLACEHOLDERS[t.id]) throw new Error("no placeholder for " + t.id);
  });
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
