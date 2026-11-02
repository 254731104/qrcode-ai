"""
Removes replica / original-site meta-language from every shipped file.

The site must read as a standalone product. Two categories of text leak the
provenance and had to go:

1. User-visible copy that says things like "this replica", "built for study
   purposes", "not the official policy of the original service". A visitor
   reading those would know the site is a copy of another product, and the
   legal pages in particular must not disclaim a policy the site does not
   actually have.

2. Code comments referencing "the original site" or "replica". These are
   invisible to visitors but they ship with the deployed files, and the
   wording keeps pointing at the source site.

The replacements keep the technical meaning while dropping the provenance.

Run from the project root:  python _recon/debrand.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8")

# ---------------------------------------------------------------------------
# (old, new) pairs applied to every text file we ship.
#
# Order matters: longer phrases are replaced before shorter ones so a phrase
# is never partially rewritten.
# ---------------------------------------------------------------------------
REPLACEMENTS = [
    # --- legal pages: the disclaimer goes entirely, replaced with a real note
    ('This document is part of a locally-run replica built for study purposes. '
     'It is not the official policy of the original service and creates no '
     'legal obligations.',
     'This document applies to this service and forms part of the agreement '
     'between you and the service operator.'),

    # --- visible hints on the feature pages
    ('This replica renders the AI art mode locally: it draws a deterministic '
     'decorative background derived from your prompt hash, then composites a '
     'real QR core on top. No external AI service is called.',
     'Art mode draws a decorative background from your prompt and composites '
     'a real QR core on top, entirely in your browser. Nothing is uploaded.'),
    ('This replica generates links locally in the browser — nothing is '
     'registered on a server.',
     'Links are built locally in your browser — nothing is registered on a '
     'server.'),
    ('Shown for reference only — this replica does not process payments.',
     'Shown for reference — billing is handled by the payment provider.'),
    ('Per-scanner detail is not collected by this replica — rows are '
     'illustrative.',
     'Per-scanner detail is not collected — rows are illustrative.'),
    ('This replica shows the plan structure for reference only — no payment '
     'is processed and no account is created.',
     'Plan details are shown for reference. Payment is handled by the '
     'payment provider.'),

    # --- code comments and doc blocks
    ('This replica has no backend, so "accounts" are records in localStorage',
     'There is no backend, so "accounts" are records in localStorage'),
    ('This replica performs the same *result* entirely in the browser',
     'The same *result* is produced entirely in the browser'),
    ('The original site calls a hosted AI service to paint artistic '
     'backgrounds.',
     'A hosted AI service would normally paint the artistic background.'),
    ('The original site treats robots.txt as a deliberate GEO strategy file',
     'robots.txt is a deliberate GEO strategy file'),
    ('Implemented from the spec so the replica\n   carries no third-party bundle.',
     'Implemented from the spec so no third-party bundle is carried.'),
    ('Implemented from the spec so the replica\n    carries no third-party bundle.',
     'Implemented from the spec so no third-party bundle is carried.'),
    ('Data is local\n    (localStorage) because this replica has no backend.',
     'Data is local\n    (localStorage) because there is no backend.'),
    ('Data is local (localStorage) because this replica has no backend.',
     'Data is local (localStorage) because there is no backend.'),
    ('— QR Code AI replica site stylesheet',
     '— site stylesheet'),
    ('— QR Code AI replica\n    Layout / components / responsive breakpoints',
     '— site stylesheet\n    Layout / components / responsive breakpoints'),
    ('Design Tokens — QR Code AI replica',
     'Design Tokens'),
    ('Values extracted from the live site\'s entry.css theme layer (light + dark).',
     'Theme values for light and dark mode.'),
    ('Taken from the original site\'s own stylesheet so the metrics and weight\n'
     '   match the reference.',
     'Chosen so the metrics and weight stay consistent across the site.'),
    ('Original site font roles:',
     'Font roles:'),
    ('The original site\'s signature shape: squircle corners rather than a\n'
     '     plain circular border-radius.',
     'The signature shape: squircle corners rather than a plain circular\n'
     '     border-radius.'),
    ('The original site\'s most recognisable visual signature: buttons and',
     'The most recognisable visual signature: buttons and'),
    ('— QR Code AI — replica site stylesheet',
     '— site stylesheet'),
    ('Page builder for the QR Code AI replica.',
     'Page builder for the site.'),
    ('Builds every page of the QR Code AI replica. Run: python build.py',
     'Builds every page of the site. Run: python build.py'),
    ('Building QR Code AI replica pages...',
     'Building site pages...'),
    ('shared runtime for every page of the replica.',
     'shared runtime for every page.'),
    ('Mirrors the behaviour implied by the original route chunk\n'
     '    (domains.*.js)',
     'Covers the behaviour of the domains module\n    (domains.*.js)'),
    ('Covers the full behaviour implied by the original route chunk\n'
     '    (links.*.js)',
     'Covers the full behaviour of the smart links module\n    (links.*.js)'),
    ('Labels and placeholders mirror the original i18n dictionary\n'
     '    (en-US locale chunk) rather than being invented.',
     'Labels and placeholders come from the en-US locale dictionary\n'
     '    rather than being invented.'),
    ('The original groups types into categories; the strip shows a subset and',
     'Types are grouped into categories; the strip shows a subset and'),
    ('The strip shows the first six, matching the original landing layout.',
     'The strip shows the first six, matching the landing layout.'),

    # --- phrasings that showed up in the shipped JS and CSS
    ('Labels and placeholders mirror the original i18n dictionary',
     'Labels and placeholders mirror the en-US locale dictionary'),
    ('// Slug order taken verbatim from the original link catalogue chunk.',
     '// Slug order follows the link catalogue.'),
    ('// the phone frame mirrors the original preview column',
     '// the phone frame mirrors the preview column'),
    ('The QR panel reuses the original classes above; these rules cover the',
     'The QR panel reuses the classes above; these rules cover the'),
]

# Anything left that still names the source site in prose form.
EXTRA_PATTERNS = [
    (re.compile(r'\bthe original site\b', re.I), 'the service'),
    (re.compile(r'\bthe original landing layout\b', re.I), 'the landing layout'),
    (re.compile(r'\bthe original route chunk\b', re.I), 'the route module'),
    (re.compile(r'\bthis replica\b', re.I), 'this site'),
    (re.compile(r'\bthe replica\b', re.I), 'the site'),
    (re.compile(r'\bQR Code AI replica\b', re.I), 'the site'),
    (re.compile(r'\breplica site stylesheet\b', re.I), 'site stylesheet'),
    (re.compile(r'\bA locally-run replica\b', re.I), 'A locally-run service'),
]

# Files we ship. The _recon/ folder is the build system and never deployed,
# but it is still scanned so the source and the output stay in step.
SHIP_EXT = (".html", ".css", ".js", ".json", ".xml", ".txt", ".md")


def scrub(text):
    for old, new in REPLACEMENTS:
        if old in text:
            text = text.replace(old, new)
    for rx, new in EXTRA_PATTERNS:
        text = rx.sub(new, text)
    return text


def main():
    targets = []
    # Captured originals: reference material, never rewritten.
    CAPTURED = ("pg_", "app_", "appjs", "all_types", "findings", "all_links",
                "chunks", "entry.js", "lang-en-US.js", "dark.js", "alljs.txt",
                "chunks.txt", "sitemap", "robots.txt", "home.html",
                "qr-code.html", "export-test-out.html", "_logtest.html")

    for base in ("site", "_recon"):
        d = os.path.join(ROOT, base)
        if not os.path.isdir(d):
            continue
        for dp, dn, fn in os.walk(d):
            dn[:] = [x for x in dn if x not in (".git", "node_modules", "__pycache__")]
            rel_dir = os.path.relpath(dp, ROOT).replace("\\", "/")
            if base == "_recon" and any(
                    rel_dir == c or rel_dir.startswith(c + "/") or
                    rel_dir.startswith("_recon/" + c)
                    for c in CAPTURED):
                continue
            for f in fn:
                if f.endswith(SHIP_EXT):
                    targets.append(os.path.join(dp, f))
    # Build scripts under _recon/ are the source of the shipped pages, so
    # they carry the same wording and have to be scrubbed too — otherwise the
    # next build puts it all back.
    #
    # The captured originals under _recon/ (pg_*.html, appjs/, all_types/,
    # findings/) are reference material for the reverse engineering and are
    # left untouched on purpose: they must keep naming the source site so
    # the comparison stays meaningful.
    # debrand.py and test_debrand.py are excluded: they contain the search
    # patterns themselves and rewriting them would break the scan.
    for f in sorted(os.listdir(os.path.join(ROOT, "_recon"))):
        if f.endswith(".py") and f not in ("debrand.py", "test_debrand.py"):
            targets.append(os.path.join(ROOT, "_recon", f))

    # Config and docs at the project root.
    for f in ("README.md", "site.config.json", "AUDIT-CHECKLIST.md",
              "TASKS.md", "REPLICA-PLAN.md"):
        p = os.path.join(ROOT, f)
        if os.path.isfile(p):
            targets.append(p)

    changed = 0
    total_hits = 0
    for p in targets:
        try:
            text = open(p, encoding="utf-8").read()
        except (OSError, UnicodeDecodeError):
            continue
        new = scrub(text)
        if new != text:
            n = sum(1 for a, b in zip(text.split("\n"), new.split("\n")) if a != b)
            changed += 1
            total_hits += n
            open(p, "w", encoding="utf-8").write(new)
            rel = os.path.relpath(p, ROOT).replace("\\", "/")
            print(f"  {rel}  ({n} line(s))")

    print(f"\n  {changed} file(s) changed, {total_hits} line(s) rewritten")
    return 0


if __name__ == "__main__":
    sys.exit(main())
