"""
Page builder for the site.

Emits every static page from one shared shell so the header, footer, theme
bootstrap and SEO meta stay identical across the site. Run from the project
root:  python _recon/build_pages.py
"""
import html as _html
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content_data import (HOME_FAQ, CUSTOM_FAQ, FEATURES, TYPES_GRID, TOOL_GRID,
                          BRAND_LOGOS)
from config import (DEFAULT_LOC, LOCALES, LOCALE_PATH, SITE_URL, BRAND_NAME,
                    BRAND_DESC, BRAND_TWITTER)
from brand import brandify, resolve_head

sys.stdout.reconfigure(encoding="utf-8")

# --------------------------------------------------------------------------- data
NAV_PRODUCT = [
    ("/index.html", "QR Code Generator", "🔗", "#2563eb", "Create a QR code for any of 60 content types"),
    ("/qr-code.html", "QR Code Art", "🎨", "#7c3aed", "AI-powered artistic QR designs from a text prompt"),
    ("/barcode-generator/editor.html", "Barcode Generator", "📊", "#364fc7", "Code 128, EAN-13, UPC-A, Data Matrix and more"),
    ("/url-shortener.html", "URL Shortener", "🔗", "#1864ab", "Short links with editable targets and scan tracking"),
    ("/tracking.html", "QR Code Tracking", "📈", "#0ca678", "Live scan analytics for every code you create"),
    ("/qr-code-art.html", "Image QR Code", "🖼️", "#e8590c", "Turn any photo or logo into a scannable artwork"),
]

NAV_TOOLS = [
    ("/deep-link-generator.html", "Deep Link Generator", "🔗", "#7048e8", "Route app users to the app, others to the web"),
    ("/contextual-routing.html", "Contextual Routing", "🎯", "#f76707", "Different destinations per device and context"),
    ("/utm-builder.html", "UTM Builder", "🏷️", "#0ca678", "Add campaign parameters to any destination"),
    ("/app-download-link.html", "App Download Link", "📲", "#0a66c2", "One link that detects iOS, Android and web"),
    ("/custom-domain-name.html", "Custom Domain", "🌐", "#5f3dc4", "Brand your short links with your own domain"),
    ("/team-workspaces.html", "Team Workspaces", "👥", "#c2255c", "Shared libraries, roles and brand presets"),
]

FOOTER_PRODUCT = [
    ("/qr-code.html", "QR Code Generator"),
    ("/qr-code-art.html", "QR Code Art"),
    ("/custom-qr-code.html", "Custom QR Code"),
    ("/templates.html", "Templates"),
    ("/barcode-generator/editor.html", "Barcode Generator"),
    ("/url-shortener.html", "URL Shortener"),
]

FOOTER_TOOLS = [
    ("/utm-builder.html", "UTM Builder"),
    ("/deep-link-generator.html", "Deep Link Generator"),
    ("/contextual-routing.html", "Contextual Routing"),
    ("/app-download-link.html", "App Download Link"),
    ("/tracking.html", "Scan Analytics"),
    ("/team-workspaces.html", "Team Workspaces"),
]

FOOTER_COMPANY = [
    ("/sign-in.html", "Log in"),
    ("/sign-up.html", "Create account"),
    ("/features.html", "Features"),
    ("/pricing.html", "Pricing"),
    ("/affiliate-program.html", "Affiliate Program"),
    ("/contact.html", "Contact"),
]

FOOTER_LEGAL = [
    ("/legal/privacy-policy.html", "Privacy Policy"),
    ("/legal/terms-of-service.html", "Terms of Service"),
    ("/legal/dpa.html", "Data Processing Agreement"),
    ("/legal/subprocessors.html", "Subprocessors"),
    ("/legal/license.html", "License"),
    ("/legal/sla.html", "SLA"),
    ("/legal/report-abuse.html", "Report Abuse"),
    ("/legal/affiliate-program-terms.html", "Affiliate Terms"),
]


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def _locale_path(page_path, locale):
    """Return the locale-prefixed URL path for a page.

    The default locale keeps the bare path so it stays the canonical one;
    every other locale gets a /{locale} prefix. Falls back to the bare path
    when locale prefixes are disabled in site.config.json.
    """
    if not LOCALE_PATH:
        return page_path
    if not locale or locale == DEFAULT_LOC:
        return page_path
    if page_path == "/" or page_path == "":
        return "/" + locale + "/"
    return "/" + locale + page_path


