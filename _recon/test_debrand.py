"""
Scans the shipped site for any trace of the source site.

Two things must never reach a deployed page:
  - the source site's domain, brand or company identifiers
  - wording that says the site is a copy ("this site", "the original
    site", "built for study purposes")

Legal boilerplate that happens to contain words like "reverse engineer" is
correct and must stay, so it is excluded explicitly.

Run from the project root:  python _recon/test_debrand.py
Exit code 0 = clean, 1 = leaks found.
"""
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")

# --- hard identifiers: these must never appear ---------------------------
FORBIDDEN = {
    "source domain": re.compile(r"qrcode-ai\.com", re.I),
    "source brand": re.compile(r"QR Code AI|QRCODEAI", re.I),
    "source pricing API": re.compile(r"odin\.qrcode-ai", re.I),
    "source ad account": re.compile(r"pub-4777085562103932"),
    "source company": re.compile(r"Supernovae|948452891|SIREN\s*948452891", re.I),
    "source ad account id": re.compile(r"f08c47fec0942fa0"),
}

# --- meta-language: the site must read as a standalone product -----------
META = {
    "replica wording": re.compile(
        r"\bthis replica\b|\bthe replica\b|\breplica site\b|\bQR Code AI replica\b"
        r"|\bA locally-run replica\b", re.I),
    "source-site wording": re.compile(r"\bthe original site\b|\bthe original\b", re.I),
    "study disclaimer": re.compile(
        r"for study purposes|not the official policy of the original", re.I),
    "reverse-engineering note": re.compile(
        r"逆向|实测值|原站|本复刻", re.I),
}

# Legal clauses that legitimately contain these words.
ALLOWED_CONTEXT = [
    # "You may not attempt to reverse engineer ... the service" — a normal
    # anti-circumvention clause, unrelated to this project's provenance.
    (re.compile(r"may not attempt to reverse engineer[^<]{0,200}", re.I),
     re.compile(r"reverse engineer", re.I)),
]

SHIP_EXT = (".html", ".css", ".js", ".json", ".xml", ".txt")
SKIP_FILES = {"_LAUNCH_CHECKLIST.md"}  # internal note, not deployed content


def scan():
    leaks = []
    for dp, dn, fn in os.walk(SITE):
        dn[:] = [d for d in dn if d not in (".git", "node_modules")]
        for f in sorted(fn):
            if not f.endswith(SHIP_EXT) or f in SKIP_FILES:
                continue
            p = os.path.join(dp, f)
            rel = os.path.relpath(p, ROOT).replace("\\", "/")
            body = open(p, encoding="utf-8", errors="ignore").read()
            for group in (FORBIDDEN, META):
                for label, rx in group.items():
                    for m in rx.finditer(body):
                        # Skip the allow-listed legal clause.
                        ctx = body[max(0, m.start() - 220):m.end() + 220]
                        if any(rx2.search(ctx) for rx1, rx2 in ALLOWED_CONTEXT):
                            continue
                        line = body[:m.start()].count("\n") + 1
                        leaks.append((rel, line, label, m.group(0)))
    return leaks


if __name__ == "__main__":
    leaks = scan()
    print("scanned:", end=" ")
    n = 0
    for dp, dn, fn in os.walk(SITE):
        n += sum(1 for f in fn if f.endswith(SHIP_EXT))
    print(f"{n} files")
    print()
    if leaks:
        for rel, line, label, tok in leaks:
            print(f"  LEAK  {rel}:{line}  [{label}]  「{tok}」")
        print(f"\nDEBRAND TEST FAIL ({len(leaks)} leak(s))")
        sys.exit(1)
    print("DEBRAND TEST PASS — no source identifiers or meta-language found")
    sys.exit(0)
