#!/usr/bin/env python3
"""Wire the i18n layer into the generated pages.

Part 1 (source of truth): add data-i18n to the shared nav()/footer() of
      _recon/build_pages.py so every regeneration keeps them.
Part 2 (post-pass): inject <script src=.../i18n.js> and the language-switcher
      mount point into every generated page, whatever built it.
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(ROOT, "..", "site"))

# href -> i18n key. Every key below exists in all six locale files.
LINK_KEYS = {
    "/qr-code.html": "nav.qrCode",
    "/qr-code-art.html": "nav.qrArt",
    "/custom-qr-code.html": "nav.customQr",
    "/barcode-generator.html": "nav.barcode",
    "/url-shortener.html": "nav.linkShortener",
    "/templates.html": "footer.links.templates",
    "/utm-builder.html": "footer.links.utmBuilder",
    "/deep-link-generator.html": "footer.links.deepLink",
    "/contextual-routing.html": "footer.links.contextualRouting",
    "/app-download-link.html": "footer.links.appDownloadLink",
    "/tracking.html": "footer.links.tracking",
    "/team-workspaces.html": "footer.links.teamWorkspaces",
    "/sign-in.html": "nav.signIn",
    "/sign-up.html": "nav.signUp",
    "/features.html": "footer.links.features",
    "/pricing.html": "footer.links.pricing",
    "/affiliate-program.html": "footer.links.affiliateProgram",
    "/contact.html": "footer.links.contact",
    "/faq.html": "footer.links.faq",
    "/custom-domain-name.html": "footer.links.customDomain",
    "/legal/privacy-policy.html": "footer.links.privacy",
    "/legal/terms-of-service.html": "footer.links.terms",
    "/legal/dpa.html": "footer.links.dpa",
    "/legal/subprocessors.html": "footer.links.subProcessors",
    "/legal/license.html": "footer.links.license",
    "/legal/sla.html": "footer.links.sla",
    "/legal/report-abuse.html": "footer.links.reportAbuse",
    "/legal/affiliate-program-terms.html": "footer.links.affiliateTerms",
}

HEADING_KEYS = {
    "Product": "footer.product",
    "Tools": "footer.resources",
    "Company": "footer.company",
    "Legal": "footer.legal",
}

SWITCHER = '<div class="lang-switcher" data-i18n-switcher></div>'


# ---------------------------------------------------------------- part 1 ----
def dict_literal():
    lines = ["I18N_LINK_KEYS = {"]
    for h, k in sorted(LINK_KEYS.items()):
        lines.append('    "%s": "%s",' % (h, k))
    lines.append("}")
    return "\n".join(lines) + "\n\n"


def patch_builder(path):
    with io.open(path, "r", encoding="utf-8") as f:
        src = f.read()
    orig = src

    # the generated module needs the href -> key map too
    if "I18N_LINK_KEYS" not in src and "def nav(" in src:
        src = src.replace("def nav(", dict_literal() + "def nav(", 1)
    src = src.replace("LINK_KEYS.get(h, \"\")", "I18N_LINK_KEYS.get(h, \"\")")

    # nav: dropdown buttons
    src = src.replace(
        'aria-haspopup="true">{label}',
        'aria-haspopup="true" data-i18n="{ikey}">{label}')
    src = src.replace(
        'ddbtn("QR Code Generator", "/qr-code.html", NAV_PRODUCT)',
        'ddbtn("QR Code Generator", "/qr-code.html", NAV_PRODUCT, "nav.qrCode")')
    src = src.replace(
        'ddbtn("Tools", "/utm-builder.html", NAV_TOOLS)',
        'ddbtn("Tools", "/utm-builder.html", NAV_TOOLS, "footer.links.allTools")')
    src = src.replace(
        "def ddbtn(label, href, items):",
        "def ddbtn(label, href, items, ikey=\"\"):")
    src = src.replace(
        "f'<div class=\"nav-item\"><button type=\"button\" class=\"nav-link\" data-dropdown-trigger '",
        "f'<div class=\"nav-item\"><button type=\"button\" class=\"nav-link\" data-dropdown-trigger '")

    # nav: plain links
    for href, key in LINK_KEYS.items():
        src = src.replace(
            '<a class="nav-link" href="%s"{cls("%s")}>' % (href, href),
            '<a class="nav-link" href="%s"{cls("%s")} data-i18n="%s">' % (href, href, key))

    # footer: column headings
    for title, key in HEADING_KEYS.items():
        src = src.replace(
            'col("%s", FOOTER_' % title,
            'col("%s", FOOTER_' % title)
    src = src.replace(
        'def col(title, links):\n        items = "".join(f\'<li><a href="{h}">{esc(t)}</a></li>\' for h, t in links)\n'
        '        return f\'<div class="footer-col"><h3>{esc(title)}</h3><ul>{items}</ul></div>\'',
        'def col(title, links, ikey=""):\n'
        '        items = "".join(f\'<li><a href="{h}" data-i18n="{LINK_KEYS.get(h, "")}">{esc(t)}</a></li>\'\n'
        '                        for h, t in links)\n'
        '        return f\'<div class="footer-col"><h3 data-i18n="{ikey}">{esc(title)}</h3><ul>{items}</ul></div>\'')
    for title, key in HEADING_KEYS.items():
        src = re.sub(
            r'\{col\("%s", (FOOTER_\w+)\)\}' % re.escape(title),
            r'{col("%s", \1, "%s")}' % (title, key), src)

    # footer tagline / copyright
    src = src.replace(
        "<p>The QR Code generator platform.<br>Built for every business.</p>",
        '<p data-i18n="footer.tagline">The QR Code generator platform.<br>Built for every business.</p>')

    # language switcher lives next to the header CTAs
    if "data-i18n-switcher" not in src:
        src = src.replace(
            '<div class="header-actions">',
            '<div class="header-actions">' + SWITCHER)

    if src != orig:
        with io.open(path, "w", encoding="utf-8", newline="") as f:
            f.write(src)
        return "patched"
    return "unchanged"


# ---------------------------------------------------------------- part 2 ----
def page_script(depth):
    rel = "../" * depth
    return '<script src="%sassets/js/i18n.js"></script>' % rel


def inject(html, depth):
    rel = "../" * depth
    out = html
    changed = False
    css = '<link rel="stylesheet" href="%sassets/css/i18n.css">' % rel
    if "assets/css/i18n.css" not in out and "</head>" in out:
        out = out.replace("</head>", "  " + css + "\n</head>", 1)
        changed = True
    tag = page_script(depth)
    if "assets/js/i18n.js" not in out:
        if "</body>" in out:
            out = out.replace("</body>", tag + "\n</body>", 1)
        else:
            out = out + "\n" + tag + "\n"
        changed = True
    return out, changed


def patch_page(path):
    with io.open(path, "r", encoding="utf-8") as f:
        html = f.read()
    depth = path[len(SITE):].count("\\") + path[len(SITE):].count("/") - 1
    depth = max(0, depth)
    html, changed = inject(html, depth)
    if changed:
        with io.open(path, "w", encoding="utf-8", newline="") as f:
            f.write(html)
    return "tag" if changed else "skip"


def main():
    builders = sys.argv[1:] or ["build_pages.py", "build_home.py"]
    for b in builders:
        fp = os.path.join(ROOT, b)
        if os.path.exists(fp):
            print("  %-24s %s" % (b, patch_builder(fp)))

    count = 0
    for dirpath, _, filenames in os.walk(SITE):
        for name in filenames:
            if not name.endswith(".html"):
                continue
            res = patch_page(os.path.join(dirpath, name))
            if res == "tag":
                count += 1
    print("  pages instrumented: %d" % count)


if __name__ == "__main__":
    main()
