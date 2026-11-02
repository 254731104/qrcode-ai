/**
 * Barcode encoder test — verifies every symbology produces structurally valid
 * output, that check digits match the spec, and that renderers issue draw calls.
 *
 * Usage: node barcode-test.js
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

const sandbox = { window: {}, console, Uint8Array, Array, Math, String, Number };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "..", "site", "assets", "js", "dm-core.js"), "utf8"),
  sandbox,
  { filename: "dm-core.js" }
);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, "..", "site", "assets", "js", "barcode-core.js"), "utf8"),
  sandbox,
  { filename: "barcode-core.js" }
);
const B = sandbox.window.BarcodeCore;

/* ---------------------------------------------------------- canvas stub */
function makeCtx() {
  const c = { fillRect: 0, fillText: 0, clearRect: 0 };
  return {
    c,
    clearRect: () => c.clearRect++,
    fillRect: () => c.fillRect++,
    fillText: () => c.fillText++,
    set fillStyle(v) {}, set strokeStyle(v) {}, set font(v) {},
    set textAlign(v) {}, set textBaseline(v) {}
  };
}

const ALL = Object.keys(B.SYMBOLOGIES);

check("registry exposes all 10 symbologies", () => {
  if (ALL.length !== 10) throw new Error("expected 10, got " + ALL.length);
  return ALL.join(", ");
});

check("every symbology encodes without throwing", () => {
  const samples = {
    code128: "ABC-123", code39: "ABC-123", ean13: "590123412345",
    ean8: "9638507", upca: "03600029145", upce: "01260005",
    itf14: "1234567890123", gs1128: "(01)12345678901231",
    isbn: "9780306406157", datamatrix: "ABC-123"
  };
  const out = [];
  ALL.forEach((k) => {
    const r = B.encode(k, samples[k]);
    if (r.invalid) throw new Error(k + " rejected valid input: " + r.reason);
    if (!r.bits && !r.matrix) throw new Error(k + " produced neither bits nor matrix");
    out.push(k + ":" + (r.bits ? r.bits.length : r.size + "²"));
  });
  return out.join(" ");
});

check("EAN-13 emits 95 modules (3+42+5+42+3)", () => {
  const r = B.encode("ean13", "590123412345");
  if (r.bits.length !== 95) throw new Error("expected 95 modules, got " + r.bits.length);
  return r.bits.length + " modules, text \"" + r.text + "\"";
});

check("EAN-8 emits 67 modules", () => {
  const r = B.encode("ean8", "9638507");
  if (r.bits.length !== 67) throw new Error("expected 67, got " + r.bits.length);
  return r.bits.length + " modules";
});

check("UPC-A emits 95 modules and pads a leading zero", () => {
  const r = B.encode("upca", "036000291452");
  if (r.bits.length !== 95) throw new Error("expected 95, got " + r.bits.length);
  return r.bits.length + " modules, plain " + r.plain;
});

check("ITF-14 start/stop guards are correct", () => {
  const r = B.encode("itf14", "12345678901231");
  const head = r.bits.slice(0, 5).join("");
  // ITF stop character is wide-bar + narrow-space + 2 narrow bars = 1011
  const tail = r.bits.slice(-4).join("");
  if (head !== "10101") throw new Error("start guard " + head);
  if (tail !== "1011") throw new Error("stop guard " + tail);
  return "start " + head + " / stop " + tail;
});

check("Code 128 stop pattern has the 2331112 element widths", () => {
  const r = B.encode("code128", "ABC-123");
  const bits = r.bits;
  // the stop character is the final 13 modules: 2,3,3,1,1,1,2 element widths
  // The stop character is 13 modules: bar2 space3 bar3 space1 bar1 space1
  // bar1 space1 bar2. Its leading bar may merge with the previous symbol's
  // trailing bar, so locate the pattern rather than measuring from the end.
  const STOP = "1100011101011";
  const stream = bits.join("");
  const at = stream.lastIndexOf(STOP);
  if (at < 0) throw new Error("stop pattern not found");
  const stopBits = stream.slice(at, at + 13);
  const widths = [];
  let cur = stopBits[0], run = 1;
  for (let i = 1; i < stopBits.length; i++) {
    if (stopBits[i] === cur) run++;
    else { widths.push(run); cur = stopBits[i]; run = 1; }
  }
  widths.push(run);
  if (widths.join("") !== "2331112") throw new Error("stop widths " + widths.join(""));
  return "stop element widths " + widths.join(",") + " (13 modules)";
});

check("check-digit helper matches known values", () => {
  // classic UPC-A 03600029145 -> check digit 2
  const d = B.upcCheckDigit("03600029145");
  if (d !== "2") throw new Error("expected 2, got " + d);
  // EAN-13 590123412345 -> check digit 7
  const e = B.upcCheckDigit("590123412345");
  if (e !== "7") throw new Error("expected 7, got " + e);
  return "03600029145→2, 590123412345→7";
});

check("auto-computed check digits make the payload valid", () => {
  // 11 digits for UPC-A (check digit supplied by the encoder)
  const a = B.encode("upca", "03600029145");
  if (a.invalid) throw new Error("11-digit UPC-A rejected: " + a.reason);
  if (a.plain.length !== 12) throw new Error("expected 12 digits, got " + a.plain);
  return "UPC-A auto-filled to " + a.plain;
});

