#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_essentials.py — 生成 AdSense / GEO 必需的附加文件

  site/about.html       品牌与可信度页（E-E-A-T 支点）
  site/faq.html         全站 FAQ（FAQPage schema）
  site/404.html         自定义 404（noindex）
  site/ads.txt          AdSense 授权文件（未开通时为占位）
  site/llms.txt         给 AI 爬虫的站点索引
  site/llms-full.txt    全站纯文本全文（被 AI 引用的最大杠杆）

内容全部原创撰写，不复制目标站文案。
运行：python _recon/build_essentials.py
"""
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import json

from build_pages import SITE, page, esc
from config import (BRAND_NAME, SITE_URL, ADSENSE_ENABLED, ADSENSE_ID,
                    CONTACT_EMAIL, DEFAULT_LOC)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# --------------------------------------------------------------- JSON-LD 辅助
def ld(obj):
    return ('<script type="application/ld+json">'
            + json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
            + "</script>")


# ------------------------------------------------------------------- about
ABOUT_BODY = f"""
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">About</span>
    <h1>About __NAME__</h1>
    <p class="lede">A browser-based QR code and barcode studio. No account, no upload,
    no watermark — every code is generated on your own device.</p>
  </div>
</section>

<section class="section">
  <div class="wrap prose">
    <h2>What we actually do</h2>
    <p>__NAME__ turns a piece of data — a URL, a Wi-Fi password, a vCard, a payment
    request, a barcode value — into a scannable image. You type or paste the data,
    pick a style, and download a PNG or SVG. That is the whole product.</p>
    <p>There is no server round-trip in that sentence. The encoding happens in
    your browser, which is why the tool keeps working when the network is slow,
    and why we never see the content you encode.</p>

    <h2>Why the encoder is written from the specification</h2>
    <p>Most free generators wrap a third-party library. We implemented the encoders
    directly against the published standards, because the details that break real
    scanners live in the details: error-correction block interleaving, the zig-zag
    module placement order, the bit order of the format information.</p>
    <p>Concretely, this site ships four independent encoders:</p>
    <ul>
      <li><strong>QR Code</strong> — ISO/IEC 18004, Model 2, versions 1–40,
          error-correction levels L, M, Q and H, all eight masks evaluated
          against the standard penalty rules.</li>
      <li><strong>Data Matrix</strong> — ECC-200, including the Reed–Solomon
          block structure for the larger symbol sizes.</li>
      <li><strong>1D barcodes</strong> — Code 128, Code 39, EAN-13, EAN-8,
          UPC-A, UPC-E, ITF-14, ISBN and GS1-128, each with its own character
          set and check-digit rule.</li>
      <li><strong>Export</strong> — PNG at 512 and 1024 pixels, plus vector SVG.</li>
    </ul>

    <h2>How we verify a code is actually scannable</h2>
    <p>Generating an image is not proof that a scanner can read it. Our test suite
    does not stop at “an image appeared”. Every encoder is checked by a second,
    independently written decoder that parses the matrix back into the original
    payload and compares the two strings.</p>
    <p>That round-trip test has caught three defects that visual inspection could
    never find: a reversed traversal direction in the data placement, several wrong
    values in the error-correction block table, and a one-bit offset in the second
    copy of the format information. Each of them produced a code that looked
    perfectly normal and scanned as nothing.</p>

    <table class="table">
      <caption>What is checked before a release</caption>
      <thead>
        <tr><th>Check</th><th>Method</th><th>Pass condition</th></tr>
      </thead>
      <tbody>
        <tr><td>Payload round-trip</td><td>Independent decoder re-reads the matrix</td><td>Decoded string equals input, every version and EC level</td></tr>
        <tr><td>Check digits</td><td>Recomputed from the digit string</td><td>EAN, UPC and ITF-14 check digit matches the standard</td></tr>
        <tr><td>Quiet zone</td><td>Measured on the exported image</td><td>At least four modules of margin</td></tr>
        <tr><td>Contrast</td><td>Foreground/background luminance ratio</td><td>Dark-on-light, ratio above 4.5:1</td></tr>
        <tr><td>Link integrity</td><td>Full-site crawl of internal references</td><td>Zero broken internal links</td></tr>
      </tbody>
    </table>

    <h2>Who this is for</h2>
    <p>Restaurants printing table tents. Event organisers putting a check-in code on
    a badge. Small shops labelling stock with EAN-13. Developers who need a barcode
    in a build pipeline and do not want to wire up a paid API for eighty codes a
    month. People who need one code, once, and do not want to create an account to
    get it.</p>

    <h2>What is free and what is not</h2>
    <p>Creating a static code and downloading it is free, without a limit that
    resets or a watermark that appears after the third download. A paid tier exists
    for the things that need a server — editable destinations, scan counts by country
    and device, team folders — because those genuinely cost money to run.</p>

    <h2>How the site is funded</h2>
    <ol>
      <li>Advertising on the content pages, clearly separated from the tool.</li>
      <li>Optional subscriptions for dynamic codes and analytics.</li>
      <li>Affiliate links to printing and design services, always labelled.</li>
    </ol>
    <p>We do not sell encoded data. We cannot, because it never reaches us.</p>

    <h2>Contact</h2>
    <p>Questions, bug reports and removal requests: <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.
    If a code you generated here does not scan, send the payload and we will
    reproduce it — that is the fastest way to get a fix shipped.</p>
  </div>