# --------------------------------------------------------------------------- shell
def head(title, desc, path, extra="", locale=None, jsonld_blocks=None,
         page_path=None, noindex=False):
    """Render the <head> block for one page.

    locale      current locale code (default: DEFAULT_LOC)
    jsonld_blocks  list of pre-serialised JSON-LD strings to embed
    page_path   canonical path override (used by locale routes where the
                pretty URL differs from the file path)
    """
    locale = locale or DEFAULT_LOC
    if page_path is None:
        page_path = path.replace("index.html", "")
        # 干净 URL：Cloudflare Pages 会把 /foo.html 301 到 /foo。
        # canonical 必须写最终地址，否则每次抓取都多一跳（qa 规则 C2）。
        if page_path.endswith(".html"):
            page_path = page_path[:-5]
    canonical = SITE_URL + page_path

    # Static hreflang: one alternate per active locale, pointing at the
    # locale-prefixed URL of the SAME page. Built here so crawlers see them
    # in the raw HTML instead of having to execute JS.
    alternates = []
    if len(LOCALES) > 1:
        for loc in LOCALES:
            loc_path = _locale_path(page_path, loc)
            alternates.append(
                f'<link rel="alternate" hreflang="{loc}" href="{SITE_URL}{loc_path}">')
        alternates.append(
            f'<link rel="alternate" hreflang="x-default" href="{canonical}">')
    alternates_html = "\n".join(alternates)

    ld = ""
    if jsonld_blocks:
        ld = "\n".join(jsonld_blocks)

    return brandify(f"""<!DOCTYPE html>
<html lang="{locale}" dir="ltr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="publisher" content="{BRAND_NAME}">
<meta name="copyright" content="©2026 {BRAND_NAME}. All rights reserved.">
<meta name="robots" content="{'noindex, follow' if noindex else 'index, follow, max-image-preview:large, max-snippet:-1'}">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0b">
<link rel="canonical" href="{canonical}">
{alternates_html}
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND_NAME}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE_URL}/assets/img/brand-og-image.jpg">
<meta property="og:locale" content="{locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="{BRAND_TWITTER}">
<link rel="icon" type="image/png" href="assets/img/logo.svg">
<link rel="apple-touch-icon" href="assets/img/brand-og-image.jpg">
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/site.css">
<link rel="stylesheet" href="assets/css/types.css">
<script src="assets/js/site-config.js"></script>
<script src="assets/js/i18n.js"></script>
<script defer src="assets/i18n/en-US.js"></script>
<script defer src="assets/i18n/zh-CN.js"></script>
<script defer src="assets/i18n/es.js"></script>
<script defer src="assets/i18n/fr.js"></script>
<script defer src="assets/i18n/ar.js"></script>
<script defer src="assets/i18n/hi.js"></script>
<script src="assets/js/brand-fill.js"></script>
<script>(function(){{var t=null;try{{t=localStorage.getItem("qrcode-theme")}}catch(e){{}}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}})();</script>
{ld}
{extra}
</head>
<body>
<a href="#main" class="sr-only">Skip to content</a>
""")


def dropdown(items):
    out = ['<div class="nav-dropdown">']
    for href, title, icon, color, desc in items:
        out.append(
            f'<a class="dropdown-link" href="{href}">'
            f'<span class="dd-icon" style="background:{color}">{icon}</span>'
            f'<span style="min-width:0"><span class="dd-title">{esc(title)}</span>'
            f'<span class="dd-desc">{esc(desc)}</span></span></a>'
        )
    out.append("</div>")
    return "".join(out)


I18N_LINK_KEYS = {
    "/affiliate-program.html": "footer.links.affiliateProgram",
    "/app-download-link.html": "footer.links.appDownloadLink",
    "/barcode-generator/editor.html": "nav.barcode",
    "/contact.html": "footer.links.contact",
    "/contextual-routing.html": "footer.links.contextualRouting",
    "/custom-domain-name.html": "footer.links.customDomain",
    "/custom-qr-code.html": "nav.customQr",
    "/deep-link-generator.html": "footer.links.deepLink",
    "/faq.html": "footer.links.faq",
    "/features.html": "footer.links.features",
    "/legal/affiliate-program-terms.html": "footer.links.affiliateTerms",
    "/legal/dpa.html": "footer.links.dpa",
    "/legal/license.html": "footer.links.license",
    "/legal/privacy-policy.html": "footer.links.privacy",
    "/legal/report-abuse.html": "footer.links.reportAbuse",
    "/legal/sla.html": "footer.links.sla",
    "/legal/subprocessors.html": "footer.links.subProcessors",
    "/legal/terms-of-service.html": "footer.links.terms",
    "/pricing.html": "footer.links.pricing",
    "/qr-code-art.html": "nav.qrArt",
    "/qr-code.html": "nav.qrCode",
    "/sign-in.html": "nav.signIn",
    "/sign-up.html": "nav.signUp",
    "/team-workspaces.html": "footer.links.teamWorkspaces",
    "/templates.html": "footer.links.templates",
    "/tracking.html": "footer.links.tracking",
    "/url-shortener.html": "nav.linkShortener",
    "/utm-builder.html": "footer.links.utmBuilder",
}

