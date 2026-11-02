"""Rebuilds index.html with the aurora hero + embedded console (screenshot 6).
Run: python build_home.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE, esc
from brand import brandify, resolve_head
from config import BRAND_NAME, BRAND_TWITTER, SITE_URL

sys.stdout.reconfigure(encoding="utf-8")

BRAND_LOGOS = [
    "adobe-logo", "air-france-logo", "evian-logo", "ferrari-logo", "ikea-oval-logo",
    "jaguar-contract-motoring-logo", "kelloggs-logo", "lego-logo", "shopify-logo",
    "schneider-electric-logo", "station-f-logo", "taco-bell-logo", "ufc-gym-logo",
]

THEME_BOOT = """<script>(function(){var t=null;try{t=localStorage.getItem("qra-theme")}catch(e){}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)})();</script>"""

IC = {
    "qr": '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
    "link": '<path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/>',
    "barcode": '<path d="M3 5v14M6 5v14M10 5v10M13 5v14M17 5v10M20 5v14"/>',
    "chev": '<path d="M6 9l6 6 6-6"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10l1.4 1.4M3 12h2m14 0h2M5.6 18.4l1.4-1.4m10-10l1.4-1.4"/>',
    "check": '<path d="M20 6L9 17l-5-5"/>',
    "download": '<path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "scan": '<path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3"/>',
    "chart": '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    "palette": '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="12" cy="15" r="1.2"/>',
    "shield": '<path d="M12 3l8 3v6c0 4.5-3.2 8.3-8 9.5-4.8-1.2-8-5-8-9.5V6z"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 010 18a15 15 0 010-18"/>',
    "zap": '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    "help": '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 113.5 2.3c-.6.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/>',
}


def icon(path, w=18, cls=""):
    # `path` may already be a full SVG fragment (contains "<"), in which case it
    # must be injected as-is. Wrapping it again produced `<path d="<path ...">`
    # and made every icon on the page render as nothing.
    body = path if "<" in path else f'<path d="{path}"/>'
    return (f'<svg class="{cls}" width="{w}" height="{w}" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
            f'stroke-linejoin="round">{body}</svg>')


def card(icon_path, title, desc, color, tint):
    return f"""<article class="aurora-card">
  <span class="aurora-card-icon" style="background:{tint};color:{color}">{icon(icon_path, 22)}</span>
  <h3>{esc(title)}</h3>
  <p>{esc(desc)}</p>
</article>"""


def step(title, desc):
    return f"""<article class="aurora-step">
  <h3>{esc(title)}</h3>
  <p>{esc(desc)}</p>
</article>"""


def faq(q, a):
    return f"""<div class="aurora-faq">
  <button class="aurora-faq-q" aria-expanded="false">{esc(q)}{icon(IC['chev'], 18)}</button>
  <div class="aurora-faq-a"><div><p>{esc(a)}</p></div></div>
