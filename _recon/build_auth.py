"""Builds sign-in.html and sign-up.html. Run: python build_auth.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE, esc
from brand import brandify, resolve_head

sys.stdout.reconfigure(encoding="utf-8")

CHECK = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" '
         'stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>')

BENEFITS = [
    "Save &amp; download",
    "Edit anytime",
    "Track scans live",
    "Customize with AI",
    "Manage in one dashboard",
    "Use anywhere",
    "Start free, no card needed",
]

PROOF_LOGOS = ["adobe-logo", "air-france-logo", "station-f-logo"]

GOOGLE_ICON = """<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>"""

LOGO_MARK = ('<span class="logo-mark"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'
             '<path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z"/>'
             '</svg></span>')

THEME_BOOT = """<script>(function(){var t=null;try{t=localStorage.getItem("qra-theme")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})();</script>"""


def auth_page(filename, mode, title, desc, path):
    is_signup = mode == "signup"
    submit_label = "Create account" if is_signup else "Log in"
    switch_lead = "Already have an account?" if is_signup else "New to QR Code AI?"
    switch_cta = "Log in" if is_signup else "Create an account"
    help_text = "Need help?" if is_signup else "Forgot your password?"
    help_href = "/contact.html"

    benefits = "".join(f"<li>{CHECK}<span>{b}</span></li>" for b in BENEFITS)
    logos = "".join(
        f'<img src="assets/img/brand-logos/{n}.webp" alt="{n.replace("-", " ").title()}" loading="lazy">'
        for n in PROOF_LOGOS
    )

    pass_field = f"""
        <div class="field" data-auth-pass-wrap>
          <label class="field-label" for="authPassword">Password</label>
          <input class="auth-input" id="authPassword" name="password" type="password"
                 placeholder="At least 8 characters" autocomplete="{'new-password' if is_signup else 'current-password'}">
          <p class="field-error">This field is required.</p>
        </div>
        <div class="auth-strength" data-auth-strength style="display:none">
          <div class="auth-strength-bar"><div class="auth-strength-fill" data-auth-strength-fill></div></div>
          <p class="auth-strength-text" data-auth-strength-text></p>
        </div>""" if is_signup else ""

    name_field = """
          <div class="field">
            <label class="field-label" for="authName">Full name</label>
            <input class="auth-input" id="authName" name="name" type="text"
                   placeholder="Jane Doe" autocomplete="name">
            <p class="field-error">This field is required.</p>
          </div>""" if is_signup else ""

    demo_box = """
        <div class="auth-demo" data-auth-hints>
          <p class="auth-demo-title">Demo accounts — click to fill</p>
          <button type="button" class="auth-demo-btn" data-fill
                  data-fill-email="admin@qra.com" data-fill-pass="admin123">
            <span class="auth-demo-role">Super admin</span>
            <span class="auth-demo-mail">admin@qra.com</span>
            <span class="auth-demo-pass">admin123</span>
          </button>
          <button type="button" class="auth-demo-btn" data-fill
                  data-fill-email="demo@qra.com" data-fill-pass="demo123">
            <span class="auth-demo-role">Member</span>
            <span class="auth-demo-mail">demo@qra.com</span>
            <span class="auth-demo-pass">demo123</span>
          </button>
          <p class="auth-demo-note">Any other email creates a new member account. Accounts live in this browser only.</p>
        </div>""" if not is_signup else ""

    body = f"""<!DOCTYPE html>
<html lang="en-US" dir="ltr" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="noindex, follow">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0b">
<meta property="og:type" content="website">
<meta property="og:site_name" content="QR Code AI">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<link rel="icon" type="image/png" href="assets/img/logo.svg">
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/site.css">
<link rel="stylesheet" href="assets/css/auth.css">
{THEME_BOOT}
</head>
<body>
<a href="#authMain" class="sr-only">Skip to sign in form</a>

<main class="auth-page" data-auth="{mode}">
  <div class="auth-shell">
    <div class="auth-topbar">
      <a class="auth-back" href="/index.html">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m0 0l7-7m-7 7l7 7"/></svg>
        Back to QR Code AI
      </a>
      <button type="button" class="icon-btn" data-theme-toggle aria-label="Light mode">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10l1.4 1.4M3 12h2m14 0h2M5.6 18.4l1.4-1.4m10-10l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg>
      </button>
    </div>

    <div class="auth-card">
      <section class="auth-main" id="authMain">
        <div class="auth-brand">
          {LOGO_MARK}
          <span>
            <span class="auth-brand-name">QR Code AI</span><br>
            <span class="auth-brand-tag">Powered by AI</span>
          </span>
        </div>

        <h1 class="sr-only">{esc(title)}</h1>

        <div class="auth-social">
          <button type="button" class="btn-google" data-auth-google>
            {GOOGLE_ICON}
            Continue with Google
          </button>
        </div>

        <div class="auth-divider">or</div>

        <form class="auth-form" data-auth-form novalidate>
          {name_field}
          <div class="field">
            <label class="field-label" for="authEmail">Email</label>
            <input class="auth-input" id="authEmail" name="email" type="email"
                   placeholder="name@example.com" autocomplete="email" required>
            <p class="field-error">This field is required.</p>
          </div>
          {pass_field}
          <button class="auth-submit" type="submit" data-auth-submit data-label="{submit_label}">
            {submit_label}
          </button>
        </form>

        <p class="auth-help">
          <a href="{help_href}">{help_text}</a>
        </p>

        {demo_box}

        <p class="auth-note">
          {switch_lead} <button type="button" data-auth-switch>{switch_cta}</button>
        </p>

        <p class="auth-note">
          By continuing you agree to our
          <a href="/legal/terms-of-service.html">Terms</a> and
          <a href="/legal/privacy-policy.html">Privacy Policy</a>.
        </p>
      </section>

      <aside class="auth-aside">
        <h2 class="sr-only">What you get</h2>
        <ul class="auth-benefits">{benefits}</ul>
        <div class="auth-proof">
          <p class="auth-proof-count">Trusted by <strong>+500K</strong> creators worldwide</p>
          <div class="auth-logos">{logos}</div>
        </div>
      </aside>
    </div>
  </div>
</main>

<div class="toast-host" role="status" aria-live="polite"></div>

<script src="assets/js/session.js"></script>
<script src="assets/js/site-config.js"></script>
<script src="assets/js/brand-fill.js"></script>
<script src="assets/js/app.js"></script>
<script src="assets/js/auth.js"></script>
</body>
</html>
"""
    out = os.path.join(SITE, filename)
    with open(out, "w", encoding="utf-8") as f:
        f.write(body := resolve_head(brandify(body)))
    print(f"  wrote {filename:24s} {len(body):>7,d} bytes")


auth_page(
    "sign-in.html", "signin",
    "Log in to QR Code AI · QR Code Generator Dashboard",
    "Log in to manage your QR codes, edit designs anytime and track scans live. Continue with Google or your email.",
    "/sign-in.html",
)

auth_page(
    "sign-up.html", "signup",
    "Create Your Free QR Code AI Account",
    "Create a free QR Code AI account to save designs, use AI customization and track every scan. No credit card required.",
    "/sign-up.html",
)

print("Auth pages done.")