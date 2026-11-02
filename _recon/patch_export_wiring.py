#!/usr/bin/env python3
"""Idempotent wiring patch for export-core.js.

1. Injects <script src="assets/js/export-core.js"></script> before </body>
   in the four consumer pages (and in the build scripts that emit them).
2. Adds missing PDF / WEBP download buttons next to the existing PNG 2x button.

Safe to re-run: every edit is guarded by a presence check.
"""
import io
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, "..", "site")
SITE = os.path.normpath(SITE)

TAG = '<script src="assets/js/export-core.js"></script>'
PAGES = ["index.html", "qr-code.html", "custom-qr-code.html", "barcode-generator.html"]

EXTRA_BUTTONS = (
    '<button type="button" class="btn btn-outline" data-download="pdf">PDF</button>'
    '<button type="button" class="btn btn-outline" data-download="webp">WEBP</button>'
)


QR_TAG = '<script src="assets/js/qr-generator.js"></script>'


def inject_tag(text):
    if "export-core.js" in text:
        return text, False
    if "</body>" in text:
        return text.replace("</body>", TAG + "\n</body>", 1), True
    # pages without a closing body tag: load export-core before its consumer
    if QR_TAG in text:
        return text.replace(QR_TAG, TAG + "\n" + QR_TAG, 1), True
    return text, False


def inject_buttons(text):
    """Append PDF/WEBP buttons right after the PNG 2x button."""
    if 'data-download="webp"' in text:
        return text, False
    pat = re.compile(r'(<button[^>]*data-download="png2x"[^>]*>.*?</button>)', re.S)
    m = pat.search(text)
    if not m:
        return text, False
    return text[:m.end()] + EXTRA_BUTTONS + text[m.end():], True


def patch_file(path):
    with io.open(path, "r", encoding="utf-8") as f:
        src = f.read()
    src, a = inject_tag(src)
    src, b = inject_buttons(src)
    if not (a or b):
        return "skip"
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(src)
    return "tag" if a and not b else ("btn" if b and not a else "both")


def patch_build_script(path):
    """Build scripts embed the page HTML in a Python string."""
    with io.open(path, "r", encoding="utf-8") as f:
        src = f.read()
    changed = False
    if "export-core.js" not in src and "</body>" in src:
        src = src.replace("</body>", TAG + "\\n</body>", 1)
        changed = True
    if 'data-download="webp"' not in src and 'data-download="png2x"' in src:
        pat = re.compile(r'(<button[^>]*data-download="png2x"[^>]*>.*?</button>)', re.S)
        m = pat.search(src)
        if m:
            btns = EXTRA_BUTTONS.replace('"', '\\"') if '"""' not in src[m.start():m.start()] else EXTRA_BUTTONS
            src = src[:m.end()] + btns + src[m.end():]
            changed = True
    if not changed:
        return "skip"
    with io.open(path, "w", encoding="utf-8", newline="") as f:
        f.write(src)
    return "patched"


def main():
    for p in PAGES:
        fp = os.path.join(SITE, p)
        if os.path.exists(fp):
            print("  %-28s %s" % (p, patch_file(fp)))
        else:
            print("  %-28s MISSING" % p)

    # build scripts are patched explicitly by name; the first </body> in a
    # multi-template script is not guaranteed to belong to the page we want.
    for name in sorted(sys.argv[1:]):
        fp = os.path.join(ROOT, name)
        if os.path.exists(fp):
            print("  %-28s %s" % (name, patch_build_script(fp)))


if __name__ == "__main__":
    main()