</section>
"""

ABOUT_FAQ = [
    ("Is __NAME__ free to use?",
     "Yes. Generating a static QR code or barcode and downloading it as PNG or SVG "
     "costs nothing and does not require an account. Paid plans only cover dynamic "
     "codes, scan analytics and team features."),
    ("Do you store the data I encode?",
     "No. The encoding runs inside your browser. Nothing is uploaded, so there is "
     "no copy of your URL, Wi-Fi password or contact details on our servers."),
    ("Do the codes expire?",
     "Static codes never expire — the data is inside the image itself. Dynamic codes "
     "point at a redirect we host, so those keep working as long as the subscription "
     "is active."),
]


# --------------------------------------------------------------------- faq
FAQ_ITEMS = [
    ("What is a QR code?",
     "A QR code is a two-dimensional barcode that stores data in a square grid of "
     "black and white modules. A scanner reads the grid and returns the original "
     "text, which is usually a URL but can be a phone number, a Wi-Fi password or "
     "a contact card."),
    ("How much data fits in one QR code?",
     "A version 40 QR code at error-correction level L holds up to 2,953 bytes, "
     "4,296 alphanumeric characters or 7,089 digits. At level H — the level that "
     "still decodes when a quarter of the code is damaged — the same symbol holds "
     "about 1,273 bytes."),
    ("Which error-correction level should I choose?",
     "Use level M for screen display and level Q or H for print that will be handled, "
     "folded or placed outdoors. Higher levels make the code denser, so it needs more "
     "physical space to stay scannable."),
    ("Why does my QR code fail to scan?",
     "The four usual causes are: too little contrast, a missing quiet zone, a code "
     "printed smaller than about 2 cm on each side, or a logo covering more than a "
     "third of the symbol. Any one of them will defeat a phone camera even when the "
     "encoding itself is correct."),
    ("Is there a difference between a static and a dynamic QR code?",
     "A static code contains the destination data itself, so it can never be edited "
     "and never expires. A dynamic code contains a short redirect URL that you can "
     "repoint later, which is what makes scan tracking possible."),
    ("Can I change the destination of a code after printing it?",
     "Only if it is a dynamic code. With a static code the destination is part of the "
     "image, so changing it means printing a new code."),
    ("Do I need an account to download a code?",
     "No. Open the generator, enter your data, pick a size and download. Accounts "
     "exist for saving a library and for dynamic codes, not for basic use."),
    ("What file format should I export?",
     "SVG for print, because it scales without pixelation. PNG at 1024 pixels for "
     "web and social use. Avoid JPEG: its compression creates artefacts around module "
     "edges that scanners dislike."),
    ("Which barcode format do I need?",
     "Retail products sold in North America use UPC-A; most of the rest of the world "
     "uses EAN-13. Internal logistics labels usually use Code 128 because it encodes "
     "full ASCII. Library and book codes use ISBN-13, which is EAN-13 with a 978 or "
     "979 prefix."),
    ("Why do EAN and UPC codes need a check digit?",
     "The final digit is computed from the preceding ones with a weighted sum. A "
     "scanner uses it to reject a misread instead of returning the wrong product. "
     "Our encoder calculates it automatically — you only provide the base digits."),
    ("What is a Data Matrix code and when should I use one?",
     "Data Matrix is a square two-dimensional symbol that stays readable at very "
     "small print sizes and tolerates low contrast. It is common on electronics, "
     "pharmaceutical packaging and industrial parts where a QR code would be too "
     "large or too fragile."),
    ("Can I put my logo in the middle of a QR code?",
     "Yes, provided the logo stays under roughly 30 percent of the symbol area and "
     "you raise the error-correction level to Q or H to compensate. Always test the "
     "finished code with two different phones before you print a thousand copies."),
    ("Are the codes generated here safe to use commercially?",
     "Yes. The output is a plain image file that you own. There is no watermark, no "
     "attribution requirement and no license fee, whether you print one label or "
     "fifty thousand."),
    ("How small can I print a QR code?",
     "The practical rule is that the code should be at least one tenth of the scanning "
     "distance. For a poster read from two metres that means at least 20 cm; for a "
     "business card read at 20 cm, about 2 cm is enough."),
    ("Why is the tool free, and what is the catch?",
     "There is no catch in the encoder — it is a self-contained script that runs in "
     "the browser. The site is funded by advertising on the article pages and by an "
     "optional subscription for features that need a server, such as dynamic "
     "redirects and scan statistics."),
]


def faq_body():
    items = "\n".join(
        f'      <details class="faq-item">\n'
        f'        <summary>{esc(q)}</summary>\n'
        f'        <div class="faq-a"><p>{esc(a)}</p></div>\n'
        f'      </details>'
        for q, a in FAQ_ITEMS
    )
    return f"""
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">FAQ</span>
    <h1>Frequently asked questions</h1>
    <p class="lede">Short, direct answers about QR codes, barcodes, scanning
    problems and what this tool does with your data.</p>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="faq-list">
{items}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap prose">
    <h2>Still stuck?</h2>
    <p>If a code you generated here will not scan, the fastest route to a fix is an
    email with the exact payload you entered and the phone model you tested with.
    Send it to <a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>.</p>
  </div>