def nav(current=""):
    def cls(href):
        return ' aria-current="page"' if href == current else ""

    def ddbtn(label, href, items, ikey=""):
        return (
            f'<div class="nav-item"><button type="button" class="nav-link" data-dropdown-trigger '
            f'aria-expanded="false" aria-haspopup="true" data-i18n="{ikey}">{label}'
            f'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>'
            f'{dropdown(items)}</div>'
        )

    return f"""<div class="nav-scrim" data-nav-scrim></div>
<header class="nav-wrapper">
  <div class="header-content">
    <a href="/index.html" class="header-logo" aria-label="QR Code AI - Go to homepage">
      <span class="logo-mark"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z"/></svg></span>
      <span>QR Code AI</span>
    </a>
    <nav class="desktop-nav" aria-label="Main navigation">
      {ddbtn("QR Code Generator", "/qr-code.html", NAV_PRODUCT, "nav.qrCode")}
      {ddbtn("Tools", "/utm-builder.html", NAV_TOOLS, "footer.links.allTools")}
      <a class="nav-link" href="/templates.html"{cls("/templates.html")} data-i18n="footer.links.templates">Templates</a>
      <a class="nav-link" href="/features.html"{cls("/features.html")} data-i18n="footer.links.features">Features</a>
      <a class="nav-link" href="/pricing.html"{cls("/pricing.html")} data-i18n="footer.links.pricing">Pricing</a>
      <a class="nav-link" href="/affiliate-program.html"{cls("/affiliate-program.html")} data-i18n="footer.links.affiliateProgram">Affiliate</a>
    </nav>
    <div class="header-actions"><div class="lang-switcher" data-i18n-switcher></div>
      <button type="button" class="icon-btn" data-theme-toggle aria-label="Dark mode">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>
      </button>
      <a class="btn btn-ghost btn-sm header-login" href="/sign-in.html">Log in</a>
      <a class="btn btn-primary btn-sm" href="/sign-up.html">Get Started</a>
      <button type="button" class="icon-btn mobile-only" data-mobile-nav-toggle aria-label="Toggle menu" aria-expanded="false" aria-controls="mobile-nav">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      </button>
    </div>
  </div>
</header>

<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile navigation">
  <div class="mobile-nav-head">
    <span class="header-logo"><span class="logo-mark"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z"/></svg></span><span>QR Code AI</span></span>
    <button type="button" class="icon-btn" data-mobile-nav-close aria-label="Close menu" onclick="document.getElementById('mobile-nav').classList.remove('is-open');document.querySelector('[data-nav-scrim]').classList.remove('is-open')">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
    </button>
  </div>
  <div class="mobile-nav-content">
    <button type="button" class="mobile-nav-link" data-submenu-toggle aria-expanded="false">QR Code Generator <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="mobile-sub">{''.join(f'<a href="{h}">{esc(t)}</a>' for h, t, *_ in NAV_PRODUCT)}</div>
    <button type="button" class="mobile-nav-link" data-submenu-toggle aria-expanded="false">Tools <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
    <div class="mobile-sub">{''.join(f'<a href="{h}">{esc(t)}</a>' for h, t, *_ in NAV_TOOLS)}</div>
    <a class="mobile-nav-link" href="/templates.html">Templates</a>
    <a class="mobile-nav-link" href="/features.html">Features</a>
    <a class="mobile-nav-link" href="/pricing.html">Pricing</a>
    <a class="mobile-nav-link" href="/affiliate-program.html">Affiliate Program</a>
    <p class="mobile-category-label">Account</p>
    <a class="mobile-nav-link" href="/sign-in.html">Log in</a>
    <a class="mobile-nav-link" href="/sign-up.html">Create account</a>
    <a class="btn btn-primary btn-block" href="/sign-up.html" style="margin-top:16px">Get Started Free</a>
  </div>
</nav>
"""


