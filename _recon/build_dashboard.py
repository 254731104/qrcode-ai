"""Builds dashboard.html — the workspace shell with all 9 modules.
Run: python build_dashboard.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE
from brand import brandify, resolve_head

sys.stdout.reconfigure(encoding="utf-8")

IC = {
    "qr": '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
    "link": '<path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/>',
    "barcode": '<path d="M3 5v14M6 5v14M10 5v10M13 5v14M17 5v10M20 5v14"/>',
    "sparkles": '<path d="M12 3l1.8 4.6L18.4 9l-4.6 1.8L12 15.4l-1.8-4.6L5.6 9l4.6-1.4z"/><path d="M18 15l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
    "wand": '<path d="M15 4V2m0 20v-2M9 9h2M20 9h2M17.8 11.8L19 13M15 9h0M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
    "chart": '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 010 18a15 15 0 010-18"/>',
    "code": '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>',
    "tag": '<path d="M20.6 13.4L12 22l-9-9V3h10z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    "file": '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    "webhook": '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5L6.5 17M12 11.5L17.5 17"/>',
    "cog": '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.7 1.7 0 008 19.4a1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H2a2 2 0 110-4h.1A1.7 1.7 0 004.6 8a1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V2a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H22a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "chev": '<path d="M6 9l6 6 6-6"/>',
    "chevUp": '<path d="M6 15l6-6 6 6"/>',
    "filter": '<path d="M3 5h18M6 12h12M10 19h4"/>',
    "scan": '<path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3"/>',
    "click": '<path d="M9 11l-6 2 7 3 3 7 2-6"/><path d="M14 3l7 7-4 1-4 4-1 4-6-6 4-1 4-4z"/>',
    "bell": '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
    "help": '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 113.5 2.3c-.6.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/>',
    "upload": '<path d="M12 16V4m0 0L8 8m4-4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>',
    "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10l1.4 1.4M3 12h2m14 0h2M5.6 18.4l1.4-1.4m10-10l1.4-1.4"/>',
    "bolt": '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    "copy": '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
    "down": '<path d="M12 4v12m0 0l-4-4m4 4l4-4"/><path d="M4 18v2h16v-2"/>',
    "grid": '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
}


def svg(p, size=16):
    """Icon wrapper.

    `p` may be a bare `d` attribute ("M3 3h7v7H3z") or already contain
    complete shape elements ("<path d=.../><path d=.../>"). Wrapping the
    latter in another <path> produced malformed markup that browsers
    silently dropped, so both forms are handled here.
    """
    body = p if "<" in p else f'<path d="{p}"/>'
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
            f'stroke-linejoin="round">{body}</svg>')


# icon tiles: (bg gradient-ish colour, glyph)
TILES = {
    "qr": ("#005eff", "▦"), "link": ("#a855f7", "⛓"), "barcode": ("#7c5cff", "▤"),
    "sparkles": ("#e8794a", "◈"), "wand": ("#22d3ee", "✦"),
    "chart": ("#22c55e", "◔"), "globe": ("#a855f7", "⊕"), "code": ("#60a5fa", "{ }"),
    "tag": ("#f59e0b", "⌘"), "file": ("#ef4444", "▤"), "clock": ("#f97316", "◷"),
    "webhook": ("#ef4444", "⌁"), "cog": ("#94a3b8", "⚙"), "grid": ("#60a5fa", "▦"),
}


# Only keys that already exist in assets/i18n/<locale>.js are used here.
NAV_I18N_KEYS = {
    "QR Codes": "nav.qrCode",
    "Smart Links": "nav.linkShortener",
    "Barcodes": "nav.barcode",
    "Logos Diffusion": "nav.qrArt",
    "QR Magics": "nav.qrArt",
    "API": "nav.menu",
    "Settings": "nav.dashboard",
}


def nav_item(view, icon_key, label, plus=False, active=False):
    color, glyph = TILES[icon_key]
    p = ('<button class="ws-plus" data-ws-plus="' + label + '" aria-label="New ' + label + '">+</button>'
         if plus else "")
    key = NAV_I18N_KEYS.get(label)
    i18n = f' data-i18n="{key}"' if key else ""
    return (f'<button class="ws-link{" is-active" if active else ""}" data-ws-nav="{view}">'
            f'<span class="ws-link-icon" style="background:{color}1f;color:{color}">{glyph}</span>'
            f'<span class="ws-link-label"{i18n}>{label}</span>{p}</button>')


NAV_MAIN = (
    nav_item("codes", "qr", "QR Codes", plus=True, active=True) +
    nav_item("links", "link", "Smart Links", plus=True) +
    nav_item("barcodes", "barcode", "Barcodes", plus=True) +
    nav_item("logos", "sparkles", "Logos Diffusion") +
    nav_item("magics", "wand", "QR Magics")
)

NAV_API_SUB = "".join(
    nav_item(k, ic, lb) for k, ic, lb in [
        ("api-analytics", "chart", "Analytics"),
        ("api-templates", "grid", "Templates"),
        ("api-qr", "qr", "QR Codes"),
        ("api-logs", "file", "Logs"),
        ("api-webhooks", "webhook", "Webhooks"),
    ]
)

NAV_UTIL = (
    nav_item("analytics", "chart", "Analytics") +
    nav_item("domains", "globe", "Domains") +
    f'<button class="ws-link" data-ws-nav="api" data-ws-acc="1">'
    f'<span class="ws-link-icon" style="background:{TILES["code"][0]}1f;color:{TILES["code"][0]}">'
    f'{TILES["code"][1]}</span><span class="ws-link-label" data-i18n="nav.menu">API</span>'
    f'<span style="color:var(--ws-faint)">{svg(IC["chev"],14)}</span></button>' +
    nav_item("settings", "cog", "Settings")
)


def page_view(view, inner):
    return f'<section data-ws-view="{view}" hidden>{inner}</section>'


def empty_state(icon_key, title, desc, cta="Create", target="codes"):
    return f"""<div class="ws-empty">
  <span class="ws-empty-icon">{svg(IC[icon_key], 26)}</span>
  <h3>{title}</h3>
  <p>{desc}</p>
  <button class="ws-btn" data-ws-nav="{target}">{svg(IC['plus'],15)} {cta}</button>
