// Standalone verification harness for qr-core.js (run with: node test-qr.js)
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const sandbox = { window: {}, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "site", "assets", "js", "qr-core.js"), "utf8"), sandbox);
const Q = sandbox.window.QRCodeCore;

const cases = [
  ["https://qra.com/en-US", "M"],
  ["https://qra.com/en-US", "L"],
  ["https://qra.com/en-US", "Q"],
  ["https://qra.com/en-US", "H"],
  ["HELLO WORLD", "M"],
  ["12345678901234567890", "M"],
  ["WIFI:T:WPA;S:MyNet;P:pass123;;", "Q"],
  ["BEGIN:VCARD\nVERSION:3.0\nN:Doe;John\nEND:VCARD", "H"],
  ["mailto:hi@example.com?subject=Test", "M"],
  ["https://example.com/" + "a".repeat(600), "L"],
  ["https://example.com/" + "a".repeat(1500), "M"],
];

let fails = 0;
for (const [txt, ec] of cases) {
  try {
    const qr = Q.create(txt, { ecLevel: ec });
    let dark = 0;
    qr.modules.forEach((v) => { if (v) dark++; });
    const pct = Math.round((dark / (qr.size * qr.size)) * 100);
    const ok = qr.size === qr.version * 4 + 17 && pct > 30 && pct < 70;
    if (!ok) fails++;
    console.log(`${ok ? "OK  " : "BAD "} ${ec} v${qr.version} size=${qr.size} dark=${pct}% mode=${qr.mode} :: ${JSON.stringify(txt.slice(0, 30))}`);
  } catch (e) {
    fails++;
    console.log(`FAIL ${ec} ${JSON.stringify(txt.slice(0, 30))} :: ${e.message}`);
  }
}

// structural assertions on a known-good code
const qr = Q.create("https://qra.com/en-US", { ecLevel: "M" });
const s = qr.size;
const at = (r, c) => qr.modules[r * s + c];
const struct =
  at(0, 0) === true && at(1, 1) === false && at(3, 3) === true && // top-left eye
  at(0, s - 7) === true && at(3, s - 4) === true &&            // top-right eye
  at(s - 7, 0) === true && at(s - 4, 3) === true &&            // bottom-left eye
  at(s - 8, 8) === true;                                       // dark module
console.log(struct ? "OK   structure assertions (eyes + dark module)" : "BAD  structure assertions");
if (!struct) fails++;

const svg = Q.toSVGPath(qr, { size: 512 });
console.log(svg.startsWith("<svg") && svg.includes("</svg>") ? "OK   SVG export" : "BAD  SVG export");
if (!(svg.startsWith("<svg") && svg.includes("</svg>"))) fails++;

console.log(fails === 0 ? "\nALL PASS" : `\n${fails} FAILURE(S)`);
process.exit(fails === 0 ? 0 : 1);