</div>"""


FEATURES = [
    ("qr", "60 content types", "From URL, WiFi and vCard to payments, menus and events — every payload type is supported in one editor.", "#005eff", "rgba(0,94,255,.10)"),
    ("palette", "Brand-ready styling", "Pick exact hex colours, choose module and finder-eye shapes, add a logo and export as SVG or EPS.", "#7c3aed", "rgba(124,58,237,.10)"),
    ("zap", "AI-powered art", "Describe an artwork and get a scannable design whose data regions stay machine-readable.", "#ec4899", "rgba(236,72,153,.10)"),
    ("link", "Dynamic short links", "Store a redirect instead of the destination, so you can edit the target after printing.", "#0891b2", "rgba(8,145,178,.10)"),
    ("chart", "Scan analytics", "See scans by country, device, time and campaign, with UTM parameters feeding GA4 directly.", "#10a36c", "rgba(16,163,108,.10)"),
    ("shield", "Privacy first", "No personal data about scanners is collected, and static codes never leave your browser.", "#ef6008", "rgba(239,96,8,.10)"),
]

STEPS = [
    ("Pick what the code should do",
     "Choose from 60 content types — website URL, WiFi login, vCard, PDF, menu, payment request and more. "
     "The editor builds the correct payload format for you."),
    ("Make it yours",
     "Set brand colours, swap module shapes, overlay your logo and pick a style: Custom QR, Image QR or QR Art. "
     "The scannability meter updates as you go."),
    ("Download and print",
     "Export PNG for digital use, or SVG and EPS vectors for business cards, packaging and signage at any size. "
     "Connect a short link to keep editing the destination later."),
]

FAQS = [
    ("Is QR Code AI really free?",
     "Yes. Custom QR codes, all 60 content types, brand colours, logos and vector export are free with no account and no credit card. Paid plans add dynamic links, unlimited scan analytics and team workspaces."),
    ("How do I make sure my code still scans?",
     "Keep the contrast between foreground and background strong, give the code a four-module quiet zone, and keep any logo under about 25% of the code. The live meter in the editor grades every change against those rules."),
    ("What file formats can I download?",
     "PNG at 512px or 1024px for screens, SVG and EPS as true vectors for print, and JPEG when you need to upload somewhere that rejects PNG. Vectors stay sharp on business cards and large-format signage."),
    ("Can I edit a QR code after printing it?",
     "Static codes cannot — the destination is baked into the pattern. Dynamic codes point at a short link instead, so you can change where they lead, pause them or swap campaigns without reprinting anything."),
    ("Does the code track who scans it?",
     "No personal data about the person scanning is collected. You get aggregate analytics only: country, device class, time, referrer and any UTM parameters you attached."),
    ("Do I need to create an account to design a code?",
     "No. Everything on this page works in the browser with no sign-up. An account is only needed if you want to save codes, track scans or collaborate with a team."),
]

logos = "".join(
    f'<img src="assets/img/brand-logos/{n}.webp" alt="{n.replace("-", " ").title()}" loading="lazy">'
    for n in BRAND_LOGOS
)

feature_cards = "".join(card(IC[p], t, d, c, tint) for p, t, d, c, tint in FEATURES)
step_cards = "".join(step(t, d) for t, d in STEPS)
faq_html = "".join(faq(q, a) for q, a in FAQS)

# ---------------------------------------------------------------------------
# Structured data for the homepage. the service ships a 6-node @graph
# (WebSite / Organization / WebPage / SoftwareApplication / BreadcrumbList /
# FAQPage). We emit the same node types with our own values.
# ---------------------------------------------------------------------------
import json as _json


def _ld(obj):
    return ('<script type="application/ld+json">%s</script>'
            % _json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


JSONLD = "\n".join([
    _ld({
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": BRAND_NAME,
        "url": SITE_URL + "/",
    }),
    _ld({
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": "Free QR Code Generator with AI-Powered Art",
        "description": "Free QR code generator online with logo, brand colors and scan analytics.",
        "url": SITE_URL + "/",
        "inLanguage": "en-US",
    }),
    _ld({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": BRAND_NAME,
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "description": "Free QR code generator online with logo, brand colors and scan analytics. Convert text, URLs, WiFi and 60 content types into custom QR codes.",
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
    }),
    _ld({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in FAQS
        ],
    }),
])

HTML = f"""<!DOCTYPE html>
<html lang="en-US" dir="ltr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Free QR Code Generator with AI-Powered Art · QR Code AI</title>
<meta name="description" content="Free QR code generator online with logo, brand colors and scan analytics. Create codes for links, WiFi, PDFs and contact cards, then export PNG, SVG or EPS.">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#fdfdfe">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0f">
<link rel="canonical" href="{SITE_URL}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{BRAND_NAME}">
<meta property="og:title" content="Free QR Code Generator with AI-Powered Art · {BRAND_NAME}">
<meta property="og:description" content="Free QR code generator online with logo, brand colors and scan analytics. Create codes for links, WiFi, PDFs and contact cards, then export PNG, SVG or EPS.">
<meta property="og:url" content="{SITE_URL}/">
<meta property="og:image" content="{SITE_URL}/assets/img/brand-og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="{BRAND_TWITTER}">
<link rel="icon" type="image/png" href="assets/img/logo.svg">
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/site.css">
<link rel="stylesheet" href="assets/css/types.css">
<link rel="stylesheet" href="assets/css/aurora.css">
{JSONLD}
{THEME_BOOT}
</head>
<body>