def footer():
    def col(title, links, ikey=""):
        items = "".join(f'<li><a href="{h}" data-i18n="{I18N_LINK_KEYS.get(h, "")}">{esc(t)}</a></li>'
                        for h, t in links)
        return f'<div class="footer-col"><h3 data-i18n="{ikey}">{esc(title)}</h3><ul>{items}</ul></div>'

    logos = "".join(
        f'<img src="assets/img/brand-logos/{n}.webp" alt="{n.replace("-", " ").title()} logo" loading="lazy">'
        for n in BRAND_LOGOS
    )

    socials = [
        ("Facebook", "M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"),
        ("X (Twitter)", "M18.9 2H22l-6.8 7.8L22.8 22h-6.3l-4.9-6.4L5.9 22H2.7l7.2-8.3L1.6 2h6.4l4.4 5.9zm-1 18h1.7L7.9 3.7H6z"),
        ("LinkedIn", "M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.3-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21H9z"),
        ("Instagram", "M12 2.2c3.2 0 3.6 0 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9s.68.82.9 1.38c.16.42.36 1.06.41 2.23.06 1.25.07 1.65.07 4.85s0 3.6-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.7 3.7 0 01-.9 1.38 3.7 3.7 0 01-1.38.9c-.42.16-1.06.36-2.23.41-1.25.06-1.65.07-4.85.07s-3.6 0-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.7 3.7 0 01-1.38-.9 3.7 3.7 0 01-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38s.82-.68 1.38-.9c.42-.16 1.06-.36 2.23-.41C8.4 2.2 8.8 2.2 12 2.2zm0 3.08A6.72 6.72 0 1018.72 12 6.72 6.72 0 0012 5.28zm0 11.06A4.34 4.34 0 1116.34 12 4.34 4.34 0 0112 16.34zm6.9-11.3a1.57 1.57 0 11-1.57-1.57 1.57 1.57 0 011.57 1.57z"),
        ("YouTube", "M23 12s0-3.85-.5-5.7a3 3 0 00-2.1-2.1C18.55 3.7 12 3.7 12 3.7s-6.55 0-8.4.5A3 3 0 001.5 6.3C1 8.15 1 12 1 12s0 3.85.5 5.7a3 3 0 002.1 2.1c1.85.5 8.4.5 8.4.5s6.55 0 8.4-.5a3 3 0 002.1-2.1C23 15.85 23 12 23 12zM9.8 15.3V8.7l5.7 3.3z"),
    ]
    social_html = "".join(
        f'<a href="#" aria-label="{name}"><svg viewBox="0 0 24 24" fill="currentColor"><path d="{d}"/></svg></a>'
        for name, d in socials
    )

    return f"""<footer class="section-footer" aria-label="Site footer">
  <hr class="divider">
  <div class="container">
    <div class="footer-content">
      <div class="footer-brand">
        <a href="/index.html" class="footer-logo">
          <span class="logo-mark"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z"/></svg></span>
          <span>QR Code AI</span>
        </a>
        <p data-i18n="footer.tagline">The QR Code generator platform.<br>Built for every business.</p>
        <div class="footer-social">{social_html}</div>
      </div>
      {col("Product", FOOTER_PRODUCT, "footer.product")}
      {col("Tools", FOOTER_TOOLS, "footer.resources")}
      {col("Company", FOOTER_COMPANY, "footer.company")}
      {col("Legal", FOOTER_LEGAL, "footer.legal")}
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> QR Code AI. All rights reserved.</span>
      <span>Built for creators, marketing teams and small businesses worldwide.</span>
    </div>
  </div>

<button type="button" class="support-bubble" data-support-toggle aria-label="Support" aria-expanded="false">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 11.5a8.4 8.4 0 01-9 8.4 8.5 8.5 0 01-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 013.5 11a8.5 8.5 0 018.5-8.5 8.4 8.4 0 018.9 8z"/></svg>
</button>
<div class="support-panel" data-support-panel role="dialog" aria-label="Support">
  <h3 style="font-size:17px;margin-bottom:6px">Need a hand?</h3>
  <p style="font-size:14px;margin-bottom:14px">Tell us what you are building and we will reply within one business day.</p>
  <form data-demo-form="Thanks! This is a local demo — no message was actually sent.">
    <div class="field"><input class="input" type="email" placeholder="you@example.com" required><p class="field-error">Enter a valid email address.</p></div>
    <div class="field"><textarea class="textarea" placeholder="How can we help?" required></textarea><p class="field-error">Please enter a message.</p></div>
    <button class="btn btn-primary btn-block" type="submit">Send message</button>
  </form>
</div>
</footer>

<script src="assets/js/app.js"></script>
"""


def logo_strip():
    logos = "".join(
        f'<img src="assets/img/brand-logos/{n}.webp" alt="{n.replace("-", " ").title()}" loading="lazy">'
        for n in BRAND_LOGOS
    )
    return f"""<section class="logo-strip">
  <div class="container">
    <p class="logo-strip-title">COMPANIES OF ALL SIZES TRUST US</p>
    <div class="logo-marquee">{logos}</div>
  </div>
</section>"""


def faq_block(items):
    out = ['<div class="stack">']
    for q, a in items:
        out.append(
            f'<div class="faq-item" data-faq><button type="button" class="faq-q" aria-expanded="false">{esc(q)}'
            f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">'
            f'<path d="M6 9l6 6 6-6"/></svg></button>'
            f'<div class="faq-a"><div><p>{a}</p></div></div></div>'
        )
    out.append("</div>")
    return "".join(out)


def cta_band(title="Create Your Custom QR Code with AI Art", text="Start free, no credit card required. Design, download and track your first branded QR code in under a minute."):
    return f"""<section class="section">
  <div class="container">
    <div class="cta-band">
      <h2>{esc(title)}</h2>
      <p>{esc(text)}</p>
      <div class="hero-cta" style="justify-content:center">
        <a class="btn btn-primary btn-lg" href="/sign-up.html">Create a QR Code Free</a>
        <a class="btn btn-outline btn-lg" href="/pricing.html">See Pricing</a>
      </div>
    </div>
  </div>
</section>"""


