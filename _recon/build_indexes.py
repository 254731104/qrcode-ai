"""
Section index pages — /qr-code-generator/ and /barcode-generator/.

These are the hub pages that list every type page. Without them the type
pages have no parent in the sitemap and the breadcrumb trail dead-ends.

Run:  python _recon/build_indexes.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import page, esc
from build_types import (BARCODES, ORG_LD_SCRIPT, QR_TYPES, _faq_block,
                         _ld_breadcrumb, _ld_faq, _ld_webpage)
from build_types2 import TYPES2
from config import SITE_URL

sys.stdout.reconfigure(encoding="utf-8")


def _card(slug, label, desc, color):
    return (f'<a class="related-link" href="/{slug}/" '
            f'style="border-left:3px solid {color}">{esc(label)}</a>')


def build_qr_index():
    cards = "".join(_card("qr-code-generator/" + t["slug"], t["label"],
                           t["desc"], t["color"])
                    for t in QR_TYPES + TYPES2)
    faqs = [
        ("How many QR code types are supported?",
         "Every type below has its own generator page with the fields, "
         "validation and export options that type needs. The list covers links, "
         "contact details, payments, social platforms, Google services, "
         "documents and location codes."),
        ("Do I need an account to create a QR code?",
         "No. Generating and downloading a static code needs no account and no "
         "credit card. An account is only required to save assets, use dynamic "
         "codes, view scan analytics or work in a team workspace."),
        ("Which format should I print?",
         "SVG for anything that goes to a professional printer, because it "
         "scales without blurring. PNG at 1024px or more for screens and "
         "simple print. EPS when the printer wants it."),
        ("Can I change the destination after printing?",
         "Yes, with a dynamic code. The destination sits behind a short link, "
         "so you can repoint it, pause it or swap campaigns without reprinting "
         "anything."),
    ]
    body = f"""
<section class="section-tight">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{SITE_URL}/">Home</a>
      <span>/</span><span>QR Code Generators</span></nav>
    <div class="section-head">
      <span class="eyebrow">All types</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">QR code generators</h1>
      <p class="lead">Every generator below has the fields, validation and export
      options that content type actually needs. Pick the one that matches what
      the code should do.</p>
    </div>
    <div class="type-editor-cta">
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/qr-code.html">Open the generator</a>
      <p class="field-hint">Free, no account required, PNG / SVG / JPEG / EPS export.</p>
    </div>
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="section-head"><h2>All {len(QR_TYPES) + len(TYPES2)} QR code types</h2></div>
    <div class="related-grid">{cards}</div>
  </div>
</section>

<section class="section-alt">
  <div class="container container-narrow">
    <div class="section-head"><h2>Frequently asked questions</h2></div>
    {_faq_block(faqs)}
  </div>
</section>
"""
    ld = [_ld_webpage("QR code generators", "Every QR code type, with its own "
                       "generator page, fields and export options.",
                       f"{SITE_URL}/qr-code-generator/"),
          _ld_breadcrumb([("Home", f"{SITE_URL}/"),
                          ("QR Code Generators", f"{SITE_URL}/qr-code-generator/")]),
          _ld_faq(faqs)]
    page("qr-code-generator/index.html", "QR Code Generators — All Types",
         "Browse every QR code type: links, WiFi, vCard, PDF, menus, payments "
         "and social platforms. Each type has its own generator.",
         "/qr-code-generator/", body, "/qr-code-generator/", ORG_LD_SCRIPT,
         jsonld_blocks=ld, page_path="/qr-code-generator/")


def build_barcode_index():
    cards = "".join(_card("barcode-generator/" + b["slug"], b["label"],
                           b["desc"], b["color"]) for b in BARCODES)
    faqs = [
        ("Which barcode format should I use?",
         "EAN-13 for retail products in most of the world, UPC-A in North "
         "America, EAN-8 on small packs where thirteen digits will not fit, "
         "Code 128 for logistics and alphanumeric values, ITF-14 for cartons "
         "and pallets, GS1-128 when the receiver needs labelled fields, and "
         "Data Matrix for parts and industrial marking."),
        ("Are check digits calculated for me?",
         "Yes. Every format with a check digit has it computed on entry rather "
         "than typed, which removes the most common source of mislabelled "
         "stock."),
        ("What size do barcodes need to be?",
         "It depends on the format and the scanner. A Code 128 needs roughly "
         "6 mm of height for hand-held scanning, while EAN-13 has a retail "
         "specification of about 31 mm wide by 23 mm high including its quiet "
         "zone."),
        ("Do you allocate GTIN numbers?",
         "No. GSIN and UPC numbers are issued by GS1, and the numbers in your "
         "products have to come from them. This tool encodes the value you "
         "supply."),
    ]
    body = f"""
<section class="section-tight">
  <div class="container">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="{SITE_URL}/">Home</a>
      <span>/</span><span>Barcode Generators</span></nav>
    <div class="section-head">
      <span class="eyebrow">All formats</span>
      <h1 style="font-size:clamp(30px,4vw,46px)">Barcode generators</h1>
      <p class="lead">Ten one-dimensional and matrix symbologies, each with its
      own field rules, validation and export options. Check digits are computed
      for you.</p>
    </div>
    <div class="type-editor-cta">
      <a class="btn btn-primary btn-lg" href="{SITE_URL}/barcode-generator/editor.html">Open the generator</a>
      <p class="field-hint">Free, no account required, PNG / SVG / EPS / PDF export.</p>
    </div>
  </div>
</section>

<section class="section-alt">
  <div class="container">
    <div class="section-head"><h2>All {len(BARCODES)} barcode formats</h2></div>
    <div class="related-grid">{cards}</div>
  </div>
</section>

<section class="section-alt">
  <div class="container container-narrow">
    <div class="section-head"><h2>Frequently asked questions</h2></div>
    {_faq_block(faqs)}
  </div>
</section>
"""
    ld = [_ld_webpage("Barcode generators", "Ten barcode symbologies with their "
                       "own field rules, validation and export options.",
                       f"{SITE_URL}/barcode-generator/"),
          _ld_breadcrumb([("Home", f"{SITE_URL}/"),
                          ("Barcode Generators", f"{SITE_URL}/barcode-generator/")]),
          _ld_faq(faqs)]
    page("barcode-generator/index.html", "Barcode Generators — All Formats",
         "Create Code 128, EAN-13, EAN-8, UPC-A, UPC-E, Code 39, ITF-14, "
         "GS1-128, ISBN and Data Matrix barcodes. Check digits computed for you.",
         "/barcode-generator/", body, "/barcode-generator/", ORG_LD_SCRIPT,
         jsonld_blocks=ld, page_path="/barcode-generator/")


if __name__ == "__main__":
    print("Building section index pages...\n")
    build_qr_index()
    build_barcode_index()
    print("\nIndex pages done.")