<header class="nav-wrapper" id="top">
  <div class="header-content">
    <a href="/index.html" class="header-logo" aria-label="QR Code AI - Go to homepage">
      <span class="logo-mark">{icon(IC['qr'], 20)}</span>
      <span>QR Code AI</span>
    </a>
    <nav class="desktop-nav" aria-label="Main navigation">
      <div class="nav-item">
        <button class="nav-link" data-dropdown-trigger aria-expanded="false">QR Code Generator {icon(IC['chev'], 14)}</button>
        <div class="nav-dropdown">
          <a class="dropdown-link" href="/qr-code.html"><span class="dd-icon" style="background:#005eff">{icon(IC['qr'],16)}</span><span><span class="dd-title">QR Code Generator</span><span class="dd-desc">60 content types</span></span></a>
          <a class="dropdown-link" href="/custom-qr-code.html"><span class="dd-icon" style="background:#7c3aed">{icon(IC['palette'],16)}</span><span><span class="dd-title">Custom QR Code</span><span class="dd-desc">Colours, shapes, logo</span></span></a>
          <a class="dropdown-link" href="/qr-code-art.html"><span class="dd-icon" style="background:#ec4899">{icon(IC['zap'],16)}</span><span><span class="dd-title">QR Code Art</span><span class="dd-desc">AI generated designs</span></span></a>
          <a class="dropdown-link" href="/barcode-generator/editor.html"><span class="dd-icon" style="background:#364fc7">{icon(IC['barcode'],16)}</span><span><span class="dd-title">Barcode Generator</span><span class="dd-desc">Code 128, EAN, Data Matrix</span></span></a>
        </div>
      </div>
      <div class="nav-item">
        <button class="nav-link" data-dropdown-trigger aria-expanded="false">Features {icon(IC['chev'], 14)}</button>
        <div class="nav-dropdown">
          <a class="dropdown-link" href="/url-shortener.html"><span class="dd-icon" style="background:#1864ab">{icon(IC['link'],16)}</span><span><span class="dd-title">URL Shortener</span><span class="dd-desc">Editable destinations</span></span></a>
          <a class="dropdown-link" href="/tracking.html"><span class="dd-icon" style="background:#0ca678">{icon(IC['chart'],16)}</span><span><span class="dd-title">Scan Analytics</span><span class="dd-desc">Country, device, time</span></span></a>
          <a class="dropdown-link" href="/utm-builder.html"><span class="dd-icon" style="background:#0ca678">{icon(IC['link'],16)}</span><span><span class="dd-title">UTM Builder</span><span class="dd-desc">GA4-ready links</span></span></a>
          <a class="dropdown-link" href="/custom-domain-name.html"><span class="dd-icon" style="background:#5f3dc4">{icon(IC['globe'],16)}</span><span><span class="dd-title">Custom Domain</span><span class="dd-desc">Branded short links</span></span></a>
        </div>
      </div>
      <div class="nav-item">
        <button class="nav-link" data-dropdown-trigger aria-expanded="false">Templates {icon(IC['chev'], 14)}</button>
        <div class="nav-dropdown">
          <a class="dropdown-link" href="/templates.html"><span class="dd-icon" style="background:#e8590c">{icon(IC['palette'],16)}</span><span><span class="dd-title">All Templates</span><span class="dd-desc">Menus, events, WiFi</span></span></a>
          <a class="dropdown-link" href="/qr-code-art.html"><span class="dd-icon" style="background:#ec4899">{icon(IC['zap'],16)}</span><span><span class="dd-title">QR Art Library</span><span class="dd-desc">AI styles</span></span></a>
        </div>
      </div>
      <a class="nav-link" href="/pricing.html">Pricing</a>
      <a class="nav-link" href="/affiliate-program.html">Affiliate</a>
    </nav>
    <div class="header-actions"><div class="lang-switcher" data-i18n-switcher></div>
      <button class="icon-btn" data-theme-toggle aria-label="Toggle theme">{icon(IC['sun'], 18)}</button>
      <a class="btn btn-outline btn-sm" href="/sign-in.html">My Account</a>
      <a class="btn btn-primary btn-sm" href="/sign-up.html">Get Started</a>
    </div>
  </div>