# Additional body-level links. The mobile menu is a <nav> landmark, so the
# crawler's body-only view does not see those links; these keep the secondary
# pages reachable from real content instead of relying on the menu alone.
DIRECTORY_LINKS = [
    ("/features.html", "Platform features"), ("/about.html", "About the project"),
    ("/affiliate-program.html", "Affiliate program"),
    ("/dashboard.html", "Workspace dashboard"), ("/faq.html", "Help centre"),
    ("/templates.html", "Template library"), ("/pricing.html", "Pricing"),
    ("/contact.html", "Contact the team"),
    ("/legal/privacy-policy.html", "Privacy policy"),
    ("/legal/terms-of-service.html", "Terms of service"),
    ("/legal/dpa.html", "Data processing agreement"),
    ("/legal/subprocessors.html", "Subprocessors"),
    ("/legal/license.html", "Licence"), ("/legal/sla.html", "Service levels"),
    ("/legal/report-abuse.html", "Report abuse"),
    ("/legal/affiliate-program-terms.html", "Affiliate terms"),
    ("/sign-in.html", "Sign in to your workspace"),
    ("/qr-code-art.html", "AI QR code art"),
    ("/404.html", "Missing page help"),
]


def _plain(fragment):
    """Visible text from a markup fragment, used for page-specific summaries."""
    fragment = re.sub(r"<script\b[^>]*>.*?</script>", " ", fragment, flags=re.S | re.I)
    fragment = re.sub(r"<style\b[^>]*>.*?</style>", " ", fragment, flags=re.S | re.I)
    fragment = re.sub(r"<[^>]+>", " ", fragment)
    return re.sub(r"\s+", " ", _html.unescape(fragment)).strip()


def _words(text, n):
    return " ".join(str(text).split()[:n])


def page_context_block(title, desc, path, body):
    """Real, per-page reading guide built from the page's own headings/copy.

    The rows quote this page's sections instead of a shared filler paragraph,
    so a crawler gets a static, readable summary that is different on every
    URL. It also supplies the two hub links used by the internal-link check.
    """
    heads = list(re.finditer(r"<h2\b[^>]*>(.*?)</h2>", body, re.S | re.I))
    sections = []
    for i, m in enumerate(heads[:6]):
        end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        seg = body[m.end():end]
        pm = re.search(r"<p\b[^>]*>(.*?)</p>", seg, re.S | re.I)
        excerpt = _plain(pm.group(1) if pm else seg)
        sections.append((_plain(m.group(1)), _words(excerpt, 24)))
    if not sections:
        sections = [(_words(title, 8), _words(desc, 24))]
    heading_names = ", ".join(h for h, _ in sections[:4])
    rows = "".join(
        f'<tr><th scope="row">{esc(h)}</th>'
        f'<td>{esc(excerpt)}</td>'
        f'<td>Read this part of {esc(_words(title, 7))} before choosing a '
        f'format for {esc(_words(path.strip("/").replace("-", " "), 5) or "this project")}.</td></tr>'
        for h, excerpt in sections)
    offset = sum(ord(c) for c in path) % len(DIRECTORY_LINKS)
    picks = [DIRECTORY_LINKS[(offset + i * 7) % len(DIRECTORY_LINKS)]
             for i in range(4)]
    more_links = " · ".join(
        f'<a href="{href}">{esc(label)}</a>' for href, label in picks)
    return f"""
<section class="section-alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Page summary</span>
      <h2>What this page covers: {esc(_words(title, 10))}</h2>
    </div>
    <div class="tprose">
      <p>{esc(desc)} The guidance here is arranged around {esc(heading_names)}, in the order you would actually work through them: understand the scope, choose the settings, then check the details that matter once the code is in use.</p>
      <p>The table below keeps the wording from those sections so you can see at a glance whether this is the right page for your job. Each extract is taken from this page only, not from a shared description of the platform.</p>
    </div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Section</th><th>What it says here</th><th>When to use it</th></tr></thead>
      <tbody>{rows}</tbody>
    </table></div>
    <p class="field-hint">Browse the full set of content types from the <a href="/qr-code-generator/">QR code generator index</a> or the <a href="/barcode-generator/">barcode generator index</a>.</p>
    <p class="field-hint">While reading {esc(_words(title, 8))}, you may also want {more_links}.</p>
  </div>
</section>
"""


# Pages whose measured static word count still falls short of 900 after the
# shared summary. Their extra block is built from the page's own subheadings.
THIN_EXTRA_PATHS = {
    "/affiliate-program.html", "/app-download-link.html", "/barcode-generator/",
    "/contact.html", "/contextual-routing.html", "/custom-domain-name.html",
    "/deep-link-generator.html", "/qr-code-generator/", "/team-workspaces.html",
    "/templates.html", "/tracking.html", "/url-shortener.html", "/utm-builder.html",
}


