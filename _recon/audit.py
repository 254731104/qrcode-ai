"""
Static integrity audit for the site.

Resolves every local href/src the way a browser would (root-relative paths
against the site root, relative paths against the page directory) and reports
anything that does not exist. Also flags duplicate element ids.

Usage: python audit.py
"""
import os
import re
import sys
from urllib.parse import unquote, urlparse

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")

pages = sorted(
    os.path.join(r, f)
    for r, _, fs in os.walk(SITE)
    for f in fs
    if f.endswith(".html")
)

ATTR = re.compile(r'(?:href|src)="([^"]+)"')
SKIP = ("http://", "https://", "#", "mailto:", "tel:", "data:", "javascript:", "//")

# Placeholder tokens in site.config.json are not real URLs yet. A link built
# from one still has to be resolved against the local tree, so strip the
# placeholder prefix and resolve the path that follows it.
PLACEHOLDER = re.compile(r"^__[A-Z][A-Z0-9_]*__")


def resolve(page_path, url):
    # Strip the placeholder prefix first: "__SITE_URL__/foo/bar" -> "/foo/bar"
    m = PLACEHOLDER.match(url)
    if m:
        url = url[m.end():] or "/"
    path = unquote(urlparse(url).path)
    if not path:
        return None
    if path.startswith("/"):
        return os.path.normpath(os.path.join(SITE, path.lstrip("/")))
    return os.path.normpath(os.path.join(os.path.dirname(page_path), path))


# A directory URL maps to its index.html.
def exists(target):
    if target is None:
        return True
    if os.path.isfile(target):
        return True
    if target.endswith(os.sep) or os.path.isdir(target):
        return os.path.isfile(os.path.join(target, "index.html"))
    return os.path.isfile(os.path.join(target, "index.html"))


broken = []
checked = 0
for p in pages:
    rel = os.path.relpath(p, SITE).replace("\\", "/")
    body = open(p, encoding="utf-8").read()
    for m in ATTR.finditer(body):
        u = m.group(1)
        if u.startswith(SKIP):
            continue
        checked += 1
        target = resolve(p, u)
        if target and not exists(target):
            broken.append((rel, u))

# duplicate ids
dup_ids = []
for p in pages:
    body = open(p, encoding="utf-8").read()
    ids = re.findall(r'\sid="([^"]+)"', body)
    seen = set()
    dups = [x for x in ids if x in seen or seen.add(x)]
    if dups:
        dup_ids.append((os.path.relpath(p, SITE).replace("\\", "/"), sorted(set(dups))))

# structural checks
missing_title, missing_desc, missing_h1 = [], [], []
# The GSC verification file is intentionally a bare token file, not a page.
for p in pages:
    rel = os.path.relpath(p, SITE).replace("\\", "/")
    if rel.startswith("google"):
        continue
    body = open(p, encoding="utf-8").read()
    if "<title>" not in body:
        missing_title.append(rel)
    if 'name="description"' not in body:
        missing_desc.append(rel)
    if "<h1" not in body:
        missing_h1.append(rel)

print(f"pages            : {len(pages)}")
print(f"local refs       : {checked}")
print(f"broken refs      : {len(broken)}")
for rel, u in broken[:20]:
    print(f"    {rel} -> {u}")

print(f"duplicate ids    : {len(dup_ids)}")
for rel, d in dup_ids[:10]:
    print(f"    {rel}: {d[:6]}")

print(f"missing <title>  : {missing_title or 'none'}")
print(f"missing desc     : {missing_desc or 'none'}")
print(f"missing <h1>     : {missing_h1 or 'none'}")

ok = not broken and not dup_ids and not missing_title and not missing_desc and not missing_h1
print("\nAUDIT PASS" if ok else "\nAUDIT ISSUES FOUND")
sys.exit(0 if ok else 1)
