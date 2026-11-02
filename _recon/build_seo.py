"""Generates sitemap.xml, sitemap index and ads.txt.

Run from the project root:  python _recon/build_seo.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_pages import SITE
from config import (ADSENSE_ENABLED, ADSENSE_ID, DEFAULT_LOC, LOCALES,
                     LOCALE_PATH, SITE_URL)

sys.stdout.reconfigure(encoding="utf-8")

# ---------------------------------------------------------------------------
# The page matrix. Every entry is one logical page; the locale matrix below
# expands it into the physical URL set.
#
#   (path, priority, changefreq)
#     path is the pretty URL WITHOUT the locale prefix, e.g. "/qr-code".
# ---------------------------------------------------------------------------
PAGES = [
    ("/", "1.0", "daily"),
    ("/qr-code", "1.0", "weekly"),
    ("/custom-qr-code", "0.9", "weekly"),
    ("/qr-code-art", "0.9", "weekly"),
    ("/templates", "0.8", "weekly"),
    ("/features", "0.7", "monthly"),
    ("/pricing", "0.8", "monthly"),
    ("/barcode-generator", "0.8", "monthly"),
    ("/barcode-generator/editor", "0.8", "monthly"),
    ("/utm-builder", "0.8", "monthly"),
    ("/deep-link-generator", "0.8", "monthly"),
    ("/contextual-routing", "0.8", "monthly"),
    ("/app-download-link", "0.8", "monthly"),
    ("/custom-domain-name", "0.7", "monthly"),
    ("/team-workspaces", "0.7", "monthly"),
    ("/url-shortener", "0.8", "monthly"),
    ("/tracking", "0.8", "monthly"),
    ("/affiliate-program", "0.6", "monthly"),
    ("/contact", "0.5", "yearly"),
    ("/about", "0.6", "monthly"),
    ("/faq", "0.7", "monthly"),
    # sign-in / sign-up 是 noindex 页面，绝不能进 sitemap（qa 规则 C1b）
    # 枢纽页必须进 sitemap，否则 93 个类型页没有父节点（qa 规则 C1）
    ("/qr-code-generator", "0.9", "weekly"),
    ("/legal/privacy-policy", "0.3", "yearly"),
    ("/legal/terms-of-service", "0.3", "yearly"),
    ("/legal/dpa", "0.3", "yearly"),
    ("/legal/subprocessors", "0.3", "yearly"),
    ("/legal/license", "0.3", "yearly"),
    ("/legal/sla", "0.3", "yearly"),
    ("/legal/report-abuse", "0.2", "yearly"),
    ("/legal/affiliate-program-terms", "0.3", "yearly"),
]

# ---------------------------------------------------------------------------
# Type landing pages: 93 QR content types + 10 barcode symbologies.
# Discovered from the built directories so the sitemap can never drift from
# what actually exists on disk.
# ---------------------------------------------------------------------------
TYPE_DIRS = ["qr-code-generator", "barcode-generator"]
TYPE_PAGES = []
for _d in TYPE_DIRS:
    _abs = os.path.join(SITE, _d)
    if not os.path.isdir(_abs):
        continue
    for _slug in sorted(os.listdir(_abs)):
        if os.path.isfile(os.path.join(_abs, _slug, "index.html")):
            TYPE_PAGES.append((f"/{_d}/{_slug}", "0.8", "weekly"))

ALL_PAGES = PAGES + TYPE_PAGES

import datetime
LASTMOD = datetime.date.today().isoformat()   # 构建日期，不写死（写死会让 Google 认为站点停更）


def locale_path(path, locale):
    if not LOCALE_PATH:
        return path
    if locale == DEFAULT_LOC:
        return path
    if path == "/":
        return "/" + locale + "/"
    return "/" + locale + path


def url_entry(loc, priority, freq, lastmod):
    return (
        "  <url>\n"
        f"    <loc>{SITE_URL}{loc}</loc>\n"
        f"    <lastmod>{lastmod}</lastmod>\n"
        f"    <changefreq>{freq}</changefreq>\n"
        f"    <priority>{priority}</priority>\n"
        "  </url>"
    )


# ---------------------------------------------------------------------------
# Sitemap index: one child sitemap per locale.
# ---------------------------------------------------------------------------
if len(LOCALES) > 1:
    index = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc in LOCALES:
        index.append("  <sitemap>")
        index.append(f"    <loc>{SITE_URL}/sitemap-{loc}.xml</loc>")
        index.append(f"    <lastmod>{LASTMOD}</lastmod>")
        index.append("  </sitemap>")
    index.append("</sitemapindex>")
    with open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write("\n".join(index) + "\n")
    print(f"  wrote sitemap.xml (index, {len(LOCALES)} locales)")

    for loc in LOCALES:
        lines = ['<?xml version="1.0" encoding="UTF-8"?>',
                 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
                 '        xmlns:xhtml="http://www.w3.org/1999/xhtml">']
        for path, priority, freq in ALL_PAGES:
            url = locale_path(path, loc)
            # xhtml:link alternate block so hreflang is expressed in the
            # sitemap as well as in the page head.
            alts = []
            for alt_loc in LOCALES:
                alts.append(
                    f'    <xhtml:link rel="alternate" hreflang="{alt_loc}" '
                    f'href="{SITE_URL}{locale_path(path, alt_loc)}"/>')
            lines.append("  <url>")
            lines.append(f"    <loc>{SITE_URL}{url}</loc>")
            lines.append(f"    <lastmod>{LASTMOD}</lastmod>")
            lines.append(f"    <changefreq>{freq}</changefreq>")
            lines.append(f"    <priority>{priority}</priority>")
            lines.extend(alts)
            lines.append("  </url>")
        lines.append("</urlset>")
        name = f"sitemap-{loc}.xml"
        with open(os.path.join(SITE, name), "w", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
        print(f"  wrote {name:38s} {len(ALL_PAGES):>7,d} urls")
else:
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
             '        xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for path, priority, freq in ALL_PAGES:
        url = locale_path(path, DEFAULT_LOC)
        lines.append("  <url>")
        lines.append(f"    <loc>{SITE_URL}{url}</loc>")
        lines.append(f"    <lastmod>{LASTMOD}</lastmod>")
        lines.append(f"    <changefreq>{freq}</changefreq>")
        lines.append(f"    <priority>{priority}</priority>")
        lines.append("  </url>")
    lines.append("</urlset>")
    with open(os.path.join(SITE, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"  wrote sitemap.xml ({len(ALL_PAGES)} urls)")

# ---------------------------------------------------------------------------
# ads.txt — only written when ads are enabled in site.config.json, and always
# with OUR OWN publisher id. the service's id must never be reused:
# doing so routes their ad revenue to their account and risks both accounts.
# ---------------------------------------------------------------------------
ads_path = os.path.join(SITE, "ads.txt")
if ADSENSE_ENABLED:
    with open(ads_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(f"google.com, {ADSENSE_ID}, DIRECT, f08c47fec0942fa0\n")
    print(f"  wrote ads.txt (publisher {ADSENSE_ID})")
else:
    # 未开通广告时保留一个只含注释的占位文件：AdSense 审核会把「没有 ads.txt」
    # 视为缺少授权声明，而空文件不产生任何错误的授权记录。
    with open(ads_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(
            "# ads.txt — __NAME__\n"
            "# 尚未接入广告。开通 Google AdSense 后在 site.config.json 中填入\n"
            "# publisherId 并把 adsense.enabled 改为 true，重新运行 build_seo.py\n"
            "# 即写入真实授权行。此占位文件不含任何第三方发布商 ID。\n"
        )
    print("  wrote ads.txt (placeholder, adsense disabled)")