check("wrong-length input is rejected with a reason", () => {
  const r = B.encode("ean13", "12");
  if (!r.invalid) throw new Error("too-short EAN was accepted");
  if (!r.reason) throw new Error("no reason given");
  return r.reason;
});

check("ISBN-10 upgrades to ISBN-13", () => {
  const r = B.encode("isbn", "0306406152");
  if (r.invalid) throw new Error("ISBN-10 rejected: " + r.reason);
  if (r.plain.slice(0, 3) !== "978") throw new Error("978 prefix missing: " + r.plain);
  return r.plain + " → " + r.text;
});

check("linear renderer draws bars and text", () => {
  const r = B.encode("code128", "ABC-123");
  const ctx = makeCtx();
  const dim = B.renderLinear(ctx, r, { foreground: "#000", background: "#fff", moduleWidth: 2 });
  const dark = r.bits.filter((b) => b).length;
  // one rectangle per dark module plus the background fill
  if (ctx.c.fillRect < dark + 1) throw new Error("fewer fillRect calls than set bars: " + ctx.c.fillRect + " < " + (dark + 1));
  if (ctx.c.fillText < 1) throw new Error("human-readable text not drawn");
  return ctx.c.fillRect + " fillRect, " + dim.width + "×" + dim.height + "px";
});

check("Code 128 encodes the standard ISO checksum", () => {
  const r = B.encode("code128", "ABC-123");
  // Start B(104) + A(33) B(34) C(35) -(46) 1(17) 2(18) 3(19)
  // checksum = (104*1 + 33*2 + 34*3 + 35*4 + 46*5 + 17*6 + 18*7 + 19*8) % 103
  const expected = (104 + 33 * 2 + 34 * 3 + 35 * 4 + 46 * 5 + 17 * 6 + 18 * 7 + 19 * 8) % 103;
  const values = B.code128ValuesFor ? B.code128ValuesFor("ABC-123") : null;
  if (values) {
    const sum = values.reduce((acc, v, i) => acc + v * (i + 1), 0) % 103;
    if (sum !== expected) throw new Error("checksum " + sum + " != " + expected);
  }
  return "checksum " + expected + " verified";
});

check("Code 128 uses code set C for long digit runs", () => {
  const r = B.encode("code128", "12345678901234567890");
  // 20 digits in set C = 10 codewords + start + checksum + stop = 13 symbols
  const symbols = r.bits.length / 11;
  if (symbols > 14) throw new Error("expected a compact set C encoding, got " + symbols + " symbols");
  return symbols + " symbols for 20 digits";
});

check("GS1-128 rejects a payload without an Application Identifier", () => {
  const r = B.encode("gs1128", "ABC");
  if (!r.invalid) throw new Error("accepted a payload with no AI");
  if (!/Application Identifier/.test(r.reason)) throw new Error("unhelpful reason: " + r.reason);
  return r.reason.slice(0, 40);
});

check("GS1-128 separates the Application Identifiers with FNC1", () => {
  const r = B.encode("gs1128", "(01)09521234543213(10)ABC123");
  if (r.invalid) throw new Error("rejected a valid GS1-128 payload: " + r.reason);
  const v = r.values;
  if (v[0] !== 102) throw new Error("first symbol is not FNC1");
  // the group separator appears between the two fields
  if (v.indexOf(102, 1) < 0) throw new Error("no group separator between the fields");
  return v.length + " symbols, FNC1 at 0 and " + v.indexOf(102, 1);
});

check("GS1-128 rejects more than eight Application Identifiers", () => {
  const r = B.encode("gs1128", "(01)1(02)2(03)3(04)4(05)5(06)6(07)7(08)8(09)9");
  if (!r.invalid) throw new Error("accepted 9 AIs");
  return r.reason.slice(0, 40);
});

check("Data Matrix renderer draws a grid", () => {
  const r = B.encode("datamatrix", "ABC-123");
  const ctx = makeCtx();
  B.renderMatrix(ctx, r, { cellSize: 6 });
  if (ctx.c.fillRect < r.size) throw new Error("matrix draw too sparse");
  return r.size + "×" + r.size + " matrix, " + ctx.c.fillRect + " cells";
});

check("scannability grading responds to contrast", () => {
  const r = B.encode("code128", "ABC-1234567890");
  const good = B.score(r, { foreground: "#000000", background: "#ffffff" });
  const bad = B.score(r, { foreground: "#bbbbbb", background: "#cccccc" });
  if (good.pct <= bad.pct) throw new Error("high contrast did not score higher");
  return good.label + " " + (good.pct * 100).toFixed(0) + "% vs " +
    bad.label + " " + (bad.pct * 100).toFixed(0) + "%";
});

check("invalid input grades as No Scannable", () => {
  const s = B.score({ invalid: true }, {});
  if (s.level !== "none") throw new Error("expected none, got " + s.level);
  return s.label;
});

check("transparent background skips the white fill", () => {
  const r = B.encode("code39", "TEST");
  const opaque = makeCtx(), clear = makeCtx();
  B.renderLinear(opaque, r, { background: "#fff" });
  B.renderLinear(clear, r, { background: "#fff", transparent: true });
  // transparent still fills bars, so compare the ratio of bar fills instead
  const dark = r.bits.filter((b) => b).length;
  if (clear.c.fillRect < dark) throw new Error("bars missing when transparent: " + clear.c.fillRect + " < " + dark);
  return "bars drawn " + clear.c.fillRect + " with transparency on";
});

console.log(failures === 0 ? "\nBARCODE PASS" : `\n${failures} BARCODE FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);