</header>

<main>
<!-- ============================ AURORA HERO ============================ -->
<section class="aurora-hero">
  <span class="aurora-blob aurora-blob--orange"></span>
  <span class="aurora-blob aurora-blob--pink"></span>
  <span class="aurora-blob aurora-blob--blue"></span>

  <div class="aurora-inner">
    <div style="text-align:center">
      <span class="aurora-eyebrow">{icon(IC['zap'], 12)} Free · No watermark</span>
      <h1 class="aurora-title">Free QR Code Generator with AI-Powered Art</h1>
      <p class="aurora-sub">Create QR codes for a link, WiFi network, PDF, contact card and more.
        Add your logo and colors, use an image or generate QR Code Art, then test and download
        the design for your project.</p>
    </div>

    <!-- ================== embedded generator console ================== -->
    <div class="aurora-console" style="margin-top:30px">
      <div class="console-bar">
        <span class="console-flag">EDITABLE · TRACKABLE</span>
        <div class="console-tabs" role="tablist" aria-label="Generator type">
          <button class="console-tab is-active" role="tab" aria-selected="true" data-console-tab="qr">{icon(IC['qr'],15)} QR Codes</button>
          <button class="console-tab" role="tab" aria-selected="false" data-console-tab="link">{icon(IC['link'],15)} Smart Links</button>
          <button class="console-tab" role="tab" aria-selected="false" data-console-tab="barcode">{icon(IC['barcode'],15)} Barcodes</button>
        </div>
        <span class="console-save">{icon(IC['clock'],14)} Draft saved</span>
      </div>

      <!-- ============================ PANEL 1 · QR CODES ============================ -->
      <div class="console-body" data-console-panel="qr">
        <div class="console-main">
          <div class="step-row">
            <span class="step-badge">1</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px">Make QR code from website URL</p>
              <div class="type-strip" id="qrTypeStrip"></div>
              <input class="console-input" id="qrInput" type="text"
                     placeholder="https://website.com" style="margin-top:16px"
                     value="https://website.com" autocomplete="off">
              <p class="field-note" id="qrNote"></p>
            </div>
          </div>

          <div class="step-row">
            <span class="step-badge">2</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px">Choose Your QR Code Style</p>
              <div class="style-row" id="qrStyleRow"></div>
              <div class="flex gap-3" style="margin-top:16px;flex-wrap:wrap">
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="color" id="qrFg" value="#111111" style="width:34px;height:28px;border:1px solid rgba(20,20,30,.14);border-radius:7px;background:none;padding:0;cursor:pointer">
                  Foreground
                </label>
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="color" id="qrBg" value="#ffffff" style="width:34px;height:28px;border:1px solid rgba(20,20,30,.14);border-radius:7px;background:none;padding:0;cursor:pointer">
                  Background
                </label>
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="file" id="qrLogo" accept="image/*" style="display:none">
                  <button class="chip" type="button" onclick="document.getElementById('qrLogo').click()">Upload logo</button>
                </label>
                <button class="chip" type="button" id="qrClear">Clear</button>
              </div>
            </div>
          </div>
        </div>

        <aside class="console-preview">
          <div class="preview-head">
            <span class="step-badge">4</span>
            <div>
              <h3>Preview Your QR Code</h3>
              <p>Review and download your QR code</p>
            </div>
          </div>
          <div class="qr-stage">
            <canvas id="qrCanvas" width="512" height="512" aria-label="QR code preview" role="img"></canvas>
          </div>
          <div class="scan-meter" id="scanMeter" role="meter" aria-valuemin="0" aria-valuemax="100">
            <div class="scan-meter-head">
              {icon(IC['scan'], 13)}
              <span class="scan-meter-label" id="scanLabel">High Scannability</span>
            </div>
            <div class="scan-bar"><span class="scan-thumb" id="scanThumb" style="left:70%"></span></div>
          </div>
          <div class="format-tags" data-export-group="qr">
            <button type="button" data-export="png">PNG</button><button type="button" data-export="jpg">JPG</button><button type="button" data-export="pdf">PDF</button><button type="button" data-export="webp">WEBP</button><button type="button" data-export="svg">SVG</button><button type="button" data-export="eps">EPS</button>
          </div>
          <div class="console-cta">
            <button class="btn btn-primary btn-block" id="qrDownload">{icon(IC['download'],16)} Download PNG</button>
            <button class="btn btn-ghost btn-sm btn-block" id="qrDownloadSvg">Download SVG</button>
          </div>
        </aside>
      </div>

      <!-- ========================= PANEL 2 · SMART LINKS ========================= -->
      <div class="console-body" data-console-panel="link" hidden>
        <div class="console-main">
          <div class="step-row">
            <span class="step-badge">1</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px" id="linkStepTitle">Make a Smart Link from website</p>
              <p class="field-note" id="linkStepSubtitle" hidden></p>
              <div class="type-strip" id="linkTypeStrip"></div>
              <input class="console-input" id="linkInput" type="text"
                     placeholder="https://website.com" style="margin-top:16px" autocomplete="off">
              <p class="field-note" id="linkNote"></p>
              <div class="chip-row" id="linkToolRow"></div>
              <div class="tool-panel" id="linkToolPanel" hidden></div>
            </div>
          </div>

          <div class="step-row">
            <span class="step-badge">2</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px">Custom Link Preview</p>
              <label class="tool-field" style="display:block;margin-top:12px">
                <span>Title</span>
                <input class="console-input" id="linkTitle" placeholder="Enter a title for link preview...">
              </label>
              <label class="tool-field" style="display:block;margin-top:12px">
                <span>Description</span>
                <input class="console-input" id="linkDescription" placeholder="Enter a description for link preview...">
              </label>
              <div class="tool-field" style="display:block;margin-top:12px">
                <span>Short Link</span>
                <div style="display:flex;gap:8px;align-items:center">
                  <span class="console-prefix">qr.example.com/</span>
                  <input class="console-input" id="linkSlug" placeholder="summer-menu" style="flex:1">
                </div>
              </div>
              <div class="tool-field" style="display:block;margin-top:12px" id="linkRoutesBlock" hidden>
                <span>Destinations</span>
                <div class="tool-grid">
                  <input class="console-input" data-route-static="ios" placeholder="App Store URL">
                  <input class="console-input" data-route-static="android" placeholder="Play Store URL">
                  <input class="console-input" data-route-static="web" placeholder="Website URL">
                </div>
                <div class="tool-note">Add at least one App Store, Play Store or website link. Visitors are sent to the store matching their device.</div>
              </div>
            </div>
          </div>
        </div>

        <aside class="console-preview">
          <div class="preview-head">
            <span class="step-badge">3</span>
            <div>
              <h3>Custom Link Preview</h3>
              <p id="linkSocialLabel">Twitter</p>
            </div>
          </div>
          <div class="phone-frame">
            <div class="phone-screen" id="linkPhoneScreen"></div>
          </div>
          <div class="social-row" id="linkSocialRow"></div>
          <div class="link-preview-card" id="linkPreviewCard"></div>
        </aside>
      </div>

      <!-- ========================== PANEL 3 · BARCODES ========================== -->
      <div class="console-body" data-console-panel="barcode" hidden>
        <div class="console-main">
          <div class="step-row">
            <span class="step-badge">1</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px">Choose a barcode symbology</p>
              <div class="type-strip" id="barcodeTypeRow"></div>
              <label class="tool-field" style="display:block;margin-top:16px">
                <span id="barcodeFieldLabel">Value</span>
                <input class="console-input" id="barcodeInput" type="text" placeholder="ABC-123456" autocomplete="off">
              </label>
              <p class="field-note" id="barcodeNote"></p>
            </div>
          </div>

          <div class="step-row">
            <span class="step-badge">2</span>
            <div style="flex:1;min-width:0">
              <p class="step-title" style="margin-top:3px">Appearance</p>
              <div class="flex gap-3" style="margin-top:14px;flex-wrap:wrap">
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="color" id="barcodeFg" value="#000000" style="width:34px;height:28px;border:1px solid rgba(20,20,30,.14);border-radius:7px;background:none;padding:0;cursor:pointer">
                  Foreground
                </label>
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="color" id="barcodeBg" value="#ffffff" style="width:34px;height:28px;border:1px solid rgba(20,20,30,.14);border-radius:7px;background:none;padding:0;cursor:pointer">
                  Background
                </label>
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  <input type="checkbox" id="barcodeShowText" checked>
                  Show human-readable text
                </label>
                <label class="flex align-center gap-2" style="font-size:13px;color:#4a4a55;cursor:pointer">
                  Margin
                  <input type="range" id="barcodeMargin" min="0" max="40" value="10" style="width:110px">
                </label>
              </div>
            </div>
          </div>
        </div>

        <aside class="console-preview">
          <div class="preview-head">
            <span class="step-badge">3</span>
            <div>
              <h3>Live barcode preview</h3>
              <p>Review and download your barcode</p>
            </div>
          </div>
          <div class="qr-stage qr-stage--wide">
            <canvas id="barcodeCanvas" width="520" height="260" aria-label="Barcode preview" role="img"></canvas>
          </div>
          <div class="scan-meter" id="barcodeMeter" role="meter" aria-valuemin="0" aria-valuemax="100">
            <div class="scan-meter-head">
              {icon(IC['scan'], 13)}
              <span class="scan-meter-label" id="barcodeScanLabel">High Scannability</span>
            </div>
            <div class="scan-bar"><span class="scan-thumb" id="barcodeScanThumb" style="left:70%"></span></div>
          </div>
          <div class="format-tags" data-export-group="barcode">
            <button type="button" data-export="png">PNG</button><button type="button" data-export="jpg">JPG</button><button type="button" data-export="pdf">PDF</button><button type="button" data-export="webp">WEBP</button><button type="button" data-export="svg">SVG</button><button type="button" data-export="eps">EPS</button>
          </div>
          <div class="console-cta">
            <button class="btn btn-primary btn-block" id="barcodeDownload">{icon(IC['download'],16)} Download PNG</button>
          </div>
        </aside>
      </div>

      <!-- type picker sheets -->
      <div class="sheet-overlay" id="qrTypeSheet" hidden></div>
      <div class="sheet-overlay" id="linkTypeSheet" hidden></div>
    </div>
  </div>
