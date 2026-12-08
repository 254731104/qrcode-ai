/* ==========================================================================
   auth.js — sign-in / sign-up screen behaviour.

   Accounts live in localStorage (see session.js), so submitting here performs
   a real credential check against the stored records, starts a session and
   redirects into the dashboard. Nothing is sent to a server.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-auth]");
  if (!root || !window.Session) return;

  var form = root.querySelector("[data-auth-form]");
  // HTML 使用 id="authEmail"/"authName"/"authPassword"，并非 data-auth-* 属性。
  // 只按 data 属性查询会得到 null，validate() 读取 .value 时抛错，两个表单全废。
  var emailInput = root.querySelector("[data-auth-email]") || root.querySelector("#authEmail");
  var nameInput = root.querySelector("[data-auth-name]") || root.querySelector("#authName");
  var passInput = root.querySelector("[data-auth-pass]") || root.querySelector("#authPassword");
  var passWrap = root.querySelector("[data-auth-pass-wrap]");
  var submitBtn = root.querySelector("[data-auth-submit]");
  var googleBtn = root.querySelector("[data-auth-google]");
  var hintBox = root.querySelector("[data-auth-hints]");
  var mode = root.getAttribute("data-auth") || "signin";
  var strength = root.querySelector("[data-auth-strength]");
  var strengthFill = root.querySelector("[data-auth-strength-fill]");
  var strengthText = root.querySelector("[data-auth-strength-text]");

  /* ------------------------------------------------------------ validation */
  function setError(input, message) {
    if (!input) return;
    input.classList.add("is-error");
    var field = input.closest(".field");
    var err = field ? field.querySelector(".field-error") : null;
    if (err) {
      err.textContent = message;
      err.classList.add("is-visible");
    }
  }

  function clearError(input) {
    if (!input) return;
    input.classList.remove("is-error");
    var field = input.closest(".field");
    var err = field ? field.querySelector(".field-error") : null;
    if (err) err.classList.remove("is-visible");
  }

  function validate() {
    var ok = true;
    var email = emailInput.value.trim();
    var pass = passInput ? passInput.value : "";

    if (!email) {
      setError(emailInput, "Enter your email address.");
      ok = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(emailInput, "Enter a valid email address.");
      ok = false;
    } else {
      clearError(emailInput);
    }

    if (mode === "signup") {
      if (!pass) {
        setError(passInput, "Choose a password.");
        ok = false;
      } else if (pass.length < 8) {
        setError(passInput, "Use at least 8 characters.");
        ok = false;
      } else {
        clearError(passInput);
      }
    }

    if (!ok) {
      var firstBad = root.querySelector(".is-error");
      if (firstBad) firstBad.focus();
    }
    return ok;
  }

  /* ------------------------------------------------- password strength (H) */
  function scorePassword(v) {
    if (!v) return 0;
    var s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 12) s++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^\w\s]/.test(v)) s++;
    return Math.min(s, 4);
  }

  var LABELS = ["", "Weak — add length", "Fair — add a number", "Good", "Strong"];
  var COLORS = ["", "var(--red)", "var(--yellow)", "var(--primary)", "var(--green)"];

  function renderStrength() {
    if (!strength || !strengthFill) return;
    if (!passInput.value) {
      strength.style.display = "none";
      return;
    }
    strength.style.display = "block";
    var s = scorePassword(passInput.value);
    strengthFill.style.width = (s / 4) * 100 + "%";
    strengthFill.style.backgroundColor = COLORS[s] || "transparent";
    if (strengthText) strengthText.textContent = LABELS[s];
  }

  /* ------------------------------------------------------------- submission */
  function busy(on) {
    var label = submitBtn.getAttribute("data-label") || submitBtn.textContent;
    if (on) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner"></span>';
    } else {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) {
      window.toast("Please fix the highlighted fields", "error");
      return;
    }
    var email = emailInput.value.trim();
    var pass = passInput ? passInput.value : "";
    busy(true);

    var result = mode === "signup"
      ? window.Session.signUp(email, pass, nameInput ? nameInput.value.trim() : "")
      : window.Session.signIn(email, pass);

    setTimeout(function () {
      busy(false);
      if (!result.ok) {
        var input = mode === "signup" ? emailInput : (passInput || emailInput);
        setError(input, result.error);
        window.toast(result.error, "error");
        return;
      }
      window.Session.start(result.user);
      window.toast(
        result.user.role === "admin"
          ? "Signed in as " + result.user.name + " · Super admin"
          : "Signed in as " + result.user.name,
        "success"
      );
      setTimeout(function () { window.location.href = "/dashboard.html"; }, 480);
    }, 620);
  });

  if (googleBtn) {
    googleBtn.addEventListener("click", function () {
      if (!validate()) {
        window.toast("Enter your email address first", "error");
        return;
      }
      var email = emailInput.value.trim();
      busy(true);
      var result = window.Session.signIn(email, "google-demo");
      setTimeout(function () {
        busy(false);
        if (!result.ok) { window.toast(result.error, "error"); return; }
        window.Session.start(result.user);
        window.toast("Google sign-in · " + result.user.email, "success");
        setTimeout(function () { window.location.href = "/dashboard.html"; }, 480);
      }, 620);
    });
  }

  [emailInput, passInput, nameInput].forEach(function (input) {
    if (!input) return;
    input.addEventListener("input", function () { clearError(input); });
  });

  if (passInput) passInput.addEventListener("input", renderStrength);

  /* --------------------------------------------------------- demo accounts */
  if (hintBox) {
    hintBox.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-fill]");
      if (!btn) return;
      emailInput.value = btn.getAttribute("data-fill-email") || "";
      if (passInput) passInput.value = btn.getAttribute("data-fill-pass") || "";
      clearError(emailInput);
      if (passInput) clearError(passInput);
      emailInput.focus();
    });
  }

  /* --------------------------------------------------------- mode switching */
  var switchBtn = root.querySelector("[data-auth-switch]");
  if (switchBtn) {
    switchBtn.addEventListener("click", function () {
      window.location.href = mode === "signin" ? "/sign-up.html" : "/sign-in.html";
    });
  }

  if (mode === "signin" && passWrap) passWrap.style.display = "none";
})();