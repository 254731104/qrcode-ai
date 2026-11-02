/**
 * Session flow test — exercises session.js in a stubbed DOM:
 *   seeded accounts, sign-in success/failure, self-provisioning, sign-up,
 *   role gating (admin-only UI), persistence and sign-out.
 *
 * Usage: node session-test.js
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

/* ------------------------------------------------------------ localStorage */
function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _dump: () => Object.fromEntries(map)
  };
}

/* ------------------------------------------------------------- DOM stub */
function makeEl() {
  const el = {
    _attrs: {}, _listeners: {}, children: [], textContent: "",
    hidden: false, value: "", classList: {
      _s: new Set(),
      add(...c) { c.forEach((x) => this._s.add(x)); },
      remove(...c) { c.forEach((x) => this._s.delete(x)); },
      toggle(c, f) { f === undefined ? (this._s.has(c) ? this._s.delete(c) : this._s.add(c)) : (f ? this._s.add(c) : this._s.delete(c)); return this._s.has(c); },
      contains(c) { return this._s.has(c); }
    },
    dataset: {},
    addEventListener(t, f) { (el._listeners[t] = el._listeners[t] || []).push(f); },
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    getAttribute(k) { return el._attrs[k]; },
    setAttribute(k, v) { el._attrs[k] = v; if (k === "value") el.value = v; },
    hasAttribute(k) { return el._attrs[k] !== undefined; },
    focus() {}
  };
  return el;
}

const storage = makeStorage();
const sandbox = {
  window: {}, console, Math, Date, JSON, Object, String, Number, Boolean, Error,
  Promise, RegExp, Uint8Array, setTimeout: (fn) => fn(), clearTimeout() {},
  localStorage: storage,
  document: {
    readyState: "complete",
    querySelectorAll: () => []
  },
  location: { href: "", replace(v) { sandbox.__redirect = v; } }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);

const SRC = path.join(__dirname, "..", "site", "assets", "js", "session.js");
vm.runInContext(fs.readFileSync(SRC, "utf8"), sandbox, { filename: "session.js" });

const Session = sandbox.window.Session;

/* ------------------------------------------------------------- the tests */
check("seeded two demo accounts", () => {
  const users = Session.users();
  if (users.length < 2) throw new Error("expected at least 2 seeded users, got " + users.length);
  return users.map((u) => u.email + " (" + u.role + ")").join(", ");
});

check("super admin signs in with correct password", () => {
  const r = Session.signIn("admin@example.com", "admin123");
  if (!r.ok) throw new Error(r.error);
  if (r.user.role !== "admin") throw new Error("expected admin role, got " + r.user.role);
  return r.user.email + " → " + r.user.role;
});

check("wrong password is rejected", () => {
  const r = Session.signIn("admin@example.com", "nope");
  if (r.ok) throw new Error("wrong password was accepted");
  return r.error;
});

check("member account signs in", () => {
  const r = Session.signIn("demo@example.com", "demo123");
  if (!r.ok) throw new Error(r.error);
  if (r.user.role !== "member") throw new Error("expected member role");
  return r.user.email + " → " + r.user.role;
});

check("email match is case-insensitive", () => {
  const r = Session.signIn("ADMIN@QRCode-AI.com", "admin123");
  if (!r.ok) throw new Error("case-insensitive lookup failed: " + r.error);
  return r.user.email;
});

check("unknown email self-provisions as member", () => {
  const before = Session.users().length;
  const r = Session.signIn("newcomer@example.com", "whatever");
  if (!r.ok) throw new Error(r.error);
  if (r.user.role !== "member") throw new Error("new account should be member");
  if (Session.users().length !== before + 1) throw new Error("user was not persisted");
  return r.user.email + " provisioned";
});

check("sign-up rejects a duplicate email", () => {
  const r = Session.signUp("admin@example.com", "longenough1", "Copy Cat");
  if (r.ok) throw new Error("duplicate email was accepted");
  return r.error;
});

check("sign-up creates a member with a name", () => {
  const r = Session.signUp("fresh@example.com", "longenough1", "Fresh User");
  if (!r.ok) throw new Error(r.error);
  if (r.user.name !== "Fresh User") throw new Error("name not stored");
  if (r.user.avatar !== "FR") throw new Error("avatar should derive from name, got " + r.user.avatar);
  return r.user.name + " / " + r.user.avatar;
});

check("session start + current round-trips", () => {
  const r = Session.signIn("admin@example.com", "admin123");
  const token = Session.start(r.user);
  const cur = Session.current();
  if (!cur) throw new Error("no session after start()");
  if (cur.email !== token.email) throw new Error("session email mismatch");
  if (!cur.at) throw new Error("session missing timestamp");
  return cur.email + " @ " + new Date(cur.at).toISOString().slice(0, 10);
});

check("isAdmin gates on role", () => {
  if (!Session.isAdmin()) throw new Error("admin session should be admin");
  Session.start(Session.findByEmail("demo@example.com"));
  if (Session.isAdmin()) throw new Error("member session must not be admin");
  Session.start(Session.findByEmail("admin@example.com"));
  return "role gate behaves for both roles";
});

check("sign-out clears the session", () => {
  Session.signOut();
  if (Session.current() !== null) throw new Error("session survived signOut()");
  return "session cleared";
});

check("role labels are human readable", () => {
  const a = Session.roleLabel("admin");
  const m = Session.roleLabel("member");
  if (a !== "Super admin") throw new Error("bad admin label: " + a);
  if (m !== "Member") throw new Error("bad member label: " + m);
  return a + " / " + m;
});

check("state persists to localStorage keys", () => {
  const dump = storage._dump();
  if (!dump["qra-users"]) throw new Error("users never written");
  if ("qra-session" in dump) throw new Error("session should be cleared");
  const users = JSON.parse(dump["qra-users"]);
  return users.length + " users stored under qra-users";
});

console.log(failures === 0 ? "\nSESSION PASS" : `\n${failures} SESSION FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);