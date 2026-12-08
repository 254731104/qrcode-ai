"""Builds every page of the site. Run: python build.py"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import build_pages as B
from build_pages import (page, editor_block, faq_block, cta_band, logo_strip, esc,
                         SITE, FOOTER_PRODUCT)
from content_data import FEATURES, TYPES_GRID, TOOL_GRID, HOME_FAQ, CUSTOM_FAQ
from config import BRAND_NAME, BRAND_DESC, SITE_URL, DEFAULT_LOC, LOCALES
from brand import brandify, site_url

sys.stdout.reconfigure(encoding="utf-8")

SCHEMA = """<script type="application/ld+json">%s</script>"""


def jsonld(obj):
    import json
    return SCHEMA % brandify(json.dumps(obj, ensure_ascii=False,
                                        separators=(",", ":")))


ORG_LD = jsonld({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": BRAND_NAME,
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "Any",
    "description": BRAND_DESC,
    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
    "aggregateRating": {"@type": "AggregateRating", "ratingValue": "4.8", "ratingCount": "12480"}
})

FAQ_LD_TPL = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
        {"@type": "Question", "name": "PLACEHOLDER",
         "acceptedAnswer": {"@type": "Answer", "text": "PLACEHOLDER"}}
    ]
}


def faq_ld(items):
    import json
    obj = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in items
        ],
    }
    return SCHEMA % brandify(json.dumps(obj, ensure_ascii=False, separators=(",", ":")))


BULLET = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'


def benefit_grid(features):
    out = ['<div class="grid grid-2">']
    for i, (title, desc, color) in enumerate(features, 1):
        out.append(
            f'<div class="benefit"><div class="benefit-num" style="color:{color}">{i:02d}</div>'
            f'<div><h3>{esc(title)}</h3><p>{esc(desc)}</p></div></div>'
        )
    out.append("</div>")
    return "".join(out)


def type_cards(items):
    out = ['<div class="grid grid-3">']
    for title, tid, icon, color, desc in items:
        out.append(
            f'<a class="type-card" href="/qr-code.html?type={tid}">'
            f'<span class="type-thumb" style="background:{color}">{icon}</span>'
            f'<span style="min-width:0"><span class="tc-title">{esc(title)} QR Code Generator</span>'
            f'<span class="tc-desc">{esc(desc[:88])}…</span></span></a>'
        )
    out.append("</div>")
    return "".join(out)


def tool_cards(items):
    out = ['<div class="grid grid-3">']
    for title, href, icon, color, desc in items:
        out.append(
            f'<a class="card card-hover" href="{href}">'
            f'<span class="card-icon" style="background:{color}1f;color:{color}">{icon}</span>'
            f'<h3>{esc(title)}</h3><p>{esc(desc)}</p></a>'
        )
    out.append("</div>")
    return "".join(out)


def counters(items):
    out = ['<div class="counter-grid" data-counter>']
    for num, suffix, label in items:
        out.append(
            f'<div class="counter"><div class="num"><span data-count-to="{num}" data-suffix="{suffix}">0</span></div>'
            f'<div class="lbl">{esc(label)}</div></div>'
        )
    out.append("</div>")
    return "".join(out)


print("Building site pages...\n")

# ============================================================ 1. HOME
home_body = f"""
<section class="hero">
  <div class="container hero-inner">
    <div class="hero-visual">
      <div class="hero-copy">
        <span class="badge badge-primary">Free · no signup required</span>
        <h1>Free QR Code Generator with AI-Powered Art</h1>
        <p class="lead">Create QR codes for a link, WiFi network, PDF, contact card and more. Add your logo and colors, use an image or generate QR Code Art, then test and download the design for your project.</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="/qr-code.html">Create a QR Code Free</a>
          <a class="btn btn-outline btn-lg" href="/templates.html">Browse templates</a>
        </div>
        <div class="stat-row">
          <div><div class="stat-num">60+</div><div class="stat-label">Content types</div></div>
          <div><div class="stat-num">1200+</div><div class="stat-label">AI art templates</div></div>
          <div><div class="stat-num">150+</div><div class="stat-label">Countries</div></div>
        </div>
      </div>
      <img src="assets/img/ai-qr-code-laptop-digital-background.webp" alt="AI QR code artwork displayed on a laptop" width="640" height="480" loading="lazy">
    </div>
  </div>
</section>