</section>

<!-- ============================== trust band ============================== -->
<section class="aurora-section" style="padding-block:34px;border-bottom:1px solid rgba(20,20,30,.06)">
  <div class="aurora-inner">
    <p style="text-align:center;font-size:11.5px;font-weight:700;letter-spacing:.16em;color:#9a9aa8;margin-bottom:20px">
      COMPANIES OF ALL SIZES TRUST US
    </p>
    <div class="aurora-logos">{logos}</div>
  </div>
</section>

<!-- ============================== features ============================== -->
<section class="aurora-section aurora-section--tint">
  <div class="aurora-inner">
    <div style="text-align:center;max-width:660px;margin:0 auto 44px">
      <h2 style="font-size:clamp(26px,3.2vw,38px);color:#14141a">Everything a QR code needs to work hard</h2>
      <p style="margin-top:12px;font-size:16.5px;color:#4a4a55">
        Design, publish and measure — without leaving the editor or paying for the basics.
      </p>
    </div>
    <div class="grid grid-3">{feature_cards}</div>
  </div>
</section>

<!-- ============================ dark feature band ======================== -->
<section class="aurora-band" style="padding-block:clamp(52px,7vw,92px)">
  <div class="aurora-inner">
    <div style="text-align:center;max-width:660px;margin:0 auto 44px">
      <h2 style="font-size:clamp(26px,3.2vw,38px)">Built for print, packaging and paid campaigns</h2>
      <p style="margin-top:12px;font-size:16.5px">
        Vector exports stay sharp at any size, and every design decision is checked against
        real scannability rules before you download.
      </p>
    </div>
    <div class="grid grid-3">
      <article class="aurora-card">
        <span class="aurora-card-icon" style="background:rgba(255,255,255,.1)">{icon(IC['scan'],22)}</span>
        <h3>Scannability meter</h3>
        <p>A live grade reacts to contrast, code density and logo size, so you know before printing whether a scanner will read it.</p>
      </article>
      <article class="aurora-card">
        <span class="aurora-card-icon" style="background:rgba(255,255,255,.1)">{icon(IC['download'],22)}</span>
        <h3>Vector exports</h3>
        <p>SVG and EPS keep edges crisp on business cards, boxes and billboards where a raster PNG would fall apart.</p>
      </article>
      <article class="aurora-card">
        <span class="aurora-card-icon" style="background:rgba(255,255,255,.1)">{icon(IC['chart'],22)}</span>
        <h3>Attribution</h3>
        <p>Append UTM parameters so physical scans show up as their own campaign inside your existing GA4 reports.</p>
      </article>
    </div>
  </div>