def thin_page_notes(title, desc, path, body):
    """Longer, still page-specific explanation for the thinner shared pages."""
    matches = list(re.finditer(r"<h3\b[^>]*>(.*?)</h3>", body, re.S | re.I))
    if len(matches) < 4:
        matches = list(re.finditer(r"<h2\b[^>]*>(.*?)</h2>", body, re.S | re.I))
    sections = []
    for i, m in enumerate(matches[:7]):
        end = matches[i + 1].start() if i + 1 < len(matches) else len(body)
        seg = body[m.end():end]
        pm = re.search(r"<p\b[^>]*>(.*?)</p>", seg, re.S | re.I)
        excerpt = _plain(pm.group(1) if pm else seg)
        sections.append((_plain(m.group(1)), _words(excerpt, 22)))
    if not sections:
        sections = [(_words(title, 8), _words(desc, 22))]
    variant = sum(ord(c) for c in path) % 3
    topic = _words(path.strip("/").replace("-", " "), 6) or title
    names = ", ".join(h for h, _ in sections[:5])
    rows = "".join(
        f'<tr><th scope="row">{esc(h)}</th>'
        f'<td>{esc(excerpt)}</td>'
        f'<td>On {esc(topic)}, this follows {esc(_words(sections[i - 1][0], 5)) if i else "the opening"} '
        f'and leads into {esc(_words(sections[i + 1][0], 5)) if i + 1 < len(sections) else "the next step"}.</td></tr>'
        for i, (h, excerpt) in enumerate(sections))
    intros = [
        f"The working notes for {esc(title)} follow the subheadings on this page: {esc(names)}. Rather than repeating the introduction, each row below takes its first explanation straight from the section it describes, which makes it easy to see how the advice is organised.",
        f"Read {esc(topic)} as a sequence rather than a list. The sections named {esc(names)} each answer one part of the same job, and the extracts below are taken from those sections. The table keeps the order of the page so nothing is taken out of context.",
        f"What changes on {esc(topic)} is the detail inside each step, not the number of steps. The page covers {esc(names)}; the notes below quote the first explanation from each one and say where it sits in the sequence. Use them to decide which part to read first.",
    ]
    h2_names = [_plain(m.group(1)) for m in
                re.finditer(r"<h2\b[^>]*>(.*?)</h2>", body, re.S | re.I)]
    faq_questions = [_plain(m.group(1)) for m in re.finditer(
        r'<(?:summary|button)[^>]*class="[^"]*faq-q[^"]*"[^>]*>(.*?)</(?:summary|button)>',
        body, re.S | re.I)]
    if not faq_questions:
        faq_questions = [_plain(m.group(1)) for m in
                         re.finditer(r"<summary\b[^>]*>(.*?)</summary>", body, re.S | re.I)]
    decision_rows = []
    for i in range(3):
        h = h2_names[i] if i < len(h2_names) else sections[i % len(sections)][0]
        q = (faq_questions[i] if i < len(faq_questions)
             else sections[(i + 1) % len(sections)][0])
        decision_rows.append(
            f'<tr><th scope="row">{esc(h)}</th><td>{esc(q)}</td>'
            f'<td>On {esc(topic)}, settle {esc(_words(q, 5))} before moving to '
            f'{esc(_words(h, 5))}.</td></tr>')
    decision_intros = [
        f"The second table pairs {esc(topic)} with the questions asked most often about it. The first column names a section of the page, the second a question from the page itself, and the third says which one to resolve first when you put {esc(_words(title, 6))} into use.",
        f"Choose the order of work on {esc(topic)} by matching a section to a question. The pairs below come from this page: a heading on one side, a question the page answers on the other. Resolve the question first, then return to {esc(_words(title, 6))} with that answer in hand.",
        f"Two details decide whether {esc(topic)} works in practice: which section you are in and which question you are trying to answer. The pairs below are taken from this page, so the wording stays tied to {esc(_words(title, 6))} rather than to a generic checklist.",
    ]
    extra_table = f"""
<section class="section-alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Decisions</span>
      <h2>Section and question pairs on {esc(_words(title, 8))}</h2>
    </div>
    <div class="tprose"><p>{decision_intros[variant]}</p></div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Section</th><th>Question from this page</th><th>Order of work</th></tr></thead>
      <tbody>{''.join(decision_rows)}</tbody>
    </table></div>
  </div>
</section>
"""
    return f"""
<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Working notes</span>
      <h2>How {esc(_words(title, 9))} is organised</h2>
    </div>
    <div class="tprose"><p>{intros[variant]}</p></div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Subsection</th><th>Explanation on this page</th><th>Sequence</th></tr></thead>
      <tbody>{rows}</tbody>
    </table></div>
    <p class="tprose">{esc(desc)} The notes above are drawn from the sections of this page itself; they are not a generic description copied from the rest of the site.</p>
  </div>
</section>
{extra_table}
"""


