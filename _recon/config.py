"""
Config loader — single source of truth for every build script.

Reads site.config.json from the project root and exposes:
  CFG          the raw dict
  BRAND        brand.name / short / tagline / description / twitter
  SITE_URL     canonical origin, no trailing slash
  LOCALES      active locale codes
  DEFAULT_LOC  default locale code
  LOCALE_PATH  True if URLs carry a locale prefix
  AD[SENSE]    publisher id ("" when ads are disabled)
  PRICE        pricing numbers

Placeholders look like __SITE_URL__ / __NAME__ etc. The loader keeps
them verbatim so the built site still renders and can be previewed — the
launch checklist (site/_LAUNCH_CHECKLIST.md) lists every one to replace.

Run from the project root:  python _recon/build.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(ROOT, "site.config.json")

sys.stdout.reconfigure(encoding="utf-8")


def _load():
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


CFG = _load()

# --------------------------------------------------------------------- brand
BRAND = CFG.get("brand", {})
BRAND_NAME = BRAND.get("name", "__NAME__")
BRAND_SHORT = BRAND.get("shortName", "__BRAND_SHORT__")
BRAND_TAGLINE = BRAND.get("tagline", "__BRAND_TAGLINE__")
BRAND_DESC = BRAND.get("description", "__BRAND_DESCRIPTION__")
BRAND_TWITTER = BRAND.get("twitterHandle", "__BRAND_TWITTER__")

# ---------------------------------------------------------------------- site
_SITE = CFG.get("site", {})
SITE_URL = _SITE.get("url", "__SITE_URL__").rstrip("/")
DEFAULT_LOC = _SITE.get("defaultLocale", "en-US")
LOCALES = _SITE.get("activeLocales", [DEFAULT_LOC])
LOCALE_PATH = bool(_SITE.get("localePrefix", True))

# ------------------------------------------------------------------- adsense
_ADS = CFG.get("adsense", {})
ADSENSE_ENABLED = bool(_ADS.get("enabled", False))
ADSENSE_ID = _ADS.get("publisherId", "__ADSENSE_PUBLISHER_ID__")

# -------------------------------------------------------------------- legal
_LEGAL = CFG.get("legal", {})
LEGAL_COMPANY = _LEGAL.get("companyName", "__LEGAL_COMPANY__")
LEGAL_ADDRESS = _LEGAL.get("registeredAddress", "__LEGAL_ADDRESS__")
CONTACT_EMAIL = _LEGAL.get("contactEmail", "__CONTACT_EMAIL__")

# ------------------------------------------------------------------ pricing
PRICE = CFG.get("pricing", {})
API_CREDIT_PRICE = PRICE.get("apiCreditPrice", 0.01)
API_CREDIT_COST = PRICE.get("apiCreditCost", {})


# ------------------------------------------------------------------ helpers
def is_placeholder(value):
    """True when a config value still holds a __PLACEHOLDER__ token."""
    return isinstance(value, str) and value.startswith("__") and value.endswith("__")


def placeholders_in_site():
    """Scan the built site for leftover __PLACEHOLDER__ tokens.

    Returns a list of {file, token} dicts. Used by build_seo.py to print a
    blocking warning before deployment.
    """
    import re
    site = os.path.join(ROOT, "site")
    hits = []
    token_re = re.compile(r"__[A-Z][A-Z0-9_]*__")
    for dirpath, dirnames, filenames in os.walk(site):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules")]
        for fn in filenames:
            if not fn.endswith((".html", ".xml", ".txt", ".js", ".css", ".json")):
                continue
            p = os.path.join(dirpath, fn)
            try:
                with open(p, "r", encoding="utf-8", errors="ignore") as f:
                    text = f.read()
            except OSError:
                continue
            for tok in sorted(set(token_re.findall(text))):
                hits.append({
                    "file": os.path.relpath(p, ROOT).replace("\\", "/"),
                    "token": tok,
                })
    return hits


def locale_url(path, locale):
    """Build a locale-aware URL for a site-relative path.

    path should start with "/" and point at a page WITHOUT extension, e.g.
    "/qr-code".  With locale prefixes on, "/zh-CN/qr-code" is returned; the
    default locale keeps the bare path so the primary locale stays canonical.
    """
    path = "/" + path.lstrip("/")
    if path.endswith("/index"):
        path = path[:-len("/index")]
    if path == "/":
        path = "/"
    if not LOCALE_PATH:
        return path
    if locale == DEFAULT_LOC:
        return path
    if path == "/":
        return "/" + locale + "/"
    return "/" + locale + path


if __name__ == "__main__":
    print("site.config.json ->")
    print(f"  BRAND_NAME   = {BRAND_NAME}")
    print(f"  SITE_URL     = {SITE_URL}")
    print(f"  LOCALES      = {LOCALES}")
    print(f"  LOCALE_PATH  = {LOCALE_PATH}")
    print(f"  ADSENSE      = {'enabled ' + ADSENSE_ID if ADSENSE_ENABLED else 'disabled'}")
    ph = [h for h in placeholders_in_site()]
    if ph:
        print(f"\n  !! {len(ph)} placeholder(s) still in site/:")
        for h in ph[:40]:
            print(f"     {h['file']}  {h['token']}")
    else:
        print("\n  no placeholders left in site/")