</section>

<!-- ================================ steps =============================== -->
<section class="aurora-section">
  <div class="aurora-inner">
    <div style="text-align:center;max-width:660px;margin:0 auto 44px">
      <h2 style="font-size:clamp(26px,3.2vw,38px);color:#14141a">How to create a custom QR code</h2>
      <p style="margin-top:12px;font-size:16.5px;color:#4a4a55">
        Three steps, no account required. Design it, check it, download it.
      </p>
    </div>
    <div class="grid grid-3 aurora-steps">{step_cards}</div>
  </div>
</section>

<!-- ============================== comparison ============================ -->
<section class="aurora-section aurora-section--tint">
  <div class="aurora-inner">
    <div style="text-align:center;max-width:660px;margin:0 auto 34px">
      <h2 style="font-size:clamp(26px,3.2vw,38px);color:#14141a">How it compares</h2>
      <p style="margin-top:12px;font-size:16.5px;color:#4a4a55">
        The only free generator combining AI art, 60 content types, dynamic links and scan analytics.
      </p>
    </div>
    <div class="aurora-table-wrap">
      <table class="aurora-table">
        <thead>
          <tr><th>Capability</th><th>QR Code AI</th><th>Adobe Express</th><th>Canva</th><th>QRCode Monkey</th></tr>
        </thead>
        <tbody>
          <tr><td>Price</td><td><span class="tick">Free</span></td><td>Paid tier</td><td>Free + Pro</td><td>Free + Paid</td></tr>
          <tr><td>AI QR Art</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td class="cross">—</td></tr>
          <tr><td>Content types</td><td>60</td><td>~10</td><td>~12</td><td>~15</td></tr>
          <tr><td>Dynamic QR + editable target</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>Scan analytics included</td><td class="tick">✓</td><td>Paid</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>Vector export (SVG / EPS)</td><td class="tick">✓</td><td class="tick">✓</td><td>PNG only</td><td class="tick">✓</td></tr>
          <tr><td>Bulk API generation</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>No signup required</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td class="cross">—</td></tr>
        </tbody>
      </table>
    </div>
    <p style="font-size:13px;color:#8a8a96;margin-top:12px">
      Competitor capabilities were observed from public product pages in October 2026 and may change.
    </p>
  </div>