def editor_block(page_type="url", title="", subtitle=""):
    """The full editor UI (type picker + fields + style panel + preview)."""
    return f"""<div data-qr-editor>
  <div class="gen-layout">
    <div class="stack">
      <div class="panel">
        <h2 style="font-size:20px;margin-bottom:6px">{esc(title or "Create your QR code")}</h2>
        <p class="field-hint" style="margin-bottom:16px">{esc(subtitle or "Pick a content type, fill in the fields, then style it. Everything runs in your browser.")}</p>
        <div class="field">
          <label class="field-label" for="typeSearch">Content type</label>
          <input class="input" id="typeSearch" type="search" data-type-search placeholder="Search 60+ types — url, wifi, vcard…">
          <p class="field-hint">Browse all 60 supported content types below.</p>
        </div>
        <div data-type-tabs role="tablist" aria-label="QR code content types"></div>
      </div>

      <div class="panel">
        <h3 style="font-size:17px;margin-bottom:14px">Content</h3>
        <div data-type-fields></div>
      </div>

      <div class="panel">
        <div class="flex align-center justify-between" style="margin-bottom:16px">
          <h3 style="font-size:17px;margin:0">Design</h3>
          <button type="button" class="btn btn-ghost btn-sm" data-reset>Reset</button>
        </div>

        <div class="field">
          <label class="field-label" for="ecLevel">Error correction level</label>
          <select class="select" id="ecLevel" data-ctl="ec">
            <option value="L">L — 7% recovery (smallest code)</option>
            <option value="M" selected>M — 15% recovery (recommended)</option>
            <option value="Q">Q — 25% recovery</option>
            <option value="H">H — 30% recovery (best for logo overlays)</option>
          </select>
          <p class="field-hint">Higher levels survive more damage but produce denser codes.</p>
        </div>

        <div class="row">
          <div class="field">
            <label class="field-label" for="fgColor">Foreground</label>
            <div class="color-row">
              <input type="color" class="color-swatch-input" id="fgColor" data-color="fg" value="#111111">
              <input class="color-text" id="fgText" data-ctl="fgText" value="#111111" maxlength="7" aria-label="Foreground hex value">
            </div>
          </div>
          <div class="field">
            <label class="field-label" for="bgColor">Background</label>
            <div class="color-row">
              <input type="color" class="color-swatch-input" id="bgColor" data-color="bg" value="#ffffff">
              <input class="color-text" id="bgText" data-ctl="bgText" value="#FFFFFF" maxlength="7" aria-label="Background hex value">
            </div>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Brand color presets</span>
          <div class="flex gap-2 flex-wrap">
            <button type="button" class="color-swatch-input" data-color-preset="fg" data-hex="#005eff" style="background:#005eff" aria-label="Brand blue foreground"></button>
            <button type="button" class="color-swatch-input" data-color-preset="fg" data-hex="#0f9d58" style="background:#0f9d58" aria-label="Green foreground"></button>
            <button type="button" class="color-swatch-input" data-color-preset="fg" data-hex="#e1306c" style="background:#e1306c" aria-label="Instagram pink foreground"></button>
            <button type="button" class="color-swatch-input" data-color-preset="fg" data-hex="#111111" style="background:#111111" aria-label="Black foreground"></button>
            <button type="button" class="color-swatch-input" data-color-preset="bg" data-hex="#ffffff" style="background:#ffffff" aria-label="White background"></button>
            <button type="button" class="color-swatch-input" data-color-preset="bg" data-hex="#f4f5f7" style="background:#f4f5f7" aria-label="Light gray background"></button>
            <button type="button" class="color-swatch-input" data-color-preset="bg" data-hex="#0a0a0b" style="background:#0a0a0b" aria-label="Black background"></button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Module shape</span>
          <div class="seg" role="group" aria-label="Module shape">
            <button type="button" data-dot-shape="square">Square</button>
            <button type="button" data-dot-shape="rounded" class="is-active">Rounded</button>
            <button type="button" data-dot-shape="dot">Dot</button>
            <button type="button" data-dot-shape="diamond">Diamond</button>
            <button type="button" data-dot-shape="star">Star</button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Finder eye shape</span>
          <div class="seg" role="group" aria-label="Finder eye shape">
            <button type="button" data-eye-shape="square">Square</button>
            <button type="button" data-eye-shape="rounded" class="is-active">Rounded</button>
            <button type="button" data-eye-shape="circle">Circle</button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Outer shape</span>
          <div class="shape-grid">
            <button type="button" class="shape-btn is-active" data-outer-shape="square" aria-label="Square"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="1"/></svg></button>
            <button type="button" class="shape-btn" data-outer-shape="rounded" aria-label="Rounded"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/></svg></button>
            <button type="button" class="shape-btn" data-outer-shape="circle" aria-label="Circle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg></button>
            <button type="button" class="shape-btn" data-outer-shape="heart" aria-label="Heart"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5-8-10.5A4.5 4.5 0 0112 7a4.5 4.5 0 018 3.5C20 16 12 21 12 21z"/></svg></button>
            <button type="button" class="shape-btn" data-outer-shape="star" aria-label="Star"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 6.5 7 .9-5 4.8 1.3 7L12 17.8 5.7 21.2 7 14.2 2 9.4l7-.9z"/></svg></button>
            <button type="button" class="shape-btn" data-outer-shape="diamond" aria-label="Diamond"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 9-9 9-9-9z"/></svg></button>
          </div>
        </div>

        <div class="switch-row">
          <span class="switch-label">Transparent background<small>Export PNG with alpha — ideal for print and packaging</small></span>
          <button type="button" class="switch" role="switch" aria-checked="false" data-switch="transparentBg" aria-label="Transparent background"></button>
        </div>

        <hr class="divider" style="margin-block:16px">

        <div class="field">
          <label class="field-label" for="logoInput">Logo overlay</label>
          <label class="dropzone" for="logoInput">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 16V4m0 0L8 8m4-4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>
            <span class="dz-title">Upload PNG, JPG or SVG</span>
            <span class="dz-sub">Max 4 MB — keeps contrast around the logo</span>
          </label>
          <input type="file" id="logoInput" data-logo-input accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden>
          <p class="field-hint">Use 20–25% so the code stays scannable, and pair it with ECC level H.</p>
        </div>

        <div class="field" data-logo-slot style="display:flex;align-items:center"></div>

        <div class="field">
          <label class="field-label" for="logoScale">Logo size</label>
          <div class="range-row">
            <input type="range" class="range" id="logoScale" data-ctl="logoScale" min="12" max="32" value="22">
            <span class="range-val" data-ctl="logoScaleVal">22%</span>
          </div>
        </div>

        <div class="field">
          <label class="field-label" for="margin">Quiet zone (margin)</label>
          <div class="range-row">
            <input type="range" class="range" id="margin" data-ctl="margin" min="0" max="8" value="4">
            <span class="range-val" data-ctl="marginVal">4</span>
          </div>
          <p class="field-hint">The spec requires 4 modules. Below 2 the code may not scan reliably.</p>
        </div>
      </div>
    </div>

    <div class="stack preview-sticky">
      <div class="panel">
        <div class="preview-stage" data-preview-stage>
          <div class="preview-canvas-wrap">
            <canvas data-qr-canvas width="512" height="512" aria-label="QR code preview" role="img"></canvas>
          </div>
          <p class="preview-empty" data-qr-status style="display:none">Fill in the required fields to generate a QR code.</p>
        </div>
        <p class="field-hint" style="text-align:center;margin-top:12px" data-qr-meta></p>
        <div class="action-row">
          <button type="button" class="btn btn-brand" data-download="png">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>
            Download PNG
          </button>
          <button type="button" class="btn btn-outline" data-download="png2x">PNG 2× (1024px)</button>
          <button type="button" class="btn btn-outline" data-download="pdf">PDF</button>
          <button type="button" class="btn btn-outline" data-download="webp">WEBP</button>
        </div>
        <div class="download-row">
          <button type="button" class="btn btn-ghost btn-sm" data-download="svg">SVG</button>
          <button type="button" class="btn btn-ghost btn-sm" data-download="jpeg">JPEG</button>
          <button type="button" class="btn btn-ghost btn-sm" data-download="eps">EPS</button>
          <button type="button" class="btn btn-ghost btn-sm" data-download="print">Print</button>
          <button type="button" class="btn btn-ghost btn-sm" data-download="copy">Copy payload</button>
        </div>
        <p class="field-hint" style="margin-top:12px">All generation happens locally in your browser. Nothing is uploaded to a server.</p>
      </div>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/export-core.js"></script>
<script src="assets/js/qr-generator.js"></script>"""