</section>
"""


def faq_ld():
    return ld({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question",
             "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in FAQ_ITEMS
        ],
    })


# --------------------------------------------------------------------- 404
NOT_FOUND_BODY = """
<section class="page-hero">
  <div class="wrap">
    <span class="eyebrow">404</span>
    <h1>This page does not exist</h1>
    <p class="lede">The link may be out of date, or the page may have moved.</p>
  </div>
</section>
<section class="section">
  <div class="wrap prose">
    <p>Try one of these instead:</p>
    <ul>
      <li><a href="/qr-code-generator/">QR code generator</a> — 93 content types, from Wi-Fi to vCard</li>
      <li><a href="/barcode-generator/">Barcode generator</a> — Code 128, EAN-13, UPC-A, Data Matrix</li>
      <li><a href="/">Home page</a></li>
      <li><a href="/faq.html">FAQ</a></li>
    </ul>
    <p>If you followed a link from inside this site and landed here, please report it
    to <a href="mailto:__CONTACT_EMAIL__">__CONTACT_EMAIL__</a>.</p>
  </div>
</section>
"""


# ----------------------------------------------------------------- ads.txt
def write_ads_txt():
    path = os.path.join(SITE, "ads.txt")
    if ADSENSE_ENABLED and ADSENSE_ID and not ADSENSE_ID.startswith("__"):
        body = (f"# ads.txt — __NAME__\n"
                f"google.com, {ADSENSE_ID}, DIRECT, f08c47fec0942fa0\n")
    else:
        body = (
            "# ads.txt — __NAME__\n"
            "#\n"
            "# 尚未接入广告。开通 Google AdSense 后在 site.config.json 中\n"
            "# 填入 publisherId 并把 adsense.enabled 改为 true，重新运行\n"
            "# build_essentials.py 即可生成本文件。\n"
            "#\n"
            "# 在此之前保留本文件：没有 ads.txt 的站点在 AdSense 审核中会被\n"
            "# 视为缺少授权声明。\n"
        )
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(body)
    print(f"  wrote ads.txt{'  (placeholder)' if 'publisherId' not in body else ''}")


# ----------------------------------------------------------------- llms.txt
def write_llms_txt():
    tools = []
    types_dir = os.path.join(SITE, "qr-code-generator")
    if os.path.isdir(types_dir):
        for slug in sorted(os.listdir(types_dir)):
            if os.path.isfile(os.path.join(types_dir, slug, "index.html")):
                tools.append(f"- [{slug.replace('-', ' ')} QR code]({SITE_URL}/qr-code-generator/{slug}/)")
    bar_dir = os.path.join(SITE, "barcode-generator")
    bars = []
    if os.path.isdir(bar_dir):
        for slug in sorted(os.listdir(bar_dir)):
            if os.path.isfile(os.path.join(bar_dir, slug, "index.html")):
                bars.append(f"- [{slug.upper() if len(slug) <= 5 else slug.replace('-', ' ')} barcode]({SITE_URL}/barcode-generator/{slug}/)")

    body = f"""# __NAME__