</section>

<!-- ================================ FAQ ================================= -->
<section class="aurora-section">
  <div class="aurora-inner" style="max-width:820px">
    <div style="text-align:center;margin-bottom:34px">
      <h2 style="font-size:clamp(26px,3.2vw,38px);color:#14141a">Frequently asked questions</h2>
    </div>
    {faq_html}
  </div>
</section>

<!-- ================================ CTA ================================= -->
<section class="aurora-section" style="padding-top:0">
  <div class="aurora-inner">
    <div class="aurora-cta">
      <h2 style="font-size:clamp(24px,3vw,34px)">Create your QR code with AI art</h2>
      <p style="margin-top:12px">
        Start free with no watermark and no credit card. Design, download and print in under a minute.
      </p>
      <div class="flex gap-3" style="justify-content:center;margin-top:24px;flex-wrap:wrap">
        <a class="btn btn-primary btn-lg" href="/sign-up.html" style="background:#fff;color:#14141a">Create a QR Code Free</a>
        <a class="btn btn-outline btn-lg" href="/pricing.html" style="border-color:rgba(255,255,255,.4);color:#fff">See Pricing</a>
      </div>
    </div>
  </div>
</section>
</main>

<footer class="section-footer">
  <hr class="divider">
  <div class="container">
    <div class="footer-content">
      <div class="footer-brand">
        <a href="/index.html" class="footer-logo">
          <span class="logo-mark">{icon(IC['qr'],18)}</span><span>QR Code AI</span>
        </a>
        <p>The QR code generator platform.<br>Built for every business.</p>
      </div>
      <div class="footer-col"><h3>Product</h3><ul>
        <li><a href="/qr-code.html">QR Code Generator</a></li>
        <li><a href="/custom-qr-code.html">Custom QR Code</a></li>
        <li><a href="/qr-code-art.html">QR Code Art</a></li>
        <li><a href="/barcode-generator/editor.html">Barcode Generator</a></li>
        <li><a href="/templates.html">Templates</a></li>
        <li><a href="/url-shortener.html">URL Shortener</a></li>
      </ul></div>
      <div class="footer-col"><h3>Tools</h3><ul>
        <li><a href="/utm-builder.html">UTM Builder</a></li>
        <li><a href="/deep-link-generator.html">Deep Link Generator</a></li>
        <li><a href="/contextual-routing.html">Contextual Routing</a></li>
        <li><a href="/app-download-link.html">App Download Link</a></li>
        <li><a href="/tracking.html">Scan Analytics</a></li>
        <li><a href="/team-workspaces.html">Team Workspaces</a></li>
      </ul></div>
      <div class="footer-col"><h3>Company</h3><ul>
        <li><a href="/sign-in.html">Log in</a></li>
        <li><a href="/sign-up.html">Create account</a></li>
        <li><a href="/features.html">Features</a></li>
        <li><a href="/pricing.html">Pricing</a></li>
        <li><a href="/affiliate-program.html">Affiliate Program</a></li>
        <li><a href="/contact.html">Contact</a></li>
      </ul></div>
      <div class="footer-col"><h3>Legal</h3><ul>
        <li><a href="/legal/privacy-policy.html">Privacy Policy</a></li>
        <li><a href="/legal/terms-of-service.html">Terms of Service</a></li>
        <li><a href="/legal/dpa.html">Data Processing Agreement</a></li>
        <li><a href="/legal/sla.html">SLA</a></li>
        <li><a href="/legal/report-abuse.html">Report Abuse</a></li>
      </ul></div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>2026</span> QR Code AI. All rights reserved.</span>
      <span>Built for creators, marketing teams and small businesses worldwide.</span>
    </div>
  </div>
</footer>

<button type="button" class="support-bubble" data-support-toggle aria-label="Support" aria-expanded="false">{icon(IC['help'],22)}</button>

<div class="toast-host" role="status" aria-live="polite"></div>

<script src="assets/js/qr-core.js"></script>
<script src="assets/js/dm-core.js"></script>
<script src="assets/js/barcode-core.js"></script>
<script src="assets/js/export-core.js"></script>
<script src="assets/js/site-config.js"></script>
<script src="assets/js/brand-fill.js"></script>
<script src="assets/js/app.js"></script>
<script src="assets/js/console-data.js"></script>
<script src="assets/js/console.js"></script>
</body>
</html>
"""

out = os.path.join(SITE, "index.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(HTML := resolve_head(brandify(HTML)))
print(f"  wrote index.html (aurora)  {len(HTML):,} bytes")