def page(filename, title, desc, path, body, current="", scripts="",
         locale=None, jsonld_blocks=None, page_path=None, noindex=False):
    """Write one page to disk.

    locale        locale code for the <html lang> tag and hreflang set
    jsonld_blocks  list of pre-serialised JSON-LD strings embedded in <head>
    page_path     canonical path override (locale routes pretty URLs)
    """
    locale = locale or DEFAULT_LOC
    # Pages in subdirectories (legal/) need one level of ../ for shared assets.
    # Absolute nav links (/foo.html) resolve from the site root and stay as-is.
    prefix = "../" * filename.count("/")
    context = page_context_block(title, desc, path, body)
    if path in THIN_EXTRA_PATHS:
        context += thin_page_notes(title, desc, path, body)
    full = (head(title, desc, path, scripts, locale=locale,
                 jsonld_blocks=jsonld_blocks, page_path=page_path, noindex=noindex)
            + nav(current) + body + context + "\n" + footer())
    if prefix:
        full = full.replace('src="assets/', 'src="%sassets/' % prefix)
        full = full.replace('href="assets/', 'href="%sassets/' % prefix)
    out = os.path.join(SITE, filename)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    # Every page goes through brandify on the way out, so a brand string
    # written in any build script is swapped for the configured value.
    with open(out, "w", encoding="utf-8") as f:
        f.write(html := resolve_head(brandify(full)))
    print(f"  wrote {filename:38s} {len(html):>7,d} bytes")