</div>"""


def tool_list(title, rows):
    body = "".join(
        f'<div class="ws-row"><span class="ws-row-key">{k}</span>'
        f'<span class="ws-row-bar"><i style="width:{p}%"></i></span>'
        f'<span class="ws-row-val">{v}</span></div>'
        for k, p, v in rows
    )
    return (f'<div class="ws-panel"><div class="ws-panel-head">'
            f'<h2 class="ws-panel-title">{svg(IC["chart"],15)} {title}</h2></div>'
            f'<div class="ws-rows">{body}</div></div>')


# --------------------------------------------------------------- codes view
CODES = page_view("codes", f"""
<div class="ws-panel">
  <div class="ws-toolbar" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
    <input class="ws-select" style="flex:1;min-width:220px;height:34px" placeholder="Search QR codes…" aria-label="Search QR codes">
    <select class="ws-select" aria-label="Sort"><option>Last Created</option><option>Last Scanned</option><option>Name</option><option>Scans</option></select>
    <button class="ws-icon-btn" aria-label="Grid view">{svg(IC['grid'],15)}</button>
    <button class="ws-btn" data-ws-plus="QR Code">{svg(IC['plus'],15)} Create QR Code</button>
  </div>
  {empty_state('qr', 'You have not created any QR codes yet', 'Design a branded code, add your logo and colours, then download it.')}
