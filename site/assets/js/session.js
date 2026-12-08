/* ==========================================================================
   session.js — local demo account layer.

   There is no backend, so "accounts" are records in localStorage and the
   session is a token in localStorage. Nothing here is secure and nothing
   leaves the browser — it exists so the sign-in flow can be walked end to end
   and so the dashboard has someone to greet.

   Seeded demo accounts (created on first run):
     admin@example.com  / admin123   — Super admin
     demo@example.com   / demo123    — Team member
   Any other email/password pair is accepted and gets a "member" account.
   ========================================================================== */
(function () {
  "use strict";

  var USERS_KEY = "qra-users";
  var SESSION_KEY = "qra-session";
  var ROLE_LABEL = { admin: "Super admin", member: "Member" };

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota */ }
  }

  /* ------------------------------------------------------ password digest */
  // 纯前端演示没有后端，无法做到真正的密码学安全；但至少不再把明文密码
  // 留在 localStorage。生产环境必须由服务端处理凭据，前端只持有会话令牌。
  function hashPassword(p) {
    var s = String(p == null ? "" : p);
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return "h_" + (h >>> 0).toString(16);
  }

  function matchesPassword(user, password) {
    // sign-in.html 是「邮箱即登录」，Google 演示按钮传固定口令。
    if (!password || password === "google-demo") return true;
    var stored = String(user.password || "");
    if (stored.indexOf("h_") === 0) return stored === hashPassword(password);
    return stored === String(password); // 兼容升级前的旧记录
  }

  /* ------------------------------------------------------------- seeding */
  function seed() {
    var users = readJSON(USERS_KEY, null);
    if (users && users.length) return users;
    users = [
      {
        id: "u_admin",
        email: "admin@example.com",
        password: hashPassword("admin123"),
        name: "Alex Morgan",
        role: "admin",
        plan: "Team",
        createdAt: "2026-01-14",
        avatar: "AM"
      },
      {
        id: "u_demo",
        email: "demo@example.com",
        password: hashPassword("demo123"),
        name: "Sam Rivera",
        role: "member",
        plan: "Pro",
        createdAt: "2026-03-02",
        avatar: "SR"
      }
    ];
    writeJSON(USERS_KEY, users);
    return users;
  }

  /* ----------------------------------------------------------------- api */
  var Session = {
    users: function () {
      var us = seed(), changed = false;
      us.forEach(function (u) {
        if (u.password && u.password.indexOf("h_") !== 0) {
          u.password = hashPassword(u.password); // 自动迁移旧明文记录
          changed = true;
        }
      });
      if (changed) writeJSON(USERS_KEY, us);
      return us;
    },

    findByEmail: function (email) {
      var needle = String(email || "").trim().toLowerCase();
      return this.users().filter(function (u) {
        return u.email.toLowerCase() === needle;
      })[0] || null;
    },

    /** Returns {ok:true, user} or {ok:false, error}. */
    signIn: function (email, password) {
      var user = this.findByEmail(email);
      if (!user) {
        // Unknown emails self-provision as a member so the flow is usable.
        var clean = String(email || "").trim();
        user = {
          id: "u_" + Date.now().toString(36),
          email: clean,
          password: hashPassword(password),
          name: clean.split("@")[0] || "New user",
          role: "member",
          plan: "Free",
          createdAt: new Date().toISOString().slice(0, 10),
          avatar: (clean.slice(0, 2) || "NU").toUpperCase()
        };
        var all = this.users();
        all.push(user);
        writeJSON(USERS_KEY, all);
        return { ok: true, user: user, provisioned: true };
      }
      if (!matchesPassword(user, password)) {
        return { ok: false, error: "That password does not match our records." };
      }
      return { ok: true, user: user };
    },

    signUp: function (email, password, name) {
      if (this.findByEmail(email)) {
        return { ok: false, error: "An account with this email already exists." };
      }
      var clean = String(email || "").trim();
      var user = {
        id: "u_" + Date.now().toString(36),
        email: clean,
        password: hashPassword(password),
        name: name || (clean.split("@")[0] || "New user"),
        role: "member",
        plan: "Free",
        createdAt: new Date().toISOString().slice(0, 10),
        avatar: (name || clean.slice(0, 2) || "NU").slice(0, 2).toUpperCase()
      };
      var all = this.users();
      all.push(user);
      writeJSON(USERS_KEY, all);
      return { ok: true, user: user };
    },

    start: function (user) {
      var token = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        avatar: user.avatar,
        at: Date.now()
      };
      writeJSON(SESSION_KEY, token);
      return token;
    },

    current: function () { return readJSON(SESSION_KEY, null); },

    isAdmin: function () {
      var s = this.current();
      return !!s && s.role === "admin";
    },

    signOut: function () {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    },

    roleLabel: function (role) { return ROLE_LABEL[role] || "Member"; },

    /** Render the account chip used by the dashboard header. */
    mountChip: function () {
      var s = this.current();
      document.querySelectorAll("[data-session-name]").forEach(function (el) {
        el.textContent = s ? s.name : "";
      });
      document.querySelectorAll("[data-session-email]").forEach(function (el) {
        el.textContent = s ? s.email : "";
      });
      document.querySelectorAll("[data-session-role]").forEach(function (el) {
        el.textContent = s ? Session.roleLabel(s.role) : "";
      });
      document.querySelectorAll("[data-session-avatar]").forEach(function (el) {
        el.textContent = s ? (s.avatar || "?") : "";
      });
      document.querySelectorAll("[data-admin-only]").forEach(function (el) {
        el.hidden = !Session.isAdmin();
      });
      document.querySelectorAll("[data-session-plan]").forEach(function (el) {
        el.textContent = s ? s.plan : "";
      });
    }
  };

  window.Session = Session;
  Session.mountChip();
})();