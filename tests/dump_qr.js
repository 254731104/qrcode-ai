// Dumps a QR matrix to JSON so verify_qr.py can independently decode it.
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const sandbox = { window: {}, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "site", "assets", "js", "qr-core.js"), "utf8"), sandbox);
const Q = sandbox.window.QRCodeCore;

const text = process.argv[2] || "https://qra.com/en-US";
const ec = process.argv[3] || "M";
const out = process.argv[4] || path.join(__dirname, "qr-dump.json");

const qr = Q.create(text, { ecLevel: ec });
fs.writeFileSync(out, JSON.stringify({ text, ecLevel: ec, size: qr.size, version: qr.version, modules: qr.modules.map(Number) }));
console.log("dumped", out, "size", qr.size, "v" + qr.version);
