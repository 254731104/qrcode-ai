#!/usr/bin/env python3
"""Instrument pages with data-i18n by matching existing English text nodes
against the en-US catalogue.

For every en-US entry with a long enough value, `>value<` is rewritten to
` data-i18n="key">value<`. This keeps the visible copy as the source of truth
(no hand-maintained per-page key maps) and only touches strings the
catalogue actually owns.
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(ROOT, "..", "site"))
CATALOG = os.path.join(SITE, "assets", "i18n", "en-US.js")

MIN_LEN = int(sys.argv[1]) if len(sys.argv) > 1 else 12


def load_catalog():
    src = io.open(CATALOG, encoding="utf-8").read()
    pairs = re.findall(r'"([a-zA-Z0-9._-]+)":\s*"((?:[^"\\]|\\.)*)"', src)
    out = []
    for key, val in pairs:
        val = val.replace('\\"', '"').replace("\\n", "\n")
        if len(val) >= MIN_LEN and "{" not in val:
            out.append((key, val))
    # longest first so a key never wins a prefix of another
    out.sort(key=lambda kv: -len(kv[1]))
    return out


def patch_page(path, catalog):
    with io.open(path, "r", encoding="utf-8") as f:
        html = f.read()
    orig = html
    for key, val in catalog:
        needle = ">" + val + "<"
        if needle not in html:
            continue
        html = html.replace(needle, ' data-i18n="%s">%s<' % (key, val))
    if html != orig:
        with io.open(path, "w", encoding="utf-8", newline="") as f:
            f.write(html)
        return 1
    return 0


def main():
    catalog = load_catalog()
    print("  catalogue strings usable: %d" % len(catalog))
    touched = 0
    attrs = 0
    for dirpath, _, names in os.walk(SITE):
        for name in sorted(names):
            if not name.endswith(".html"):
                continue
            fp = os.path.join(dirpath, name)
            touched += patch_page(fp, catalog)
            with io.open(fp, encoding="utf-8") as f:
                attrs += len(re.findall(r'data-i18n="', f.read()))
    print("  pages changed: %d" % touched)
    print("  total data-i18n attributes in site/: %d" % attrs)


if __name__ == "__main__":
    main()
