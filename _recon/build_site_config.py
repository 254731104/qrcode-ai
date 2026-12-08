"""
Generates site/assets/js/site-config.js from site.config.json.

Every runtime default (the URL a fresh QR code points at, the demo account
addresses, the site origin used in links) reads from this one file. Nothing
in the JavaScript hardcodes a domain any more.

The file is generated, not hand-edited. Run from the project root:
    python _recon/build_site_config.py
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE
from config import (BRAND_NAME, BRAND_SHORT, CFG, CONTACT_EMAIL, DEFAULT_LOC,
                    SITE_URL)

sys.stdout.reconfigure(encoding="utf-8")

OUT = os.path.join(SITE, "assets", "js", "site-config.js")

# Demo accounts live in the local session store. They are placeholders for a
# local demo only and must not carry the service's domain.
DEMO_ACCOUNTS = [
    {"email": "admin@example.com", "password": "admin123", "role": "admin"},
    {"email": "demo@example.com", "password": "demo123", "role": "member"},
]

payload = {
    "siteUrl": SITE_URL,
    "brandName": BRAND_NAME,
    "brandShort": BRAND_SHORT,
    "defaultLocale": DEFAULT_LOC,
    "contactEmail": CONTACT_EMAIL,
    "demoAccounts": DEMO_ACCOUNTS,
    "themeStorageKey": CFG.get("site", {}).get("themeStorageKey",
                                               "qrcode-theme"),
}

text = """/* ==========================================================================
   site-config.js — GENERATED, DO NOT EDIT.

   Written by _recon/build_site_config.py from site.config.json.
   Runtime defaults read their values from here so no domain or brand string
   is hardcoded in any other script.
   ========================================================================== */
window.SITE_CONFIG = %s;
""" % json.dumps(payload, ensure_ascii=False, indent=2)

with open(OUT, "w", encoding="utf-8") as f:
    f.write(text)

print(f"  wrote assets/js/site-config.js ({len(text)} bytes)")
print(f"    siteUrl : {SITE_URL}")
print(f"    brand   : {BRAND_NAME}")

# ---------------------------------------------------------------------------
# Inject the brand name into the locale dictionaries.
#
# The dictionaries carry a __BRAND__ marker rather than the brand string, so
# the brand is set once here instead of being written into six files. The
# runtime i18n engine also resolves the marker, but the dictionaries are
# rewritten at build time as well so the shipped files carry no marker even
# when the i18n engine is not loaded on a page.
# ---------------------------------------------------------------------------
i18n_dir = os.path.join(SITE, "assets", "i18n")
if os.path.isdir(i18n_dir):
    for f in sorted(os.listdir(i18n_dir)):
        if not f.endswith(".js"):
            continue
        fp = os.path.join(i18n_dir, f)
        body = open(fp, encoding="utf-8").read()
        if "__BRAND__" not in body:
            continue
        body = body.replace("__BRAND__", BRAND_NAME)
        with open(fp, "w", encoding="utf-8") as fh:
            fh.write(body)
        print(f"  injected brand into assets/i18n/{f}")