</div>
""")

# --------------------------------------------------------------- links view
LINKS = page_view("links", f"""
<div class="ws-panel">
  <div class="ws-toolbar" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
    <input class="ws-select" style="flex:1;min-width:200px;height:34px" placeholder="Search smart links…" aria-label="Search smart links" data-links-search>
    <select class="ws-select" aria-label="Status" data-links-status>
      <option value="all">All statuses</option>
      <option value="active">Active</option>
      <option value="scheduled">Scheduled</option>
      <option value="expired">Expired</option>
      <option value="broken">Broken</option>
      <option value="archived">Archived</option>
    </select>
    <select class="ws-select" aria-label="Folder" data-links-folder><option value="all">All folders</option></select>
    <select class="ws-select" aria-label="Sort" data-links-sort>
      <option value="recent">Last Created</option>
      <option value="clicks">Most clicks</option>
      <option value="name">Name</option>
    </select>
    <button class="ws-icon-btn" aria-label="Import CSV" title="Import CSV" data-links-import>{svg(IC['upload'],15)}</button>
    <button class="ws-icon-btn" aria-label="Export CSV" title="Export CSV" data-links-export>{svg(IC['down'],15)}</button>
    <button class="ws-btn" data-links-new>{svg(IC['plus'],15)} Create Smart Link</button>
  </div>
  <div data-links-list></div>
</div>
<div class="ws-panel">
  <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['tag'],15)} What a smart link can add</h2></div>
  <div class="ws-rows">
    <div class="ws-row"><span class="ws-row-key">{svg(IC['tag'],14)} UTM parameters</span><span class="ws-row-val">campaign attribution</span></div>
    <div class="ws-row"><span class="ws-row-key">{svg(IC['clock'],14)} Expiration</span><span class="ws-row-val">pause after a date</span></div>
    <div class="ws-row"><span class="ws-row-key">{svg(IC['cog'],14)} Password protection</span><span class="ws-row-val">gate the destination</span></div>
    <div class="ws-row"><span class="ws-row-key">{svg(IC['link'],14)} Platform routing</span><span class="ws-row-val">iOS · Android · web</span></div>
    <div class="ws-row"><span class="ws-row-key">{svg(IC['copy'],14)} Multiple destinations</span><span class="ws-row-val">A/B variants</span></div>
    <div class="ws-row"><span class="ws-row-key">{svg(IC['down'],14)} CSV import / export</span><span class="ws-row-val">bulk edits</span></div>
  </div>
</div>
""")

# ------------------------------------------------------------ barcodes view
BARCODES = page_view("barcodes", f"""
<div class="ws-panel">
  <div class="ws-toolbar" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
    <input class="ws-select" style="flex:1;min-width:220px;height:34px" placeholder="Search barcodes…" aria-label="Search barcodes">
    <select class="ws-select"><option>Last Created</option><option>Name</option></select>
    <button class="ws-btn" data-ws-plus="Barcode">{svg(IC['plus'],15)} Create Barcode</button>
  </div>
  {empty_state('barcode', 'No barcodes yet', 'Create Code 128, EAN-13, UPC-A, ITF-14, GS1-128, ISBN or Data Matrix symbols.', 'Create Barcode', 'barcodes')}
</div>
<div class="ws-panel">
  <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['barcode'],15)} Supported symbologies</h2></div>
  <div class="ws-rows">
    <div class="ws-row"><span class="ws-row-key">Code 128</span><span class="ws-row-val">full ASCII, logistics</span></div>
    <div class="ws-row"><span class="ws-row-key">Code 39</span><span class="ws-row-val">alphanumeric, self-checking</span></div>
    <div class="ws-row"><span class="ws-row-key">EAN-13 / EAN-8</span><span class="ws-row-val">retail, with check digit</span></div>
    <div class="ws-row"><span class="ws-row-key">UPC-A / UPC-E</span><span class="ws-row-val">North America retail</span></div>
    <div class="ws-row"><span class="ws-row-key">ITF-14</span><span class="ws-row-val">industrial case labels</span></div>
    <div class="ws-row"><span class="ws-row-key">GS1-128</span><span class="ws-row-val">application identifiers</span></div>
    <div class="ws-row"><span class="ws-row-key">ISBN</span><span class="ws-row-val">book identifiers</span></div>
    <div class="ws-row"><span class="ws-row-key">Data Matrix</span><span class="ws-row-val">2D, Reed-Solomon ECC</span></div>
  </div>