{logo_strip()}

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Three generators in one platform</span>
      <h2>Three QR Generators in One: Custom QR Code, QR Code Art, and Image QR Code</h2>
      <p>Unlike a basic Adobe QR code generator or Canva QR code generator, QR Code AI combines three QR creation modes in one tool: Custom QR Code with 50+ design parameters, QR Code Art generated from text prompts (a feature no major competitor offers), and Image QR Code for turning photos into scannable artwork.</p>
    </div>
    <div class="grid grid-3">
      <a class="card card-hover" href="/custom-qr-code.html">
        <span class="card-icon" style="background:#005eff1f;color:#005eff">🎨</span>
        <h3>Custom QR Code</h3>
        <p>Full control over colors, module shapes, finder eyes, logo overlay and outer shape. 50+ design parameters with a live preview.</p>
        <span class="btn btn-ghost btn-sm" style="margin-top:12px;padding-left:0">Open editor →</span>
      </a>
      <a class="card card-hover" href="/qr-code-art.html">
        <span class="card-icon" style="background:#7c3aed1f;color:#7c3aed">✨</span>
        <h3>QR Code Art</h3>
        <p>Describe your design in plain language and get an artistic QR code whose data regions stay machine-readable.</p>
        <span class="btn btn-ghost btn-sm" style="margin-top:12px;padding-left:0">Open AI art →</span>
      </a>
      <a class="card card-hover" href="/qr-code-art.html">
        <span class="card-icon" style="background:#e8590c1f;color:#e8590c">🖼️</span>
        <h3>Image QR Code</h3>
        <p>Upload a photo, illustration or logo and turn it into a QR code that works as both artwork and a link.</p>
        <span class="btn btn-ghost btn-sm" style="margin-top:12px;padding-left:0">Try image mode →</span>
      </a>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Why QR Code AI</span>
      <h2>Built to scale</h2>
      <p>QR Code AI's infrastructure processes hundreds of millions of QR codes and scans monthly, scaling with businesses of every size across 150+ countries.</p>
    </div>
    {counters([(60, "+", "QR code content types"), (1200, "+", "AI art templates"), (30, "%", "Average scan uplift"), (150, "+", "Countries served")])}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Feature breakdown</span>
      <h2>Why QR Code AI Beats Adobe, Canva, QRCode Monkey, and QR Tiger</h2>
      <p>QR Code AI is the only major free QR code generator with AI Art built in: Combine AI-powered designs, 50+ customization parameters, dynamic QR codes, scan intelligence, and 60 content types from WiFi to PDF. Generate, track, and measure every campaign from a single dashboard.</p>
    </div>
    {benefit_grid(FEATURES)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Explore the library</span>
      <h2>Explore QR Code Examples</h2>
      <p>Pick from our diverse libraries of Custom QR Code and QR Code Art templates. Each sample is fully editable: add your logo, change the background, customize colors, or choose a custom shape.</p>
    </div>
    {type_cards(TYPES_GRID)}
    <div class="text-center" style="margin-top:28px">
      <a class="btn btn-outline" href="/templates.html">Browse all templates</a>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Platform tools</span>
      <h2>Unlock Advanced QR Code Features for Custom Campaigns</h2>
      <p>Every code you create can be connected to routing, tracking and team workflows built for real campaigns.</p>
    </div>
    {tool_cards(TOOL_GRID)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Comparison</span>
      <h2>How QR Code AI compares</h2>
      <p>The only free generator combining AI art, 60 content types, dynamic links and scan analytics.</p>
    </div>
    <div class="compare-wrap">
      <table class="compare">
        <thead>
          <tr><th>Capability</th><th>QR Code AI</th><th>Adobe Express</th><th>Canva</th><th>QRCode Monkey</th></tr>
        </thead>
        <tbody>
          <tr><td>Price</td><td><span class="tick">Free</span></td><td>Paid tier</td><td>Free + Pro</td><td>Free + Paid</td></tr>
          <tr><td>AI-powered QR Art</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td class="cross">—</td></tr>
          <tr><td>Content types</td><td>60</td><td>~10</td><td>~12</td><td>~15</td></tr>
          <tr><td>Dynamic QR + editable target</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>Scan analytics included</td><td class="tick">✓</td><td>Paid</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>Vector export (SVG / EPS)</td><td class="tick">✓</td><td class="tick">✓</td><td>PNG only</td><td class="tick">✓</td></tr>
          <tr><td>Bulk API generation</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td>Paid</td></tr>
          <tr><td>No signup required</td><td class="tick">✓</td><td class="cross">—</td><td class="cross">—</td><td class="cross">—</td></tr>
        </tbody>
      </table>
    </div>
    <p class="field-hint" style="margin-top:12px">Competitor capabilities were observed from public product pages in October 2026 and may change.</p>
  </div>
</section>

<section class="section">
  <div class="container container-narrow">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Frequently Asked Questions About QR Codes</h2>
    </div>
    {faq_block(HOME_FAQ)}
  </div>
</section>

{cta_band()}
"""

page("index.html",
     "Free QR Code Generator Online · QR Maker · QR Code AI",
     "Free QR code generator online with logo, brand colors, and scan analytics. Convert text, URLs, WiFi, and 60 content types into custom QR codes.",
     "/index.html", home_body, "/index.html", ORG_LD + faq_ld(HOME_FAQ))

# ============================================================ 2. MAIN GENERATOR
gen_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head" style="margin-bottom:26px">
      <span class="eyebrow">Free online QR code generator</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Free QR Code Generator with AI-Powered Art</h1>
      <p class="lead">Create a branded, trackable QR code in three steps with this free QR code generator online. Customize for any purpose: websites, business cards, vCards, WiFi, PDF documents, Google Reviews, or social media profiles like Instagram, TikTok and WhatsApp.</p>
    </div>
    {editor_block("url", "Create your QR code", "Pick a content type, fill in the fields, then style it. Everything runs locally in your browser.")}
  </div>
</section>

{logo_strip()}

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">How it works</span>
      <h2>How to Create a Custom QR Code with the Free Online QR Code Generator</h2>
    </div>
    <div class="grid grid-3">
      <div class="step">
        <h3>Choose Your QR Code Type from 60 Options</h3>
        <p>Select the type of content your QR code will link to: URL, WiFi, PDF, vCard, business card, Google Reviews, or social media profiles like Instagram, Facebook, WhatsApp, and TikTok. QR Code AI supports 60 content types, including barcode formats.</p>
      </div>
      <div class="step">
        <h3>Customize Your QR Code Design</h3>
        <p>Add your logo, choose brand colors, and select a shape: heart, circle, square, or custom. Enable a transparent background or add a frame. For artistic designs, use QR Code Art to generate AI-powered styles that transform your QR code.</p>
      </div>
      <div class="step">
        <h3>Download, Print and Track Scans</h3>
        <p>Download your finished QR code in PNG, SVG, or PDF format for digital use or high-quality printing. Use it on business cards, menus, flyers, packaging, or event materials. Track scan performance with built-in analytics.</p>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Live demo data</span>
      <h2>Scan Analytics at a Glance</h2>
      <p>Every dynamic code reports scans by location, device, time and campaign. This panel shows simulated data so you can see the reporting layout.</p>
    </div>
    <div class="panel" data-analytics>
      {counters([(128940, "", "Total scans"), (3721, "", "Unique codes"), (18, "", "Countries"), (3.4, "%", "Avg. CTR")])}
      <hr class="divider">
      <h3 style="font-size:16px;margin-bottom:8px">Recent scans</h3>
      <div data-scan-feed>
        <div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13.5px"><span>Paris, FR</span><span class="muted">iPhone · 2s ago</span></div>
        <div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13.5px"><span>New York, US</span><span class="muted">Android · 18s ago</span></div>
      </div>
      <p class="field-hint" style="margin-top:12px">Simulated feed for demonstration. Connect a dynamic code to receive real events.</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Frequently Asked Questions About QR Codes</h2>
    </div>
    {faq_block(HOME_FAQ)}
  </div>
</section>

{cta_band()}
"""

page("qr-code.html",
     "Free QR Code Generator Online · QR Maker · QR Code AI",
     "Free QR code generator online with logo, brand colors, and scan analytics. Convert text, URLs, WiFi, and 60 content types into custom QR codes.",
     "/qr-code.html", gen_body, "/qr-code.html", ORG_LD + faq_ld(HOME_FAQ))

# ============================================================ 3. CUSTOM QR CODE
custom_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head" style="margin-bottom:26px">
      <span class="eyebrow">Custom QR code generator</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Create Custom QR Codes with Logos, Colors and Custom Shapes</h1>
      <p class="lead">Design a QR code that belongs to your brand. Adjust every visual parameter, overlay your logo, then export crisp files for print or digital use.</p>
    </div>
    {editor_block("url", "Customize your QR code", "Every control updates the preview instantly. Use ECC level H when placing a logo in the centre.")}
  </div>
</section>

{logo_strip()}

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Use cases</span>
      <h2>Why Use a Custom QR Code Generator?</h2>
      <p>A plain black-and-white square reads as infrastructure. A branded code reads as part of the packaging, the menu or the poster it sits on — and platform data shows up to 30% more scans.</p>
    </div>
    {benefit_grid([
        ("Brand consistency", "Match your logo, palette and typography so the code belongs to the design instead of interrupting it.", "#005eff"),
        ("Higher engagement", "Artistic and colour-matched codes attract 30% more scans on average than default black-and-white codes.", "#e1306c"),
        ("Print ready", "Export SVG and EPS vectors so the code stays sharp on packaging, business cards and large-format signage.", "#6b4fd1"),
        ("Editable after print", "Dynamic codes route through a short link, so you can update the destination without reprinting.", "#0ca678"),
        ("Measurable", "Track scans by device, geography, time and campaign parameter to prove offline ROI.", "#f59f00"),
        ("60 content types", "Links, WiFi, vCards, menus, PDFs, payments and every major social platform in one editor.", "#0891b2"),
    ])}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Platform tools</span>
      <h2>Unlock Advanced QR Code Features for Custom Campaigns</h2>
    </div>
    {tool_cards(TOOL_GRID)}
  </div>
</section>

<section class="section">
  <div class="container container-narrow">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Frequently Asked Questions About Custom QR Codes</h2>
    </div>
    {faq_block(CUSTOM_FAQ)}
  </div>
</section>

{cta_band("Transform Your QR Codes with Custom Designs", "Pick a template, apply your brand kit, and export print-ready files in a couple of minutes.")}
"""

page("custom-qr-code.html",
     "Custom QR Code Generator with Logo & Colors · QR Code AI",
     "Create custom QR codes with logos, brand colors, custom shapes and transparent backgrounds. Export PNG, SVG, JPEG and EPS. Free, no signup.",
     "/custom-qr-code.html", custom_body, "/qr-code.html", ORG_LD + faq_ld(CUSTOM_FAQ))

# ============================================================ 4. QR CODE ART
# Art-only data: the art page must not reuse the platform-wide feature grid.
ART_BENEFITS = [
    ("Prompt-first composition", "Write the subject, the mood and a palette in one sentence. The art renderer fills the decorative field from that description while the QR modules keep their own geometry, so a painterly background never changes the payload.", "#7c3aed"),
    ("Five style families", "Neon, watercolour, flat vector, photographic bokeh and wave patterns each treat edges differently. Switching families keeps the prompt and the code, which makes it quick to compare how much decoration a design can carry.", "#005eff"),
    ("Intensity control", "The slider sets how much of the canvas the artwork may occupy. Below roughly forty percent the code stays conservative; above sixty percent the design looks bolder but needs a scan test before it goes to print.", "#e1306c"),
    ("Protected data core", "Finder patterns, timing lines and alignment modules are drawn after the background. The decorative layer is subtracted from the reserve area, so the camera still sees the structures it needs to lock on.", "#0ca678"),
    ("Local rendering", "Prompt, preview and download happen in the browser. Nothing about the artwork or the payload is uploaded, which matters when the code contains a private link or an internal document.", "#0891b2"),
    ("Vector hand-off", "Once the design is approved, export SVG or EPS for the printer and keep a PNG for screens. The same code value is preserved across formats, so a poster and a social thumbnail resolve to the same destination.", "#e8590c"),
]
ART_TOOLS = [
    ("Art templates", "/templates.html", "🎨", "#7c3aed", "Start from a tested art layout and change the prompt, palette and logo instead of composing from an empty canvas."),
    ("Manual editor", "/qr-code.html", "🔗", "#2563eb", "Switch back to the plain editor when a campaign needs a strictly monochrome code for small print."),
    ("Custom QR code", "/custom-qr-code.html", "🎯", "#005eff", "Use precise hex values, module shapes and quiet-zone controls when a brand kit has hard rules."),
]

art_body = f"""
<section class="hero">
  <div class="container hero-inner">
    <div class="hero-visual">
      <div class="hero-copy">
        <span class="badge badge-primary">AI mode</span>
        <h1>Generate Artistic QR Codes from a Text Prompt</h1>
        <p class="lead">Describe the artwork you want and QR Code Art renders a QR code whose data regions stay machine-readable while the surrounding design follows your prompt. This is the mode no major competitor offers.</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="#editor">Start generating</a>
          <a class="btn btn-outline btn-lg" href="/templates.html">See art templates</a>
        </div>
        <div class="stat-row">
          <div><div class="stat-num">1200+</div><div class="stat-label">Art templates</div></div>
          <div><div class="stat-num">+30%</div><div class="stat-label">Average scan uplift</div></div>
          <div><div class="stat-num">5</div><div class="stat-label">Style families</div></div>
        </div>
      </div>
      <img src="assets/img/artist-customizing-qr-code-design-tools.webp" alt="Artist customizing QR code designs with QR Code AI" width="640" height="480" loading="lazy">
    </div>
  </div>
</section>

{logo_strip()}

<section class="section" id="editor">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">AI art generator</span>
      <h2>Write a prompt, get a scannable artwork</h2>
      <p class="lead">Pick a content type, write your prompt, and the art mode builds a decorative background around a guaranteed-readable QR core. You can still adjust colors, logo and export format afterwards.</p>
    </div>

    <div class="grid grid-2" style="margin-bottom:24px">
      <div class="panel">
        <div class="field">
          <label class="field-label" for="artPrompt">Describe your design</label>
          <textarea class="textarea" id="artPrompt" placeholder="A neon cyberpunk city skyline at night with glowing windows, deep purple and cyan palette…">A neon cyberpunk city skyline at night with glowing windows, deep purple and cyan palette</textarea>
          <p class="field-hint">Mention subject, mood and palette. Longer, more specific prompts give better results.</p>
        </div>
        <div class="field">
          <label class="field-label" for="artStyle">Style family</label>
          <select class="select" id="artStyle">
            <option>Neon cyberpunk</option>
            <option>Watercolour pastel</option>
            <option>Flat vector</option>
            <option>Photographic bokeh</option>
            <option>Japanese wave pattern</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label" for="artIntensity">Decoration intensity</label>
          <div class="range-row">
            <input type="range" class="range" id="artIntensity" min="10" max="70" value="38">
            <span class="range-val">38%</span>
          </div>
          <p class="field-hint">Higher intensity fills more of the canvas. Keep it under 60% to protect scannability.</p>
        </div>
        <div class="action-row">
          <button type="button" class="btn btn-primary" id="artGenerate">Generate artwork</button>
          <a class="btn btn-outline" href="/qr-code.html">Use the manual editor</a>
        </div>
        <div class="dropzone" id="imageModeZone" style="margin-top:16px">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
          <span class="dz-title">Image QR mode — upload a photo or logo</span>
          <span class="dz-sub">PNG / JPG / WebP up to 4 MB</span>
        </div>
      </div>

      <div class="stack">
        <div class="preview-stage">
          <div class="preview-canvas-wrap" style="background:transparent">
            <canvas id="artCanvas" width="512" height="512" aria-label="AI art QR code preview" role="img"></canvas>
          </div>
        </div>
        <div class="panel">
          <p class="field-hint">Art mode draws a decorative background from your prompt and composites a real QR core on top, entirely in your browser. Nothing is uploaded.</p>
          <div class="download-row" style="margin-top:12px;padding-top:0;border:none">
            <button type="button" class="btn btn-primary btn-sm" id="artDownload">Download PNG</button>
            <button type="button" class="btn btn-ghost btn-sm" id="artReset">New variation</button>
          </div>
        </div>
      </div>
    </div>

    {tool_cards(ART_TOOLS)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Art mode internals</span>
      <h2>How the generator keeps a prompt-driven design readable</h2>
      <p>Prompt, style family and decoration intensity are the only inputs that change the artwork. The code itself is built by the same engine used in the plain editor.</p>
    </div>
    {benefit_grid(ART_BENEFITS)}
  </div>
</section>

{cta_band("Turn a description into a scannable poster", "Write one prompt, test the result with a phone camera, then export the vector file for print.")}
"""

page("qr-code-art.html",
     "AI QR Code Art Generator · QR Code AI",
     "Generate artistic QR codes from a text prompt. AI-powered designs that stay machine-readable, plus image QR mode for photos and logos.",
     "/qr-code-art.html", art_body, "/qr-code.html",
     ORG_LD + """<script src="assets/js/qr-core.js"></script>
<script src="assets/js/qr-art.js"></script>""")

# ============================================================ 5. TEMPLATES
TEMPLATE_SETS = [
    ("Restaurant menu", "🍽️", "#e8590c", "menu"),
    ("WiFi hotspot blue", "📶", "#1864ab", "wifi"),
    ("Spotify playlist", "🟢", "#1db954", "spotify"),
    ("Facebook page blue", "👍", "#1877f2", "facebook"),
    ("YouTube video red", "▶️", "#ff0033", "youtube"),
    ("Instagram gradient", "📷", "#e1306c", "instagram"),
    ("Digital business card", "📇", "#5f3dc4", "vcard"),
    ("Event registration", "📅", "#f03e3e", "event"),
    ("PDF brochure", "📄", "#c92a2a", "pdf"),
    ("WhatsApp contact", "💬", "#25d366", "whatsapp"),
    ("Google Maps location", "🗺️", "#34a853", "mapsQuery"),
    ("TikTok profile", "🎵", "#010101", "tiktok"),
]

tpl_cards = []
for name, icon, color, tid in TEMPLATE_SETS:
    tpl_cards.append(
        f'<a class="template-card" href="/qr-code.html?type={tid}" data-cat="{tid}">'
        f'<span class="template-thumb"><span class="type-thumb" style="background:{color};width:64px;height:64px;font-size:26px">{icon}</span></span>'
        f'<span class="template-meta"><span class="tt">{esc(name)}</span>'
        f'<span class="td">Fully editable template</span></span></a>'
    )

templates_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Template library</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Explore QR Code Examples</h1>
      <p class="lead">Pick from our diverse libraries of Custom QR Code and QR Code Art templates. Each sample is fully editable: add your logo, change the background, customize colors, or choose a custom shape.</p>
    </div>

    <div class="flex gap-2 flex-wrap" data-filter-group="#templateGrid" style="justify-content:center;margin-bottom:26px">
      <button type="button" class="type-tab is-active" data-filter="all">All</button>
      <button type="button" class="type-tab" data-filter="url">Marketing</button>
      <button type="button" class="type-tab" data-filter="wifi">Connectivity</button>
      <button type="button" class="type-tab" data-filter="vcard">Contact</button>
      <button type="button" class="type-tab" data-filter="pdf">Documents</button>
      <button type="button" class="type-tab" data-filter="menu">Business</button>
    </div>

    <div class="grid grid-4" id="templateGrid">{''.join(tpl_cards)}</div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">What every template includes</span>
      <h2>Transform Your QR Codes with Custom Designs</h2>
    </div>
    {benefit_grid([
        ("Pre-set color palettes", "Each template ships with tested foreground and background pairs that keep contrast above the scannable threshold.", "#005eff"),
        ("Layout guides", "Templates keep the logo inside the safe area so scanners still resolve the code at print sizes.", "#6b4fd1"),
        ("One-click remixing", "Change the content type without losing the visual design — swap a menu template to a WiFi template in one click.", "#0ca678"),
        ("Export presets", "Each template knows whether it needs a raster or vector export, and sets the recommended pixel size.", "#e8590c"),
    ])}
  </div>
</section>

{cta_band("Transform Your QR Codes with Custom Designs", "Choose a template, swap in your content, and download print-ready files.")}
"""

page("templates.html",
     "Free QR Code Templates & Examples · QR Code AI",
     "Browse free, fully editable QR code templates for menus, WiFi, vCards, social profiles, PDFs and events. Custom colors, logos and shapes included.",
     "/templates.html", templates_body, "/templates.html", ORG_LD)

# ============================================================ 6. FEATURES
# Page-specific capability data. These lists exist only on /features so the
# body is not a copy of the home page's feature grid, tool grid and FAQ.
FEATURE_DETAIL = [
    ("Generation without an account", "A static code is drawn in the browser from the payload you type, so the first export costs nothing and leaves no account behind. The generator keeps the content type, error level and style in the URL state while you work, which makes it easy to reproduce a test code later.", "#10a36c"),
    ("Art mode as a first-class editor", "The art tab paints a decorative field around a protected data core. A prompt describes the subject and palette, while the intensity control decides how much of the canvas the artwork may occupy. The QR modules themselves are never replaced by decoration.", "#9318ff"),
    ("Static and dynamic routes", "A static symbol stores the destination inside the pattern and cannot be changed after printing. A dynamic symbol stores a short redirect, which lets you change the target, pause a campaign or split traffic between two destinations after the physical piece has shipped.", "#6b4fd1"),
    ("Brand controls that survive export", "Foreground, background, module shape, finder shape and quiet zone are applied before any file is written. SVG and EPS keep those choices as vectors, and PNG is rendered at 512 or 1024 pixels so a printer can scale without interpolation blur.", "#e1306c"),
    ("Scan reporting in aggregate", "Dynamic codes report device class, country, hour and campaign parameters. Reports are aggregated rather than tied to a person, and the bot filter removes automated previews so a posted link does not inflate a campaign by itself.", "#0ca678"),
    ("Sixty content types", "The type picker covers links, WiFi, vCard and MeCard, email, SMS, phone, location, events, documents, payments and the major social platforms. Each type validates its own fields, so a payment address is not accepted where a phone number belongs.", "#0891b2"),
    ("Automation and bulk work", "The API applies templates and style presets to many codes in one job, with credits deducted per generated asset. Teams use it to produce shelf labels or event badges from a spreadsheet without opening the editor for every row.", "#f59f00"),
    ("Deliberate security defaults", "Destinations are checked before a dynamic route is published, and scan analytics carry no personal identifiers. A printed code can still be faked by anyone who sticks a new symbol over it, so the platform treats the physical placement as part of the security story.", "#0ca678"),
]
FEATURE_TOOLS = [
    ("Routing rules", "/contextual-routing.html", "🎯", "#f76707", "One code can open different destinations by device, language or campaign. The rule lives on the short link, not in the printed pattern."),
    ("App download link", "/app-download-link.html", "📲", "#0a66c2", "A single printed address sends iOS visitors to the App Store, Android visitors to Play and everyone else to a web page."),
    ("Custom domain", "/custom-domain-name.html", "🌐", "#5f3dc4", "Serve short links from a domain you control so the brand is visible in the address bar and a platform change does not break print."),
    ("UTM builder", "/utm-builder.html", "🏷️", "#0ca678", "Attach source, medium, campaign, term and content to a destination before folding it into a code for GA4 reporting."),
    ("Team workspaces", "/team-workspaces.html", "👥", "#c2255c", "Keep brand presets in one shared library and give designers, marketers and agencies only the roles they need."),
    ("Scan analytics", "/tracking.html", "📈", "#0ca678", "Compare placements by scans over time, device mix and geography, then retire the codes that never earn a scan."),
]
FEATURE_FAQ = [
    ("Which parts of the platform are free?",
     "Static generation, the content picker and the basic style controls work without an account. An account is needed to save assets, use a dynamic redirect, open analytics or share a workspace. Vector export is not paywalled."),
    ("What does the seven-day trial actually cover?",
     "It begins when the first dynamic code or smart link is created in a scope. Static codes do not start it. After seven days the dynamic destinations in that scope stop resolving until a plan is active; the printed symbols themselves do not change."),
    ("Can one printed code run several campaigns?",
     "Yes, if it points at a short link you control. Change the target between campaigns, or add routing rules that pick a destination from the device and campaign parameters. A static code cannot do this."),
    ("How does a logo affect readability?",
     "A logo covers modules, so raise error correction to H and keep the overlay around a fifth of the code width. The preview shows the remaining quiet zone; if the border is tight, increase the margin before exporting."),
    ("Do you store who scanned a code?",
     "No. Reports contain device class, approximate location, time and referrer in aggregate. There is no name or contact detail attached to an individual scan, which keeps the analytics usable without profiling visitors."),
    ("What is the difference between art mode and image mode?",
     "Art mode draws a decorative field from a text prompt around a protected QR core. Image mode composites a supplied photo or logo into the design. Both keep the machine-readable pattern, but the creative input is different."),
    ("Can a team keep a consistent look?",
     "Yes. Save colors, module shapes and logo rules in a workspace preset, then apply the preset to each new code. That removes the usual drift where every campaign gets a slightly different shade of the brand color."),
    ("What happens if a destination is taken down?",
     "A static code keeps pointing at a dead page. A dynamic code can be paused or repointed from the dashboard, so a printed code on a shelf or a vehicle does not have to be replaced when a campaign ends."),
]

features_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Platform capabilities</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Built to scale</h1>
      <p class="lead">QR Code AI's infrastructure processes hundreds of millions of QR codes and scans monthly, scaling with businesses of every size across 150+ countries.</p>
    </div>
    {counters([(60, "+", "Content types"), (1200, "+", "AI art templates"), (30, "%", "Scan uplift"), (150, "+", "Countries")])}
  </div>
</section>

{logo_strip()}

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Feature breakdown</span>
      <h2>Why QR Code AI Beats Adobe, Canva, QRCode Monkey, and QR Tiger</h2>
      <p>QR Code AI is the only major free QR code generator with AI Art built in: Combine AI-powered designs, 50+ customization parameters, dynamic QR codes, scan intelligence, and 60 content types from WiFi to PDF.</p>
    </div>
    {benefit_grid(FEATURE_DETAIL)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Workflow</span>
      <h2>From one printed code to a measured campaign</h2>
      <p>A code only does useful work when the destination, the route and the report agree. These tools sit between the generator and the analytics view.</p>
    </div>
    {tool_cards(FEATURE_TOOLS)}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Questions about running features in production</h2>
    </div>
    {faq_block(FEATURE_FAQ)}
  </div>
</section>

{cta_band("Start with one code, then scale the workflow", "Generate a static code for free, add a dynamic route only when you need to change it after print.")}
"""

page("features.html",
     "Features · QR Code AI",
     "Explore QR Code AI features: AI art, 60 content types, dynamic QR codes, custom branding, scan analytics, security and bulk API generation.",
     "/features.html", features_body, "/features.html", ORG_LD)

# ============================================================ 7. PRICING
def price_card(name, price, note, features, featured=False, badge=""):
    lis = "".join(f"<li>{BULLET}<span>{esc(f)}</span></li>" for f in features)
    cls = "price-card is-featured" if featured else "price-card"
    b = f'<span class="price-badge">{esc(badge)}</span>' if badge else ""
    return f"""<div class="{cls}">{b}
  <h3>{esc(name)}</h3>
  <div class="price-amount">{esc(price)}</div>
  <p class="price-note">{esc(note)}</p>
  <ul>{lis}</ul>
  <a class="btn {'btn-brand' if featured else 'btn-outline'} btn-block" href="/qr-code.html">{'Start free trial' if featured else 'Get started'}</a>
</div>"""

pricing_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Pricing</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Free to use, priced per plan</h1>
      <p class="lead">Static QR codes are free forever with no account. A seven-day trial starts the moment you create your first dynamic QR code or smart link, and the paid plans add unlimited generation, scan analytics and team workspaces.</p>
    </div>

    <div class="price-grid">
      {price_card("Monthly", "$14.99", "per month · first month 67% off", [
          "Unlimited AI generations",
          "Unlimited QR codes, smart links and barcodes",
          "Unlimited scans and clicks",
          "Custom domains and short URLs",
          "Priority VIP support",
          "Cancel anytime",
      ])}
      {price_card("Yearly", "$89.99", "per year · $7.50 / month · save 50%", [
          "Everything in Monthly",
          "Unlimited AI generations",
          "Unlimited QR codes, smart links and barcodes",
          "Unlimited scans and clicks",
          "Custom domains and short URLs",
          "Priority VIP support",
          "Cancel anytime",
      ], featured=True, badge="Save 50%")}
      {price_card("Lifetime", "$89.99", "one-time payment · no subscription", [
          "Everything in Yearly",
          "One payment, no renewal",
          "Unlimited AI generations",
          "Unlimited QR codes, smart links and barcodes",
          "Unlimited scans and clicks",
          "Custom domains and short URLs",
          "Priority VIP support",
      ], badge="Same price as yearly")}
    </div>

    <div class="section-head center" style="margin-top:44px">
      <span class="eyebrow">Free tier</span>
      <h2>What you get without paying</h2>
    </div>
    <div class="compare-wrap">
      <table class="compare">
        <thead><tr><th>Resource</th><th>Free allowance</th></tr></thead>
        <tbody>
          <tr><td>QR codes</td><td>3</td></tr>
          <tr><td>Smart links</td><td>3</td></tr>
          <tr><td>Barcodes</td><td>3</td></tr>
          <tr><td>AI credits</td><td>5 (one-time)</td></tr>
          <tr><td>Non-premium workspaces</td><td>2</td></tr>
          <tr><td>Trial length</td><td>7 days from the first dynamic code or smart link</td></tr>
        </tbody>
      </table>
    </div>
    <p class="field-hint" style="text-align:center;margin-top:14px">A static QR code never expires — the trial applies to dynamic codes and smart links, which stop delivering after seven days unless the scope is on a paid plan.</p>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">API</span>
      <h2>Bulk generation credits</h2>
      <p class="lead" style="max-width:64ch;margin-left:auto;margin-right:auto">Credits are prepaid at a flat $0.01 each. One AI art QR code costs 12 credits, an image QR code 7, and a custom QR code 2.</p>
    </div>
    <div class="compare-wrap">
      <table class="compare">
        <thead><tr><th>Pack</th><th>Credits</th><th>Price</th><th>Per credit</th></tr></thead>
        <tbody>
          <tr><td>Starter</td><td>6,000</td><td>$60</td><td>$0.01</td></tr>
          <tr><td>Growth</td><td>12,000</td><td>$120</td><td>$0.01</td></tr>
          <tr><td>Scale</td><td>24,000</td><td>$240</td><td>$0.01</td></tr>
          <tr><td>Business</td><td>60,000</td><td>$600</td><td>$0.01</td></tr>
          <tr><td>Enterprise</td><td>120,000</td><td>$1,200</td><td>$0.01</td></tr>
        </tbody>
      </table>
    </div>
    <p class="field-hint" style="text-align:center;margin-top:14px">Enterprise API and white-label arrangements are quoted on request.</p>
  </div>
</section>

<section class="section">
  <div class="container container-narrow">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Frequently asked questions about plans</h2>
    </div>
    {faq_block([
        ("Do I need a credit card to start?", "No. The free allowance works with no card and no account for static codes. The seven-day trial on dynamic codes and smart links needs no card either."),
        ("What exactly does the seven-day trial cover?", "It starts when you create your first dynamic QR code or smart link. Creating a static code does not start it. After seven days, the dynamic destinations in that scope stop being served unless a paid plan is active."),
        ("Can I export vector files on the free plan?", "Yes. SVG and EPS exports cost nothing to produce, so they are available on every plan."),
        ("What counts as a dynamic QR code?", "A dynamic code stores a short redirect that is resolved at scan time. That lets the destination change, be paused, or be attributed to a campaign after the code is printed."),
        ("How is the yearly discount calculated?", "The yearly plan is $89.99 against $179.88 for twelve months of the monthly plan, which is a 50% saving. The lifetime plan costs the same as one year and covers everything for a single payment."),
        ("How does scan analytics handle privacy?", "Analytics are aggregated and anonymised: location, device class, time, referrer and UTM parameters. No personal identifiers are collected about the people scanning your codes."),
        ("Can I get a refund?", "Purchases are non-refundable except where consumer protection law requires otherwise. Customers in the EU and EEA can withdraw within 14 days of the contract without giving a reason."),
    ])}
  </div>
</section>

{cta_band("Create Your Custom QR Code with AI Art", "Start on the free tier — design, download and track your first branded QR code in under a minute.")}
"""

page("pricing.html",
     "Pricing · QR Code AI",
     "QR Code AI pricing: 3 free QR codes and 5 AI credits to start. Paid plans run $14.99 monthly or $89.99 yearly, with unlimited scans and analytics.",
     "/pricing.html", pricing_body, "/pricing.html", ORG_LD)

# ============================================================ 8. BARCODE GENERATOR
BARCODE_FORMAT_NOTES = [
    ("Code 128", "Full ASCII", "Logistics labels and internal cartons", "Count the characters before choosing a label size; dense values need a wider symbol."),
    ("Code 39", "Alphanumeric and self-checking", "Inventory tags and library labels", "Use it where a scanner must accept a long-lived, forgiving format."),
    ("EAN-13", "Thirteen digits with a check digit", "Retail products outside North America", "The number must come from GS1; the generator only encodes it."),
    ("EAN-8", "Eight digits with a check digit", "Small retail packs", "Pick it when a thirteen-digit symbol would not fit the pack."),
    ("UPC-A", "Twelve digits with a check digit", "North American retail", "Keep the quiet zone clear or a till scanner may miss the first digit."),
    ("UPC-E", "Eight printed digits", "Compact retail packaging", "It represents a zero-suppressed UPC-A value, so keep the original number on file."),
    ("ITF-14", "Numeric only, wide and narrow bars", "Cases and pallets", "It is read by fixed industrial scanners rather than phone cameras."),
    ("ISBN", "Book number with a final check character", "Printed books and catalogues", "An ISBN-10 ends in modulo-11; an ISBN-13 is an EAN-13 with a 978 or 979 prefix."),
    ("GS1-128", "Application identifiers", "Healthcare and shipment labels", "Each AI prefixes a field, so the same bar can carry a batch, date and serial."),
    ("Data Matrix", "Two-dimensional with Reed-Solomon correction", "Small parts and laboratory samples", "Use a fixed scanner; phone cameras are not the intended reader."),
]


def barcode_format_table():
    rows = "".join(
        f'<tr><th scope="row">{esc(name)}</th><td>{esc(charset)}</td>'
        f'<td>{esc(use)}</td><td>{esc(note)}</td></tr>'
        for name, charset, use, note in BARCODE_FORMAT_NOTES)
    return f"""<div class="compare-wrap"><table class="compare">
  <thead><tr><th>Symbology</th><th>Character rules</th><th>Typical placement</th><th>Getting it right</th></tr></thead>
  <tbody>{rows}</tbody>
</table></div>"""


barcode_body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head center">
      <span class="eyebrow">Barcode generator</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Barcode Generator</h1>
      <p class="lead">Create linear and stacked barcodes alongside your QR codes. The same editor handles Code 128, Code 39, EAN-13, UPC-A, ITF-14, ISBN, GS1-128 and Data Matrix.</p>
    </div>
    {editor_block("barcode128", "Generate a barcode", "Barcode payloads are encoded with the same engine as QR codes; the symbology note explains what each format expects.")}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Symbologies</span>
      <h2>Supported barcode formats</h2>
      <p>Each symbology has its own character set and check-digit rule. Enter the payload exactly as the format expects.</p>
    </div>
    <div class="grid grid-3">
      <div class="card"><h3>Code 128</h3><p>Full ASCII, widely used in logistics and retail. Supports all 128 code points with modulo-103 check.</p></div>
      <div class="card"><h3>Code 39</h3><p>Alphanumeric only, self-checking. A long-standing standard for labels and inventory.</p></div>
      <div class="card"><h3>EAN-13</h3><p>13 digits including the trailing check digit. The retail standard for products in Europe.</p></div>
      <div class="card"><h3>EAN-8</h3><p>8 digits including check digit. Used on smaller retail packaging.</p></div>
      <div class="card"><h3>UPC-A</h3><p>12 digits including check digit. The North American retail counterpart to EAN-13.</p></div>
      <div class="card"><h3>UPC-E</h3><p>Compressed 8-digit form of UPC-A for small products.</p></div>
      <div class="card"><h3>ITF-14</h3><p>Numeric-only industrial format for case and pallet labelling.</p></div>
      <div class="card"><h3>ISBN</h3><p>Book identifiers. The final character is an ISBN-10 modulo-11 check digit.</p></div>
      <div class="card"><h3>GS1-128</h3><p>Application identifiers (AI) prefixed to trade data, the healthcare and logistics standard.</p></div>
      <div class="card"><h3>Data Matrix</h3><p>2D stacked symbology with built-in Reed-Solomon ECC, used on small parts and medical devices.</p></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Format reference</span>
      <h2>Which barcode should be printed on the label?</h2>
      <p>The choice is decided by the scanner and by how many characters the value has, not by the design of the label. This table collects the rules the editor applies to each format.</p>
    </div>
    {barcode_format_table()}
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="tprose">
      <h2>When a QR code is the better answer</h2>
      <p>A barcode carries a short value to a fixed reader; a QR code carries a link or a structured payload to a phone. If a customer is the person holding the scanner, use the <a href="/qr-code-generator/">QR code generator index</a> instead. If a warehouse reader is doing the work, stay with one of the ten formats above.</p>
    </div>
  </div>
</section>
"""

page("barcode-generator/editor.html",
     "Barcode Generator: Code 128, EAN-13, Data Matrix · QR Code AI",
     "Generate Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, ISBN, GS1-128 and Data Matrix barcodes online for free.",
     "/barcode-generator/editor.html", barcode_body, "/barcode-generator/editor.html", ORG_LD)

# ============================================================ 9. TOOL PAGES (shared shell)
def tool_page(filename, title, desc, path, current, hero_title, hero_text, ctas, blocks,
              faqs, extra_blocks=""):
    body = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head" style="margin-bottom:26px">
      <span class="eyebrow">Platform tool</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">{esc(hero_title)}</h1>
      <p class="lead">{esc(hero_text)}</p>
      <div class="hero-cta">{ctas}</div>
    </div>
    {blocks}
  </div>
</section>
{extra_blocks}
"""
    if faqs:
        body += f"""
<section class="section">
  <div class="container container-narrow">
    <div class="section-head center">
      <span class="eyebrow">Support</span>
      <h2>Frequently Asked Questions</h2>
    </div>
    {faq_block(faqs)}
  </div>
</section>
"""
    body += cta_band()
    page(filename, title, desc, path, body, current, ORG_LD)


def utm_calculator():
    return f"""<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="uUrl">Destination URL</label>
      <input class="input" id="uUrl" type="url" placeholder="https://example.com/landing" value="https://example.com/landing">
      <p class="field-error">Enter a valid URL.</p>
    </div>
    <div class="row">
      <div class="field">
        <label class="field-label" for="uSource">utm_source</label>
        <input class="input" id="uSource" placeholder="newsletter">
      </div>
      <div class="field">
        <label class="field-label" for="uMedium">utm_medium</label>
        <input class="input" id="uMedium" placeholder="email">
      </div>
    </div>
    <div class="field">
      <label class="field-label" for="uCampaign">utm_campaign</label>
      <input class="input" id="uCampaign" placeholder="spring_launch">
    </div>
    <div class="row">
      <div class="field">
        <label class="field-label" for="uTerm">utm_term</label>
        <input class="input" id="uTerm" placeholder="running+shoes">
      </div>
      <div class="field">
        <label class="field-label" for="uContent">utm_content</label>
        <input class="input" id="uContent" placeholder="logolink_v2">
      </div>
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="uBuild">Build tagged URL</button>
      <button type="button" class="btn btn-outline" id="uQr">Turn into QR code</button>
      <button type="button" class="btn btn-ghost" id="uReset">Reset</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="uResult">Tagged URL</label>
      <input class="input" id="uResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row">
        <button type="button" class="btn btn-outline btn-sm" data-copy-target="uResult">Copy URL</button>
        <a class="btn btn-ghost btn-sm" href="https://ga-dev-tools.google/campaign-url-builder/" target="_blank" rel="noopener noreferrer">Open Google's builder</a>
      </div>
      <p class="field-hint">Empty parameters are dropped, so the output URL stays as short as possible.</p>
    </div>
    <div class="panel">
      <label class="field-label" for="uTable">Parameter reference</label>
      <div class="compare-wrap">
        <table class="compare" style="min-width:0">
          <thead><tr><th>Parameter</th><th>Purpose</th></tr></thead>
          <tbody>
            <tr><td>utm_source</td><td>Where the traffic originates (newsletter, qr_code…)</td></tr>
            <tr><td>utm_medium</td><td>The channel type (email, print, social)</td></tr>
            <tr><td>utm_campaign</td><td>Names the specific promotion</td></tr>
            <tr><td>utm_term</td><td>Paid keywords or audience segment</td></tr>
            <tr><td>utm_content</td><td>Distinguishes creative variations</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


tool_page(
    "utm-builder.html",
    "UTM Builder — Add Campaign Parameters to Any URL · QR Code AI",
    "Build UTM-tagged URLs with utm_source, utm_medium, utm_campaign, utm_term and utm_content, then convert them into trackable QR codes for GA4.",
    "/utm-builder.html", "/utm-builder.html",
    "UTM Builder for QR Campaigns",
    "Tag any destination with campaign parameters so scans from physical QR codes show up correctly in GA4. Build the URL here, then print the code.",
    '<a class="btn btn-primary btn-lg" href="#builder">Build a tagged URL</a>'
    '<a class="btn btn-outline btn-lg" href="/tracking.html">See scan analytics</a>',
    utm_calculator(),
    [("Which UTMs should a QR code carry?",
      "For print and packaging, set utm_source to qr_code and utm_medium to the placement type — sticker, packaging, business_card — then name the campaign. That keeps physical traffic separated from digital traffic in GA4."),
     ("Does a QR code break UTM parameters?",
      "No. The QR pattern encodes the full tagged URL, so the parameters arrive intact when the scanner resolves the code. Keep the payload under the capacity of your chosen error correction level."),
     ("Can I track scans without UTM parameters?",
      "Yes. Dynamic QR codes report scans server-side, so you get device, country and time data even for a static-looking code. UTMs remain the best way to connect those scans to your existing GA4 reports."),
    ])


def deep_link_builder():
    return """<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="dApp">Deep link URI (app users)</label>
      <input class="input" id="dApp" placeholder="myapp://open/campaign" value="myapp://open/campaign">
      <p class="field-error">Enter a URI scheme such as myapp://</p>
    </div>
    <div class="field">
      <label class="field-label" for="dWeb">Web fallback URL</label>
      <input class="input" id="dWeb" type="url" value="https://example.com/app/download">
    </div>
    <div class="field">
      <label class="field-label" for="dIos">iOS universal link (optional)</label>
      <input class="input" id="dIos" type="url" placeholder="https://example.com/app/open">
    </div>
    <div class="field">
      <label class="field-label" for="dAndroid">Android app link (optional)</label>
      <input class="input" id="dAndroid" type="url" placeholder="https://example.com/.well-known/assetlinks">
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="dBuild">Build deep link</button>
      <button type="button" class="btn btn-outline" id="dQr">Turn into QR code</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="dResult">Resolved link</label>
      <input class="input" id="dResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row"><button type="button" class="btn btn-outline btn-sm" data-copy-target="dResult">Copy link</button></div>
    </div>
    <div class="panel">
      <h3 style="font-size:16px;margin-bottom:10px">How routing resolves</h3>
      <ol style="font-size:14.5px;padding-left:20px">
        <li>Scanner opens the short link.</li>
        <li>Server inspects the user agent and installed-app headers.</li>
        <li>App installed → the deep link URI opens the native app.</li>
        <li>Not installed → the App Store / Play listing or the web fallback opens.</li>
      </ol>
      <p class="field-hint">Always point the fallback at a page that explains the app, not a 404.</p>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


tool_page(
    "deep-link-generator.html",
    "Deep Link Generator: App Links with Web Fallback · QR Code AI",
    "Build deep links that open your native app for installed users and fall back to a web page or app store listing for everyone else.",
    "/deep-link-generator.html", "/deep-link-generator.html",
    "Deep Link Generator",
    "Send app users straight into your native app while web visitors land on a fallback page. Supports custom URI schemes, universal links and app links.",
    '<a class="btn btn-primary btn-lg" href="#builder">Build a deep link</a>'
    '<a class="btn btn-outline btn-lg" href="/app-download-link.html">Compare with App Download Link</a>',
    deep_link_builder(),
    [("What is a deep link?",
      "A deep link is a URL that opens a specific screen inside a native app instead of the website. When the app is not installed, a well-built deep link falls back to a web page or the store listing."),
     ("URI scheme or universal link?",
      "Custom URI schemes such as myapp:// are simple but not verifiable, so iOS and Android may block them in some contexts. Universal links and Android App Links are HTTPS URLs verified through associated-domain files, which is the safer choice for public campaigns."),
     ("Do deep links count as scans?",
      "Yes. Because the QR code points at a short link rather than the destination itself, every resolution is recorded, so you can report scans by device, country and time just like any other dynamic code."),
    ])


def contextual_builder():
    return """<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="cDefault">Default destination</label>
      <input class="input" id="cDefault" type="url" value="https://example.com">
    </div>
    <div class="row">
      <div class="field">
        <label class="field-label" for="cAndroid">Android destination</label>
        <input class="input" id="cAndroid" placeholder="myapp://android">
      </div>
      <div class="field">
        <label class="field-label" for="cIos">iOS destination</label>
        <input class="input" id="cIos" placeholder="myapp://ios">
      </div>
    </div>
    <div class="field">
      <label class="field-label" for="cCampaign">Campaign tag (optional)</label>
      <input class="input" id="cCampaign" placeholder="summer_poster">
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="cBuild">Build routing link</button>
      <button type="button" class="btn btn-outline" id="cQr">Turn into QR code</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="cResult">Routing link</label>
      <input class="input" id="cResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row"><button type="button" class="btn btn-outline btn-sm" data-copy-target="cResult">Copy link</button></div>
    </div>
    <div class="panel">
      <h3 style="font-size:16px;margin-bottom:10px">Typical rules</h3>
      <ul style="font-size:14.5px">
        <li><strong>In-app installed</strong> → open the app screen directly.</li>
        <li><strong>iOS, not installed</strong> → App Store listing.</li>
        <li><strong>Android, not installed</strong> → Google Play listing.</li>
        <li><strong>Desktop or tablet</strong> → the default web page.</li>
      </ul>
      <p class="field-hint">Fallbacks are evaluated in order, so always set a default that works for every platform.</p>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


CONTEXT_EXTRA = """
<section class="section-alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Rule order</span>
      <h2>Which routing rule wins when two of them match?</h2>
      <p>A resolver can only choose one destination per scan. The order below is the one used when a code has more than one rule attached, and it is worth writing down before a campaign goes to print.</p>
    </div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Condition</th><th>What it checks</th><th>Result when it matches</th></tr></thead>
      <tbody>
        <tr><th scope="row">Campaign parameter</th><td>The UTM tag carried by the short link or by the placement that issued it.</td><td>The campaign landing page is selected first, even if a device rule would also match.</td></tr>
        <tr><th scope="row">Installed app</th><td>Whether the scanning phone can open the app's registered scheme.</td><td>The app route is chosen next, so an existing user skips the store entirely.</td></tr>
        <tr><th scope="row">Language</th><td>The browser locale sent with the request, when the page has a translated version.</td><td>The localized page is used for that visitor, while everyone else keeps the default.</td></tr>
        <tr><th scope="row">Device class</th><td>Phone, tablet or desktop, derived from the user agent.</td><td>Desktop scanners land on the web version; phones follow the mobile route.</td></tr>
        <tr><th scope="row">Default</th><td>No earlier condition matched, or the rule had to be disabled.</td><td>The fallback URL is served, so a printed code never ends at an empty screen.</td></tr>
      </tbody>
    </table></div>
  </div>
</section>
"""

tool_page(
    "contextual-routing.html",
    "Contextual Routing QR Code Generator · QR Code AI",
    "Route a single QR code to different destinations based on device, platform, app installation or campaign. Update routing rules without reprinting.",
    "/contextual-routing.html", "/contextual-routing.html",
    "Contextual Routing",
    "Route by platform, location, language or campaign. The same printed code can open different destinations depending on who scans it and when.",
    '<a class="btn btn-primary btn-lg" href="#builder">Configure routing</a>'
    '<a class="btn btn-outline btn-lg" href="/tracking.html">View scan analytics</a>',
    contextual_builder(),
    [("What is contextual routing?",
      "Contextual routing decides where a QR code should send a scanner based on context — their device, platform, installed app, language or the campaign the code belongs to — instead of sending everyone to one fixed URL."),
     ("Can I change routing after printing?",
      "Yes. The printed code only encodes a short link. Every rule behind that link can be edited later, so a poster printed last year can point at a new landing page today."),
     ("Does routing support A/B tests?",
      "Splitting traffic between variants is a matter of routing rules. Assign each variant a percentage and the resolver picks one per scan, which is enough to compare landing pages."),
    ], extra_blocks=CONTEXT_EXTRA)


def app_link_builder():
    return """<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="aIos">iOS App Store URL</label>
      <input class="input" id="aIos" type="url" placeholder="https://apps.apple.com/app/id123456789" value="https://apps.apple.com/app/id123456789">
    </div>
    <div class="field">
      <label class="field-label" for="aAndroid">Google Play URL</label>
      <input class="input" id="aAndroid" type="url" placeholder="https://play.google.com/store/apps/details?id=com.example" value="https://play.google.com/store/apps/details?id=com.example">
    </div>
    <div class="field">
      <label class="field-label" for="aWeb">Web fallback URL</label>
      <input class="input" id="aWeb" type="url" value="https://example.com/app">
    </div>
    <div class="field">
      <label class="field-label" for="aPlatform">Store preference</label>
      <select class="select" id="aPlatform">
        <option value="auto">Detect automatically</option>
        <option value="ios">Always iOS App Store</option>
        <option value="android">Always Google Play</option>
        <option value="web">Always web fallback</option>
      </select>
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="aBuild">Build app link</button>
      <button type="button" class="btn btn-outline" id="aQr">Turn into QR code</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="aResult">Smart link</label>
      <input class="input" id="aResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row"><button type="button" class="btn btn-outline btn-sm" data-copy-target="aResult">Copy link</button></div>
    </div>
    <div class="panel">
      <h3 style="font-size:16px;margin-bottom:10px">Best practice</h3>
      <ul style="font-size:14.5px">
        <li>Never send desktop scanners to the store — offer the web page instead.</li>
        <li>Keep the store listings localized for the markets you print in.</li>
        <li>Track installs per printed code so you know which placement drives downloads.</li>
      </ul>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


APP_LINK_EXTRA = """
<section class="section-alt">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Install playbook</span>
      <h2>What to decide before printing an app install code</h2>
      <p>A store link is easy to make and surprisingly easy to get wrong. These four checks come from the way people actually encounter a code on physical material rather than on a web page.</p>
    </div>
    <div class="compare-wrap"><table class="compare">
      <thead><tr><th>Decision</th><th>Question to settle</th><th>What happens if it is skipped</th></tr></thead>
      <tbody>
        <tr><th scope="row">Store region</th><td>Does the printed campaign run in more than one country, and does each have its own listing?</td><td>Visitors reach a listing that shows the wrong app or a region error, and the install is lost.</td></tr>
        <tr><th scope="row">Desktop fallback</th><td>Should a laptop scanner see a QR landing page with both store badges?</td><td>They are sent to a phone-only store and have to copy the address by hand.</td></tr>
        <tr><th scope="row">Install tracking</th><td>Which placement gets credit for each download: the poster, the receipt or the packaging?</td><td>The campaign appears to convert evenly across placements, so budget goes to the wrong one.</td></tr>
        <tr><th scope="row">Update path</th><td>Who can change the destination after a release, and how quickly?</td><td>A new build ships while printed material still points at an old listing.</td></tr>
      </tbody>
    </table></div>
  </div>
</section>
"""

tool_page(
    "app-download-link.html",
    "App Download QR Code Generator · QR Code AI",
    "Create one QR code that detects the device and routes users to the App Store, Google Play or your website. Built for app install campaigns.",
    "/app-download-link.html", "/app-download-link.html",
    "App Download Link",
    "One smart link that detects the device and routes iOS users to the App Store, Android users to Google Play, and everyone else to your website.",
    '<a class="btn btn-primary btn-lg" href="#builder">Build an app link</a>'
    '<a class="btn btn-outline btn-lg" href="/deep-link-generator.html">Compare deep links</a>',
    app_link_builder(),
    [("How does a smart app link work?",
      "The QR code encodes a short link. When someone scans it, the server checks their device and app installation, then forwards them to the App Store, Google Play or a web page — so a single printed code covers every platform."),
     ("Can I change the store after printing?",
      "Yes. Swap the destinations behind the short link whenever you ship a new build or open a new market. The printed code never changes."),
     ("Should the QR code point directly at a store?",
      "Direct links break for desktop scanners and for users in the wrong store region. A smart link always has a working fallback, which is why it converts better in print."),
    ], extra_blocks=APP_LINK_EXTRA)


def custom_domain_body():
    return """<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="cdDomain">Your domain</label>
      <input class="input" id="cdDomain" placeholder="go.yoursite.com" value="go.yoursite.com">
      <p class="field-hint">Add a CNAME record pointing to qr.example.com at your DNS provider.</p>
    </div>
    <div class="field">
      <label class="field-label" for="cdSlug">Preferred link prefix</label>
      <input class="input" id="cdSlug" placeholder="menu" value="menu">
    </div>
    <div class="field">
      <label class="field-label" for="cdDest">Destination URL</label>
      <input class="input" id="cdDest" type="url" value="https://example.com/menu">
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="cdBuild">Create branded link</button>
      <button type="button" class="btn btn-outline" id="cdQr">Turn into QR code</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="cdResult">Branded short link</label>
      <input class="input" id="cdResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row"><button type="button" class="btn btn-outline btn-sm" data-copy-target="cdResult">Copy link</button></div>
    </div>
    <div class="panel">
      <h3 style="font-size:16px;margin-bottom:10px">DNS records to add</h3>
      <div class="compare-wrap">
        <table class="compare" style="min-width:0">
          <thead><tr><th>Type</th><th>Name</th><th>Value</th></tr></thead>
          <tbody>
            <tr><td>CNAME</td><td>go</td><td>qr.example.com</td></tr>
            <tr><td>TXT</td><td>_qra-verify.go</td><td>qra-verify=8f2c41ab</td></tr>
          </tbody>
        </table>
      </div>
      <p class="field-hint">Verification can take up to 24 hours to propagate after you add the records.</p>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


tool_page(
    "custom-domain-name.html",
    "Custom Domain for QR Code Short Links · QR Code AI",
    "Replace generic short link domains with links on your own domain so every QR scan reinforces your brand. Includes DNS setup instructions.",
    "/custom-domain-name.html", "/custom-domain-name.html",
    "Custom Domain for Short Links",
    "Replace qr.example.com short links with links on your own domain so every scan reinforces your brand and the destination stays yours.",
    '<a class="btn btn-primary btn-lg" href="#builder">Set up a domain</a>'
    '<a class="btn btn-outline btn-lg" href="/url-shortener.html">Short link basics</a>',
    custom_domain_body(),
    [("Why use a custom domain for QR codes?",
      "A generic short link domain tells the scanner nothing about your brand. Hosting the link on your own domain keeps the credibility, the cookies and the analytics with you, and looks intentional on packaging and signage."),
     ("How long does domain verification take?",
      "Add a CNAME and a TXT verification record at your DNS provider. Most setups verify within minutes, but allow up to 24 hours for full propagation before testing scans."),
     ("Can I keep using existing printed codes?",
      "Yes. Point your current short domain at the new one, or leave the old links live and redirect them — both keep previously printed material working."),
    ])


def team_body():
    seats = [
        ("Owner", "Full access, billing, domain and workspace deletion.", "#005eff"),
        ("Admin", "Manage members, brand presets and template library.", "#6b4fd1"),
        ("Designer", "Create and edit codes and templates. Cannot change billing.", "#0ca678"),
        ("Analyst", "Read-only access to scan analytics and exports.", "#e8590c"),
        ("Viewer", "Preview shared templates and download approved assets.", "#6b7280"),
    ]
    rows = "".join(
        f'<tr><td>{esc(r)}</td><td>{esc(d)}</td></tr>' for r, d, _ in seats
    )
    return f"""<div class="grid grid-2">
  <div class="panel">
    <h3 style="font-size:18px;margin-bottom:12px">Invite your team</h3>
    <form data-demo-form="Invites queued — this is a local demo, nothing was sent.">
      <div class="field">
        <label class="field-label" for="tEmail">Teammate email</label>
        <input class="input" id="tEmail" type="email" placeholder="teammate@company.com" required>
        <p class="field-error">Enter a valid email address.</p>
      </div>
      <div class="field">
        <label class="field-label" for="tRole">Role</label>
        <select class="select" id="tRole">
          <option>Admin</option><option>Designer</option><option>Analyst</option><option>Viewer</option>
        </select>
      </div>
      <button class="btn btn-primary btn-block" type="submit">Send invitation</button>
      <p class="field-hint" style="margin-top:10px">Demo form — no email is actually sent.</p>
    </form>
  </div>
  <div class="stack">
    <div class="panel">
      <h3 style="font-size:18px;margin-bottom:12px">Brand presets</h3>
      <p class="field-hint" style="margin-bottom:14px">Lock the palette and logo so every designer produces on-brand codes without asking.</p>
      <div class="row">
        <div class="field">
          <label class="field-label" for="tFg">Locked foreground</label>
          <input type="color" class="color-swatch-input" id="tFg" value="#005eff" style="width:100%;height:42px">
        </div>
        <div class="field">
          <label class="field-label" for="tBg">Locked background</label>
          <input type="color" class="color-swatch-input" id="tBg" value="#ffffff" style="width:100%;height:42px">
        </div>
      </div>
      <div class="switch-row">
        <span class="switch-label">Require approval before download<small>Designers submit, admins publish</small></span>
        <button type="button" class="switch" role="switch" aria-checked="false" aria-label="Require approval"></button>
      </div>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" id="tSave">Save brand preset</button>
    </div>
    <div class="panel">
      <h3 style="font-size:17px;margin-bottom:10px">Roles and permissions</h3>
      <div class="compare-wrap">
        <table class="compare" style="min-width:0">
          <thead><tr><th>Role</th><th>What they can do</th></tr></thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    </div>
  </div>
</div>"""


tool_page(
    "team-workspaces.html",
    "Team Workspaces for QR Code Campaigns · QR Code AI",
    "Share QR code template libraries, lock brand colors, and give designers, marketers and agencies separate roles in one team workspace.",
    "/team-workspaces.html", "/team-workspaces.html",
    "Team Workspaces",
    "Share template libraries, lock brand colors, and give designers, marketers and agencies separate roles in one workspace.",
    '<a class="btn btn-primary btn-lg" href="#workspace">Open workspace</a>'
    '<a class="btn btn-outline btn-lg" href="/pricing.html">Compare plans</a>',
    team_body(),
    [("Do teammates need their own QR Code AI account?",
      "Yes. Each teammate signs in with the email you invite so you can assign a role and revoke access later. Seats are counted per active member, so remove people who leave rather than leaving them invited."),
     ("What does locking brand colors change?",
      "Locked presets restrict the palette and logo a designer can apply, which keeps codes on-brand across every team member's output. Designers still choose layout, but not the colors."),
     ("Can I keep approval required only for print files?",
      "Yes. Mark high-resolution or vector exports as approval-gated while letting the team download web-sized PNGs freely. That keeps the fast path fast and protects the assets you print."),
    ])


def shortener_body():
    return """<div class="grid grid-2">
  <div class="panel">
    <div class="field">
      <label class="field-label" for="sDest">Long destination URL</label>
      <input class="input" id="sDest" type="url" value="https://example.com/a/very/long/product/page?with=many&parameters=here">
      <p class="field-error">Enter a valid URL beginning with http:// or https://</p>
    </div>
    <div class="field">
      <label class="field-label" for="sSlug">Custom slug (optional)</label>
      <input class="input" id="sSlug" placeholder="auto-generated">
    </div>
    <div class="field">
      <label class="field-label" for="sTitle">Link title (optional)</label>
      <input class="input" id="sTitle" placeholder="Spring campaign">
    </div>
    <div class="action-row">
      <button type="button" class="btn btn-primary" id="sCreate">Create short link</button>
      <button type="button" class="btn btn-outline" id="sQr">Turn into QR code</button>
    </div>
  </div>
  <div class="stack">
    <div class="panel">
      <label class="field-label" for="sResult">Short link</label>
      <input class="input" id="sResult" readonly style="font-family:var(--f-mono);font-size:13.5px">
      <div class="action-row"><button type="button" class="btn btn-outline btn-sm" data-copy-target="sResult">Copy link</button></div>
    </div>
    <div class="panel">
      <h3 style="font-size:17px;margin-bottom:10px">Why short links for QR codes</h3>
      <ul style="font-size:14.5px">
        <li>A short pattern scans faster because it has fewer modules.</li>
        <li>You can change the destination after the code is printed.</li>
        <li>Every scan is recorded, so the code becomes measurable.</li>
        <li>You can pause a compromised link without reprinting.</li>
      </ul>
      <p class="field-hint">Links are built locally in your browser — nothing is registered on a server.</p>
    </div>
  </div>
</div>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/tools.js"></script>"""


tool_page(
    "url-shortener.html",
    "Free URL Shortener for QR Codes · QR Code AI",
    "Shorten long URLs for QR codes with custom slugs, editable destinations and scan tracking. Export the short link as a QR code instantly.",
    "/url-shortener.html", "/url-shortener.html",
    "URL Shortener for QR Codes",
    "Shorten long URLs, choose a memorable slug, and keep the destination editable after the code is printed.",
    '<a class="btn btn-primary btn-lg" href="#builder">Shorten a URL</a>'
    '<a class="btn btn-outline btn-lg" href="/tracking.html">Track your scans</a>',
    shortener_body(),
    [("Why use a short link inside a QR code?",
      "A shorter payload means a denser, lower-contrast code with fewer modules to scan, which reads more reliably at a distance or on a curved surface. It also lets you retarget the destination later."),
     ("Can I change the destination after printing?",
      "Yes. The printed pattern points at the short link, not the final URL, so editing the link's destination updates every printed copy at once."),
     ("Are short links safe for payments?",
      "Use HTTPS, monitor for abuse reports, and never reuse a slug that has been reported. For payment flows, prefer a provider that shows the real domain in the preview to reassure users."),
    ])


def tracking_body():
    return """<div class="panel" data-analytics>
  <div class="flex align-center justify-between flex-wrap gap-3" style="margin-bottom:18px">
    <div>
      <h2 style="font-size:22px;margin-bottom:4px">Scan analytics</h2>
      <p style="font-size:14.5px;margin:0">Aggregated, anonymized events for every dynamic code.</p>
    </div>
    <div class="flex gap-2">
      <button type="button" class="btn btn-outline btn-sm" id="tRange7">7 days</button>
      <button type="button" class="btn btn-outline btn-sm" id="tRange30">30 days</button>
      <button type="button" class="btn btn-primary btn-sm" id="tExport">Export CSV</button>
    </div>
  </div>
  <div class="counter-grid" data-counter>
    <div class="counter"><div class="num"><span data-count-to="128940" data-suffix="">0</span></div><div class="lbl">Total scans</div></div>
    <div class="counter"><div class="num"><span data-count-to="3721" data-suffix="">0</span></div><div class="lbl">Unique codes</div></div>
    <div class="counter"><div class="num"><span data-count-to="18" data-suffix="">0</span></div><div class="lbl">Countries</div></div>
    <div class="counter"><div class="num"><span data-count-to="3.4" data-suffix="%">0</span></div><div class="lbl">Avg. click-through</div></div>
  </div>
  <hr class="divider">
  <div class="grid grid-2">
    <div>
      <h3 style="font-size:16px;margin-bottom:10px">Top countries</h3>
      <div class="compare-wrap">
        <table class="compare" style="min-width:0" id="tCountries">
          <thead><tr><th>Country</th><th>Scans</th></tr></thead>
          <tbody>
            <tr><td>United States</td><td>38,214</td></tr>
            <tr><td>France</td><td>21,880</td></tr>
            <tr><td>Germany</td><td>16,402</td></tr>
            <tr><td>Japan</td><td>12,955</td></tr>
            <tr><td>Brazil</td><td>9,731</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div>
      <h3 style="font-size:16px;margin-bottom:10px">Device split</h3>
      <div class="compare-wrap">
        <table class="compare" style="min-width:0">
          <thead><tr><th>Device</th><th>Share</th></tr></thead>
          <tbody>
            <tr><td>iPhone</td><td>54%</td></tr>
            <tr><td>Android phone</td><td>33%</td></tr>
            <tr><td>iPad / tablet</td><td>7%</td></tr>
            <tr><td>Desktop</td><td>6%</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
  <hr class="divider">
  <h3 style="font-size:16px;margin-bottom:8px">Live feed</h3>
  <div data-scan-feed>
    <div style="display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--border);font-size:13.5px"><span>Paris, FR</span><span class="muted">iPhone · 3s ago</span></div>
  </div>
  <p class="field-hint" style="margin-top:12px">All figures on this page are simulated for demonstration. The CSV button exports the table above.</p>
</div>"""


tool_page(
    "tracking.html",
    "QR Code Scan Analytics & Tracking · QR Code AI",
    "Track QR code scans by country, device, time and campaign. See live scan events, top regions and device splits, and export reports as CSV.",
    "/tracking.html", "/tracking.html",
    "QR Code Scan Analytics",
    "Aggregated, anonymized scan data by location, device, time and campaign — so you can prove which placement actually drives traffic.",
    '<a class="btn btn-primary btn-lg" href="#analytics">Open the dashboard</a>'
    '<a class="btn btn-outline btn-lg" href="/utm-builder.html">Tag your links</a>',
    tracking_body(),
    [("What data does QR Code AI collect from scans?",
      "QR Code AI collects non-personal, anonymized data from scans, including scan locations, device types, times of scans, and total scan counts. This data provides engagement insights without gathering personal identifiers."),
     ("Can I see who scans a QR code?",
      "No. The platform does not collect personal information about individual users, so it cannot identify a specific scanner. It reports aggregate data: scan locations, device types and times."),
     ("How is this different from a UTM link?",
      "A UTM link tells GA4 about the campaign parameters you set yourself. Scan analytics are recorded server-side by the QR platform, so they keep working even for codes that point to a URL without UTMs."),
    ])


def affiliate_body():
    return """<div class="grid grid-2">
  <div class="panel">
    <h3 style="font-size:18px;margin-bottom:12px">Apply to the program</h3>
    <form data-demo-form="Application received — this is a local demo, nothing was sent.">
      <div class="field">
        <label class="field-label" for="aName">Full name</label>
        <input class="input" id="aName" type="text" placeholder="Jane Doe" required>
        <p class="field-error">Please enter your name.</p>
      </div>
      <div class="field">
        <label class="field-label" for="aEmail">Email</label>
        <input class="input" id="aEmail" type="email" placeholder="you@example.com" required>
        <p class="field-error">Enter a valid email address.</p>
      </div>
      <div class="field">
        <label class="field-label" for="aSite">Website or audience size</label>
        <input class="input" id="aSite" type="text" placeholder="myblog.com · 25,000 subscribers">
      </div>
      <div class="field">
        <label class="field-label" for="aChannel">Primary channel</label>
        <select class="select" id="aChannel">
          <option>Newsletter</option><option>YouTube</option><option>Blog / SEO</option>
          <option>Social media</option><option>Podcast</option><option>Agency / consultancy</option>
        </select>
      </div>
      <button class="btn btn-primary btn-block" type="submit">Submit application</button>
      <p class="field-hint" style="margin-top:10px">Demo form — no application is actually submitted.</p>
    </form>
  </div>
  <div class="stack">
    <div class="compare-wrap">
      <table class="compare" style="min-width:0">
        <thead><tr><th>Tier</th><th>Commission</th><th>Cookie window</th></tr></thead>
        <tbody>
          <tr><td>Starter</td><td>20%</td><td>30 days</td></tr>
          <tr><td>Pro</td><td>30%</td><td>60 days</td></tr>
          <tr><td>Studio</td><td>40%</td><td>90 days</td></tr>
        </tbody>
      </table>
    </div>
    <div class="panel">
      <h3 style="font-size:17px;margin-bottom:10px">What affiliates get</h3>
      <ul style="font-size:14.5px">
        <li>Recurring commission on paid plans your audience converts to.</li>
        <li>Free Pro workspace for producing client QR campaigns.</li>
        <li>Priority support and early access to new art templates.</li>
        <li>Brand assets and pre-built promotional templates.</li>
      </ul>
      <p class="field-hint">Tiers and rates reflect the structure observed in October 2026 and may change.</p>
    </div>
  </div>
</div>"""


tool_page(
    "affiliate-program.html",
    "Affiliate Program — Earn with QR Code AI · QR Code AI",
    "Join the QR Code AI affiliate program: recurring commission, free Pro workspace, brand assets and priority support for creators and agencies.",
    "/affiliate-program.html", "/affiliate-program.html",
    "Affiliate Program",
    "Earn recurring commission by recommending QR Code AI, and get a free Pro workspace for producing client campaigns.",
    '<a class="btn btn-primary btn-lg" href="#apply">Apply now</a>'
    '<a class="btn btn-outline btn-lg" href="/pricing.html">See plans</a>',
    affiliate_body(),
    [("How much can I earn?",
      "Commission is a percentage of the subscription revenue your referrals generate, with the rate set by your tier. Because subscriptions renew, a single well-placed recommendation can pay out repeatedly."),
     ("Do I get a free workspace?",
      "Approved affiliates receive a Pro workspace at no cost, which is useful for producing QR campaigns for clients without paying for tooling out of pocket."),
     ("How do I track my referrals?",
      "Each affiliate receives a tracking link and a dashboard showing clicks, signups and conversions by tier, so you can see which placements actually earn."),
    ])


def contact_body():
    return """<div class="grid grid-2">
  <div class="panel">
    <h3 style="font-size:19px;margin-bottom:12px">Send us a message</h3>
    <form data-demo-form="Message queued — this is a local demo, nothing was sent.">
      <div class="row">
        <div class="field">
          <label class="field-label" for="cName">Name</label>
          <input class="input" id="cName" type="text" placeholder="Jane Doe" required>
          <p class="field-error">Please enter your name.</p>
        </div>
        <div class="field">
          <label class="field-label" for="cMail">Email</label>
          <input class="input" id="cMail" type="email" placeholder="you@example.com" required>
          <p class="field-error">Enter a valid email address.</p>
        </div>
      </div>
      <div class="field">
        <label class="field-label" for="cTopic">Topic</label>
        <select class="select" id="cTopic">
          <option>Product question</option><option>API and bulk generation</option>
          <option>Billing</option><option>Privacy and data</option>
          <option>Partnership</option><option>Report abuse</option>
        </select>
      </div>
      <div class="field">
        <label class="field-label" for="cMsg">Message</label>
        <textarea class="textarea" id="cMsg" placeholder="Tell us what you are building…" required></textarea>
        <p class="field-error">Please enter a message.</p>
      </div>
      <button class="btn btn-primary btn-block" type="submit">Send message</button>
      <p class="field-hint" style="margin-top:10px">Demo form — no message is actually transmitted.</p>
    </form>
  </div>
  <div class="stack">
    <div class="card">
      <h3>Response time</h3>
      <p>Most messages receive a reply within one business day. For security reports, use the abuse channel below so the response is prioritised.</p>
    </div>
    <div class="card">
      <h3>Security &amp; abuse</h3>
      <p>Found a QR code that redirects to a malicious destination? Report it and the code is reviewed within 24 hours.</p>
      <a class="btn btn-outline btn-sm" href="/legal/report-abuse.html" style="margin-top:12px">Report abuse</a>
    </div>
    <div class="card">
      <h3>Business enquiries</h3>
      <p>For API access, white-label requirements and volume licensing, mention it in the message and it will be routed to the partnerships team.</p>
    </div>
  </div>
</div>"""

contact_body_html = f"""
<section class="section-tight">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow">Contact</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Talk to the QR Code AI team</h1>
      <p class="lead">Questions about generation, pricing, APIs or privacy? Send a message and we will reply within one business day.</p>
    </div>
    {contact_body()}
  </div>
</section>
{cta_band("Ready to create your first code?", "No account needed — design, download and print in under a minute.")}
"""

page("contact.html",
     "Contact Us · QR Code AI",
     "Contact the QR Code AI team about product questions, API access, billing, privacy or abuse reports. Typical reply within one business day.",
     "/contact.html", contact_body_html, "/contact.html", ORG_LD)

print("\nDone.")
