/* cdp.mjs — zero-dependency Chrome DevTools runner (Node 22 has global WebSocket)
 *
 *   node _recon/cdp.mjs <url> [expressionFile] [waitMs]
 *
 * Boots chrome-headless-shell with a debugging port, opens <url>, waits for
 * the page, then evaluates the expression (awaitPromise: true) and prints the
 * returned value as JSON. Used by every browser-level test in this project.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const CHROME =
  "C:/Users/YU J/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe";

let raw = process.argv[2] || "";
const url = /^(https?|file):/.test(raw)
  ? raw
  : "file:///" + encodeURI(raw.replace(/\\/g, "/"));
const exprFile = process.argv[3];
const waitMs = Number(process.argv[4] || 0);

if (!url) {
  console.error("usage: node _recon/cdp.mjs <url> [expressionFile] [waitMs]");
  process.exit(2);
}

const expression = exprFile ? readFileSync(exprFile, "utf8") : "1+1";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function launch() {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      CHROME,
      [
        "--headless",
        "--disable-gpu",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--allow-file-access-from-files",
        "--remote-debugging-port=0",
        "--window-size=1440,900",
        "about:blank"
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    let buf = "";
    const onData = (d) => {
      buf += d.toString();
      const m = /ws:\/\/[\d.]+:\d+\/devtools\/browser\/[a-z0-9-]+/i.exec(buf);
      if (m) {
        clearTimeout(timer);
        resolve({ proc, wsUrl: m[0] });
      }
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    const timer = setTimeout(() => reject(new Error("devtools port not announced\n" + buf)), 15000);
  });
}

class Cdp {
  constructor(ws, sessionId) {
    this.ws = ws;
    this.sessionId = sessionId;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (this.sessionId) payload.sessionId = this.sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error("timeout: " + method));
        }
      }, 60000);
    });
  }
}

async function main() {
  const { proc, wsUrl } = await launch();
  try {
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener("open", res, { once: true });
      ws.addEventListener("error", rej, { once: true });
    });

    const browser = new Cdp(ws);
    const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await browser.send("Target.attachToTarget", { targetId, flatten: true });
    const page = new Cdp(ws, sessionId);

    await page.send("Page.enable");
    await page.send("Runtime.enable");

    await page.send("Page.navigate", { url });

    /* Poll in separate evaluations: each call binds to the current execution
       context, so we survive the navigation instead of being stranded in the
       destroyed about:blank context. */
    let navigated = false;
    for (let i = 0; i < 100 && !navigated; i++) {
      await sleep(150);
      try {
        const r = await page.send("Runtime.evaluate", {
          expression: "document.readyState + '|' + location.href",
          returnByValue: true
        });
        const v = r.result && r.result.value;
        if (typeof v === "string") {
          const [state, href] = v.split("|");
          if (state === "complete" && href && href.indexOf("about:blank") < 0) navigated = true;
        }
      } catch (e) {
        /* context swapped mid-poll — retry */
      }
    }
    if (waitMs) await sleep(waitMs);

    const res = await page.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true
    });

    if (res.exceptionDetails) {
      console.error("EXCEPTION: " + JSON.stringify(res.exceptionDetails.exception || res.exceptionDetails));
      process.exitCode = 1;
    } else {
      const v = res.result && res.result.value;
      console.log(typeof v === "string" ? v : JSON.stringify(v, null, 2));
    }
    ws.close();
  } finally {
    proc.kill("SIGKILL");
  }
}

main().catch((e) => {
  console.error("CDP ERROR: " + (e && e.stack ? e.stack : e));
  process.exit(1);
});