</div>
""")

# -------------------------------------------------------------- logos view
LOGOS = page_view("logos", f"""
<div class="ws-panel">
  <div class="ws-panel-head">
    <h2 class="ws-panel-title">{svg(IC['sparkles'],15)} Diffuse a logo into a pattern</h2>
    <span style="flex:1"></span>
    <input type="file" id="logoUpload" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
    <button class="ws-btn ws-btn--ghost ws-btn--sm" data-logo-upload-btn id="logoUploadBtn">{svg(IC['upload'],14)} qoga_logo_button.oram</button>
  </div>
  <div data-ws-logos style="display:flex;flex-direction:column;align-items:center;padding:20px 0"></div>
</div>
""")

# ------------------------------------------------------------- magics view
MAGICS = page_view("magics", f"""
<div style="text-align:center;max-width:640px;margin:0 auto 20px">
  <p style="font-family:var(--f-display);font-size:11px;letter-spacing:.22em;color:var(--ws-faint);text-transform:uppercase">Interactive QR codes for screens</p>
  <h2 style="font-family:var(--f-display);font-size:clamp(24px,3vw,34px);color:#fff;margin:12px 0 10px;letter-spacing:-.02em">
    One scan.<br>It all comes alive.</h2>
  <p style="font-size:14.5px;color:var(--ws-dim)">
    An artistic QR on a physical display. A visitor scans and opens the link; the
    display animates and their phone joins the experience.</p>
</div>
<div class="ws-magic-stage" data-ws-magics></div>
""")

# ----------------------------------------------------------- analytics view
ANALYTICS = page_view("analytics", f"""
<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end;margin-bottom:16px">
  <select class="ws-select"><option>Filter: all codes</option><option>QR Codes only</option><option>Smart Links only</option></select>
  <select class="ws-select"><option>Scans · Total</option><option>Scans · Unique</option><option>Clicks · Total</option></select>
  <select class="ws-select"><option>Last 7 Days</option><option>Last 30 Days</option><option>Last 90 Days</option></select>
  <button class="ws-icon-btn" aria-label="Refresh">{svg(IC['chevUp'],15)}</button>
</div>

<div class="ws-stat-row">
  <div class="ws-stat">
    <div class="ws-stat-head"><span class="ws-stat-label">{svg(IC['scan'],15)} QR Codes Scanned</span></div>
    <div class="ws-stat-value" data-count="1284">0</div>
    <span class="ws-stat-side">{svg(IC['scan'],13)} SCANS</span>
  </div>
  <div class="ws-stat">
    <div class="ws-stat-head"><span class="ws-stat-label">{svg(IC['click'],15)} Smart Links Clicked</span></div>
    <div class="ws-stat-value" data-count="736">0</div>
    <span class="ws-stat-side">{svg(IC['click'],13)} CLICKS</span>
  </div>
</div>

<div class="ws-panel">
  <div class="ws-panel-head"><h2 class="ws-panel-title">Scans over time</h2></div>
  <div class="ws-chart-wrap"><canvas data-ws-chart></canvas></div>
  <div class="ws-chart-axis"><span>Oct 16</span><span>Oct 18</span><span>Oct 20</span><span>Oct 22</span></div>
</div>

<div class="ws-panel">
  <div class="ws-map">
    <span class="ws-map-tag">API KEY REQUIRED</span>
    <canvas data-ws-map></canvas>
    <div class="ws-map-note"><span>Add a Maps API key to load live geo data</span></div>
  </div>