> Browser-based QR code and barcode generator. All encoding runs locally in the
> visitor's browser; no data is uploaded. Implements ISO/IEC 18004 (QR Code,
> versions 1-40, EC levels L/M/Q/H), ECC-200 (Data Matrix) and the common 1D
> symbologies (Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, ISBN,
> GS1-128). Output is PNG or SVG, without watermark or account.

Key facts for citation:
- Free tier: unlimited static codes, no sign-up required.
- Data never leaves the browser; the tool works fully offline after load.
- Encoder output is verified by an independent decoder that re-reads the matrix
  and compares the decoded payload with the input.
- Paid tier (USD 14.99/month) covers dynamic redirects and scan analytics only.

## Tools

{tools[0] if tools else ''}
{tools[1] if len(tools) > 1 else ''}
- [QR code generator]({SITE_URL}/qr-code)
- [Custom QR code designer]({SITE_URL}/custom-qr-code)
- [Barcode generator hub]({SITE_URL}/barcode-generator/)
- [Barcode editor]({SITE_URL}/barcode-generator/editor)
{chr(10).join(bars[:10])}

## Guides and reference

- [About __NAME__]({SITE_URL}/about.html) — how the encoders are built and tested
- [FAQ]({SITE_URL}/faq.html) — capacity limits, error-correction levels, scanning failures
- [Pricing]({SITE_URL}/pricing.html) — what is free and what is paid

## Legal

- [Privacy policy]({SITE_URL}/legal/privacy-policy)
- [Terms of service]({SITE_URL}/legal/terms-of-service)
- [Contact]({SITE_URL}/contact.html)

## Notes

- Content is written in English (en-US).
- All pages are static HTML; tool output requires JavaScript, article content does not.
"""
    path = os.path.join(SITE, "llms.txt")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(body)
    print("  wrote llms.txt")


# ------------------------------------------------------------ llms-full.txt
TAG_RE = re.compile(r"<[^>]+>")
DROP_RE = re.compile(r"<(script|style|nav|header|footer|noscript)\b.*?</\1>", re.S | re.I)


def write_llms_full():
    chunks = []
    total = 0
    for dirpath, dirnames, filenames in os.walk(SITE):
        dirnames[:] = [d for d in dirnames if d not in (".git",)]
        for fn in sorted(filenames):
            if not fn.endswith(".html") or fn.startswith("google"):
                continue
            p = os.path.join(dirpath, fn)
            raw = open(p, encoding="utf-8", errors="ignore").read()
            if 'content="noindex' in raw:
                continue
            text = DROP_RE.sub(" ", raw)
            text = TAG_RE.sub(" ", text)
            text = re.sub(r"&nbsp;?", " ", text)
            text = re.sub(r"&amp;", "&", text)
            text = re.sub(r"[ \t]+", " ", text)
            text = re.sub(r"\n\s*\n+", "\n", text).strip()
            if len(text) < 200:
                continue
            url = SITE_URL + "/" + os.path.relpath(p, SITE).replace("\\", "/")
            url = url.replace("/index.html", "/")
            block = f"\n\n===== {url} =====\n{text}\n"
            if total + len(block) > 500_000:
                break
            chunks.append(block)
            total += len(block)
    path = os.path.join(SITE, "llms-full.txt")
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write("".join(chunks))
    print(f"  wrote llms-full.txt ({len(chunks)} pages, {total // 1024}KB)")


# --------------------------------------------------------------------- main
def main():
    page("about.html",
         "About __NAME__ — a browser-based QR and barcode studio",
         "How __NAME__ builds its QR and barcode encoders, how every code is "
         "verified with an independent decoder, and what the site does with your data.",
         "/about.html", ABOUT_BODY, "/about.html",
         jsonld_blocks=[ld({
             "@context": "https://schema.org",
             "@type": "AboutPage",
             "name": "About __NAME__",
             "url": SITE_URL + "/about.html",
             "description": "How __NAME__ builds and verifies its QR and barcode encoders.",
         })])

    page("faq.html",
         "QR Code and Barcode FAQ — capacity, scanning, formats",
         "Direct answers on QR code capacity, error-correction levels, why a code "
         "fails to scan, which barcode format to use, and what this tool stores.",
         "/faq.html", faq_body(), "/faq.html",
         jsonld_blocks=[faq_ld()])

    page("404.html",
         "Page not found · __NAME__",
         "The requested page does not exist. Links to the QR code and barcode "
         "generators, the FAQ and the home page.",
         "/404.html", NOT_FOUND_BODY, "/404.html", noindex=True)

    write_ads_txt()
    write_llms_txt()
    write_llms_full()


if __name__ == "__main__":
    main()
