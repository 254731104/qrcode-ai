"""
Brand/token substitution helpers.

Every build script routes its hardcoded brand strings through these so a
single edit in site.config.json rewrites the whole site.

Two substitution modes are used on purpose:

  brandify()      replaces the brand with the __NAME__ token. The token stays
                  in visible page text and is swapped for the real name by
                  assets/js/brand-fill.js at runtime, so the brand can be
                  changed without rebuilding every page.

  resolve_head()  replaces the brand with the real value inside <title>,
                  meta tags and JSON-LD. Crawlers that never run JavaScript
                  still read the correct name, which matters for both SEO
                  and GEO.

Usage in a build script:
    from brand import brandify, resolve_head, site_url

    html = brandify('<h1>QR Code AI</h1>')
    html = resolve_head(html)
"""
import re

from config import (BRAND_DESC, BRAND_NAME, BRAND_SHORT, BRAND_TAGLINE,
                    BRAND_TWITTER, SITE_URL)

# The token that stands in for the brand in visible page text.
BRAND_TOKEN = "__NAME__"

# Ordered longest-first so "QR Code AI" wins over a bare "QR".
_BRAND_PATTERNS = [
    (re.compile(r"QR Code AI"), BRAND_NAME),
    (re.compile(r"qrcode-ai\.com"), SITE_URL),
    (re.compile(r"@QRCODEAI"), BRAND_TWITTER),
]


def brandify(text, token=BRAND_TOKEN):
    """Swap brand strings and the origin domain for their configured values.

    The brand becomes `token`, which the runtime fills in. The origin domain
    is replaced first because it contains a brand fragment ("qrcode-ai") that
    the brand rule would otherwise mangle.
    """
    if text is None:
        return text
    out = str(text)
    out = out.replace("qrcode-ai.com", SITE_URL)
    out = out.replace("QR Code AI", token)
    out = out.replace("@QRCODEAI", BRAND_TWITTER)
    return out


def _head_region(html):
    """Return (start, end) offsets of the <head> block, or None."""
    m = re.search(r"<head[^>]*>", html, re.I)
    if not m:
        return None
    e = html.lower().find("</head>", m.end())
    if e < 0:
        return None
    return m.end(), e


def resolve_head(html):
    """Replace the brand token with the real brand inside <head>.

    Only the head block is touched, so visible body text keeps the token and
    is still filled in by the runtime script.
    """
    if html is None:
        return html
    region = _head_region(html)
    if not region:
        return html
    start, end = region
    head = html[start:end]
    head = head.replace(BRAND_TOKEN, BRAND_NAME)
    return html[:start] + head + html[end:]


def site_url(path):
    """Absolute URL for a site-relative path. No trailing slash except root."""
    if not path.startswith("/"):
        path = "/" + path
    if path.endswith("/index.html"):
        path = path[:-len("index.html")]
    return SITE_URL + path


__all__ = ["brandify", "resolve_head", "site_url", "BRAND_TOKEN",
           "BRAND_NAME", "BRAND_SHORT", "BRAND_TAGLINE", "BRAND_DESC",
           "BRAND_TWITTER", "SITE_URL"]