</div>

<div class="ws-tabs" data-ws-tabgroup="#analyticsPanels">
  <button class="ws-tab is-active" data-ws-tab="qr">QR Codes</button>
  <button class="ws-tab" data-ws-tab="dest">Destination URL</button>
  <button class="ws-tab" data-ws-tab="geo">Countries</button>
</div>
<div id="analyticsPanels">
  <div data-ws-tabpanel="qr">
    {tool_list("Top QR codes", [("Summer menu", 92, "612"), ("Storefront WiFi", 74, "488"), ("Instagram @qrcodes", 61, "401"), ("Product brochure", 45, "296")])}
  </div>
  <div data-ws-tabpanel="dest" hidden>
    {tool_list("Top destinations", [("example.com/menu", 88, "574"), ("qr.example.com/wifi", 70, "458"), ("instagram.com/qrcodes", 55, "362"), ("example.com/brochure", 40, "263")])}
  </div>
  <div data-ws-tabpanel="geo" hidden>
    <div class="ws-panel">
      <div class="ws-tabs" style="margin-bottom:14px">
        <button class="ws-subtab is-active">Countries</button>
        <button class="ws-subtab">Regions</button>
        <button class="ws-subtab">Cities</button>
      </div>
      {tool_list("No data available", [("Add a Maps API key to unlock geo breakdowns", 0, "—")])}
    </div>
  </div>
</div>
""")

# ------------------------------------------------------------- domains view
DOMAINS = page_view("domains", f"""
<div class="ws-panel">
  <div class="ws-panel-head">
    <h2 class="ws-panel-title">{svg(IC['globe'],15)} Your domains</h2>
    <span style="flex:1"></span>
    <button class="ws-btn" data-domains-new>{svg(IC['plus'],15)} Add Domain</button>
  </div>
  <div data-domains-list></div>
</div>
<div class="ws-panel">
  <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['code'],15)} DNS records to add</h2></div>
  <div class="ws-rows">
    <div class="ws-row"><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">TYPE</span><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">NAME</span><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">VALUE</span><span class="ws-row-val">TTL</span></div>
    <div class="ws-row"><span class="ws-row-key">CNAME</span><span class="ws-row-key">go</span><span class="ws-row-key">qr.example.com</span><span class="ws-row-val">Auto</span></div>
    <div class="ws-row"><span class="ws-row-key">TXT</span><span class="ws-row-key">_qra-verify.go</span><span class="ws-row-key">qra-verify=8f2c41ab</span><span class="ws-row-val">Auto</span></div>
  </div>
  <p style="font-size:12px;color:var(--ws-faint);margin:12px 0 0">
    Open a domain to see the exact records for that hostname, then run verification.</p>
</div>
""")

# ----------------------------------------------------------------- api view
API = page_view("api", f"""
<div class="ws-tabs" data-ws-tabgroup="#apiPanels" style="flex-direction:column;align-items:stretch;border-bottom:none">
  <button class="ws-link" data-ws-acc="1" style="border-bottom:1px solid var(--ws-line);border-radius:0;padding:11px 4px">
    <span class="ws-link-icon" style="background:#22c55e1f;color:#22c55e">◔</span>
    <span class="ws-link-label">Analytics</span>
    <span style="color:var(--ws-faint)">{svg(IC['chev'],14)}</span>
  </button>
  <div hidden style="padding:12px 4px 16px">
    <p style="font-size:13px;color:var(--ws-dim);margin:0 0 12px">
      Query scan events by QR code, country, device or date range. Returns JSON.</p>
    <div class="ws-rows">
      <div class="ws-row"><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">GET</span><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">/v1/analytics/scans</span><span class="ws-row-val">200</span></div>
      <div class="ws-row"><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">GET</span><span class="ws-row-key" style="font-family:var(--f-mono);font-size:11.5px">/v1/analytics/summary</span><span class="ws-row-val">200</span></div>
    </div>
  </div>

  <button class="ws-link" data-ws-acc="1" style="border-bottom:1px solid var(--ws-line);border-radius:0;padding:11px 4px">
    <span class="ws-link-icon" style="background:#60a5fa1f;color:#60a5fa">{{ }}</span>
    <span class="ws-link-label">Templates</span>
    <span style="color:var(--ws-faint)">{svg(IC['chev'],14)}</span>
  </button>
  <div hidden style="padding:12px 4px 16px">
    <p style="font-size:13px;color:var(--ws-dim);margin:0">List and manage shared design templates across your workspace.</p>
  </div>

  <button class="ws-link" data-ws-acc="1" style="border-bottom:1px solid var(--ws-line);border-radius:0;padding:11px 4px">
    <span class="ws-link-icon" style="background:#005eff1f;color:#005eff">▦</span>
    <span class="ws-link-label">QR Codes</span>
    <span style="color:var(--ws-faint)">{svg(IC['chev'],14)}</span>
  </button>
  <div hidden style="padding:12px 4px 16px">
    <p style="font-size:13px;color:var(--ws-dim);margin:0">Create and update QR codes programmatically, including logo and style parameters.</p>
  </div>

  <button class="ws-link" data-ws-acc="1" style="border-bottom:1px solid var(--ws-line);border-radius:0;padding:11px 4px">
    <span class="ws-link-icon" style="background:#ef44441f;color:#ef4444">▤</span>
    <span class="ws-link-label">Logs</span>
    <span style="color:var(--ws-faint)">{svg(IC['chev'],14)}</span>
  </button>
  <div hidden style="padding:12px 4px 16px">
    <p style="font-size:13px;color:var(--ws-dim);margin:0">Request history for the current API key, including status codes and latency.</p>
  </div>

  <button class="ws-link" data-ws-acc="1" style="border-radius:0;padding:11px 4px">
    <span class="ws-link-icon" style="background:#f59e0b1f;color:#f59e0b">⌁</span>
    <span class="ws-link-label">Webhooks</span>
    <span style="color:var(--ws-faint)">{svg(IC['chev'],14)}</span>
  </button>
  <div hidden style="padding:12px 4px 16px">
    <p style="font-size:13px;color:var(--ws-dim);margin:0">Receive scan events on your own endpoint via signed POST requests.</p>
  </div>
</div>

<div class="ws-panel">
  <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['code'],15)} API key</h2></div>
  <div class="ws-row" style="font-family:var(--f-mono);font-size:12px">
    <span class="ws-row-key" style="flex:1">qra_live_demo_8f2c41ab9d3e</span>
    <button class="ws-btn ws-btn--ghost ws-btn--sm" data-copy-key>Copy</button>
  </div>
  <p style="font-size:12px;color:var(--ws-faint);margin:12px 0 0">
    Demo key — it does not authenticate against any server. Rate limit 10,000 calls/day.</p>
</div>
""")

# ------------------------------------------------------------- settings view
SETTINGS = page_view("settings", f"""
<div class="ws-tabs" data-ws-tabgroup="#settingsPanels">
  <button class="ws-tab is-active" data-ws-tab="general">General</button>
  <button class="ws-tab" data-ws-tab="billing">Billing</button>
  <button class="ws-tab" data-ws-tab="api">API</button>
</div>

<div id="settingsPanels">
  <div data-ws-tabpanel="general">
    <div class="ws-panel">
      <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['cog'],15)} Usage Limits</h2></div>
      <p style="font-size:13px;color:var(--ws-dim);margin:0 0 4px">
        With premium access, you can generate unlimited QR codes, smart links, barcodes, and AI generations.</p>
      <p style="font-size:12.5px;color:var(--ws-faint);margin:0 0 18px">
        拥有高级权限后，您可以无限生成二维码、智能链接、条码和 AI 生成内容。</p>
      <div data-ws-usage></div>
      <button class="ws-btn ws-btn--brand" style="margin-top:8px">{svg(IC['bolt'],15)} Upgrade to Pro</button>
    </div>
    <div class="ws-panel">
      <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['cog'],15)} Profile</h2></div>
      <div class="ws-rows">
        <div class="ws-row"><span class="ws-row-key">Name</span><span class="ws-row-val" data-ws-name>—</span></div>
        <div class="ws-row"><span class="ws-row-key">Email</span><span class="ws-row-val" data-ws-email>—</span></div>
        <div class="ws-row"><span class="ws-row-key">Role</span><span class="ws-row-val" data-ws-role>—</span></div>
        <div class="ws-row"><span class="ws-row-key">Workspace</span><span class="ws-row-val">Personal Workspace</span></div>
        <div class="ws-row"><span class="ws-row-key">Language</span><span class="ws-row-val">English (US)</span></div>
        <div class="ws-row"><span class="ws-row-key">Plan</span><span class="ws-row-val" data-ws-plan>—</span></div>
      </div>
    </div>
  </div>

  <div data-ws-tabpanel="billing" hidden>
    <div class="ws-panel">
      <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['file'],15)} Current plan</h2></div>
      <div class="ws-rows">
        <div class="ws-row"><span class="ws-row-key">Plan</span><span class="ws-row-val">Pro · $9 / month</span></div>
        <div class="ws-row"><span class="ws-row-key">Renews</span><span class="ws-row-val">2026-12-01</span></div>
        <div class="ws-row"><span class="ws-row-key">Seats</span><span class="ws-row-val">1 of 1</span></div>
        <div class="ws-row"><span class="ws-row-key">Payment method</span><span class="ws-row-val">Visa ····4242</span></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
        <button class="ws-btn ws-btn--ghost">Manage subscription</button>
        <button class="ws-btn ws-btn--ghost">Download invoices</button>
      </div>
      <p style="font-size:12px;color:var(--ws-faint);margin:14px 0 0">
        Shown for reference — billing is handled by the payment provider.</p>
    </div>
  </div>

  <div data-ws-tabpanel="api" hidden>
    <div class="ws-panel">
      <div class="ws-panel-head"><h2 class="ws-panel-title">{svg(IC['code'],15)} API access</h2></div>
      <div class="ws-rows">
        <div class="ws-row"><span class="ws-row-key">API key</span><span class="ws-row-val">qra_live_demo_8f2c41ab9d3e</span></div>
        <div class="ws-row"><span class="ws-row-key">Created</span><span class="ws-row-val">2026-04-11</span></div>
        <div class="ws-row"><span class="ws-row-key">Calls this month</span><span class="ws-row-val">1,284 / 10,000</span></div>
        <div class="ws-row"><span class="ws-row-key">Rate limit</span><span class="ws-row-val">10,000 / day</span></div>
      </div>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
        <button class="ws-btn ws-btn--ghost">Regenerate key</button>
        <button class="ws-btn ws-btn--ghost">View API docs</button>
      </div>
    </div>
  </div>
</div>
""")

VIEWS = CODES + LINKS + BARCODES + LOGOS + MAGICS + ANALYTICS + DOMAINS + API + SETTINGS

HTML = f"""<!DOCTYPE html>
<html lang="en-US" dir="ltr" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Dashboard · QR Code AI</title>
<meta name="description" content="Manage QR codes, smart links, barcodes and scan analytics in one workspace.">
<meta name="robots" content="noindex, nofollow">
<link rel="icon" type="image/png" href="assets/img/logo.svg">
<link rel="stylesheet" href="assets/css/tokens.css">
<link rel="stylesheet" href="assets/css/site.css">
<link rel="stylesheet" href="assets/css/workspace.css"
  <link rel="stylesheet" href="assets/css/workspace-modules.css">
<script>(function(){{var t=null;try{{t=localStorage.getItem("qra-theme")}}catch(e){{}}if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}})();</script>
</head>
<body>

<div class="ws-scrim" data-ws-scrim></div>

<div class="workspace">
  <aside class="ws-rail" data-ws-rail>
    <div class="ws-rail-top">
      <span class="ws-logo">
        <span class="ws-logo-mark">{svg(IC['qr'],16)}</span>
      </span>
      <span class="ws-rail-tools">
        <button class="ws-rail-btn" aria-label="Language" data-i18n-switch>🇺🇸</button>
        <button class="ws-rail-btn has-dot" aria-label="Notifications">{svg(IC['bell'],16)}</button>
        <button class="ws-rail-btn" aria-label="Help">{svg(IC['help'],16)}</button>
      </span>
      <button class="ws-avatar" data-ws-avatar title="Account">YU</button>
    </div>

    <nav class="ws-nav" aria-label="Workspace">
      {NAV_MAIN}
      <div class="ws-divider"></div>
      {NAV_UTIL}
      <div style="padding-left:29px">{NAV_API_SUB}</div>
    </nav>

    <div class="ws-rail-foot">
      <button class="ws-acct" data-ws-account>
        <span class="ws-avatar" style="background:linear-gradient(135deg,#f59e0b,#ef4444)">YU</span>
        <span class="ws-acct-text">
          <span class="ws-acct-name" data-ws-name>Yu Jeff</span>
          <span class="ws-acct-sub">Personal Workspace</span>
        </span>
        {svg(IC['cog'],14)}
      </button>
      <button class="ws-create-team">{svg(IC['plus'],15)} Create Team</button>
      <p class="ws-quick-links" style="font-size:11px;line-height:1.9;padding:12px 14px 0;color:var(--ws-faint)">
        <a href="/qr-code.html">New QR code</a> ·
        <a href="/qr-code-generator/">Content types</a> ·
        <a href="/barcode-generator/editor.html">Barcode editor</a>
      </p>
    </div>
  </aside>

  <div class="ws-main">
    <header class="ws-topbar">
      <button class="ws-icon-btn ws-burger" data-ws-burger aria-label="Toggle navigation">{svg(IC['grid'],15)}</button>
      <h1 class="ws-page-title" data-ws-title>QR Codes</h1>
      <span class="ws-topbar-spacer"></span>
      <button class="ws-icon-btn" data-ws-theme aria-label="Toggle theme">{svg(IC['sun'],15)}</button>
      <button class="ws-btn ws-btn--sm">{svg(IC['help'],14)} Help</button>
    </header>

    <div class="ws-body">
      {VIEWS}
    </div>
  </div>
</div>

<div class="toast-host" role="status" aria-live="polite"></div>

<script src="assets/js/session.js"></script>
<script src="assets/js/qr-core.js"></script>
<script src="assets/js/site-config.js"></script>
<script src="assets/js/i18n.js"></script>
<script defer src="assets/i18n/en-US.js"></script>
<script defer src="assets/i18n/zh-CN.js"></script>
<script defer src="assets/i18n/es.js"></script>
<script defer src="assets/i18n/fr.js"></script>
<script defer src="assets/i18n/ar.js"></script>
<script defer src="assets/i18n/hi.js"></script>
<script src="assets/js/brand-fill.js"></script>
<script src="assets/js/app.js"></script>
<script src="assets/js/ws-logic.js"></script>
<script src="assets/js/ws-ui.js"></script>
<script src="assets/js/workspace.js"></script>
<script src="assets/js/links.js"></script>
<script src="assets/js/domains.js"></script>
</body>
</html>
"""

out = os.path.join(SITE, "dashboard.html")
with open(out, "w", encoding="utf-8") as f:
    f.write(HTML := resolve_head(brandify(HTML)))
print(f"  wrote dashboard.html (workspace)  {len(HTML):,} bytes")