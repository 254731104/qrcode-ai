"""
Verifies site/robots.txt against the Google robots.txt matching rules.

Implements the spec as Google documents it:
  - The path value is compared against the URL path INCLUDING the query string.
  - `*` matches zero or more characters and may appear anywhere.
  - `$` anchors to the end of the URL.
  - The most specific (longest) matching rule wins; on a tie, Allow wins.
  - A crawler obeys only the single most specific matching User-agent group.
    A named group containing only Allow lines therefore bypasses every
    Disallow, which is why the AI crawlers must stay in the `*` group.

Run from the project root:  python _recon/test_robots.py
Exit code 0 = pass, 1 = fail.
"""
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROBOTS = os.path.join(ROOT, "site", "robots.txt")


def parse(path):
    """Split robots.txt into User-agent groups."""
    groups = []
    cur_agents = None
    cur_rules = None
    for raw in open(path, encoding="utf-8"):
        line = raw.split("#")[0].strip()
        if not line or ":" not in line:
            continue
        k, v = line.split(":", 1)
        k, v = k.strip().lower(), v.strip()
        if k == "user-agent":
            if cur_agents is None or cur_rules:
                cur_agents = [v]
                cur_rules = []
                groups.append((cur_agents, cur_rules))
            else:
                cur_agents.append(v)
        elif k in ("allow", "disallow") and cur_rules is not None:
            if k == "disallow" and v == "":
                continue  # empty Disallow means no restriction
            cur_rules.append((k, v))
    return groups


def pick_group(groups, agent):
    """The group a crawler obeys: exact match wins, else the wildcard group."""
    wildcard = None
    for agents, rules in groups:
        for a in agents:
            if a.lower() == agent.lower():
                return rules
            if a == "*":
                wildcard = rules
    return wildcard or []


def pat_to_re(pat):
    anchored = pat.endswith("$")
    body = pat[:-1] if anchored else pat
    out = []
    for ch in body:
        out.append(".*" if ch == "*" else re.escape(ch))
    rx = "^" + "".join(out)
    if anchored:
        rx += "$"
    return re.compile(rx)


def allowed(rules, url):
    """True when the URL may be crawled under the given rules."""
    best = None  # (specificity, is_allow)
    for kind, pat in rules:
        if not pat_to_re(pat).match(url):
            continue
        spec = len(pat.replace("*", "").replace("$", ""))
        if (best is None or spec > best[0]
                or (spec == best[0] and kind == "allow")):
            best = (spec, kind == "allow")
    return True if best is None else best[1]


# ---------------------------------------------------------------------------
# Expectations. Each entry is (url, may_be_crawled, description).
# ---------------------------------------------------------------------------
CASES = [
    ("/", True, "首页"),
    ("/index.html", True, "首页（.html 形式）"),
    ("/qr-code.html", True, "主页面"),
    ("/qr-code-generator/wifi/", True, "类型落地页"),
    ("/qr-code-generator/ean-13/", True, "条码格式页"),
    ("/barcode-generator/", True, "条码分类入口"),
    ("/legal/privacy-policy", True, "法律页"),
    ("/sitemap.xml", True, "sitemap"),
    ("/assets/css/site.css", True, "CSS 资源"),
    ("/assets/js/app.js", True, "JS 资源"),
    ("/assets/fonts/Regular.96fd7c9c.woff2", True, "字体资源"),

    ("/dashboard.html", False, "后台工作台"),
    ("/sign-in.html", False, "登录页"),
    ("/sign-up.html", False, "注册页"),
    ("/legal/report-abuse", False, "滥用举报"),

    ("/index.html?lang=zh-CN", False, "?lang= 参数变体"),
    ("/index.html?lang=en-US", False, "?lang= 指向自身"),
    ("/qr-code.html?lang=ar", False, "?lang= 在其他页面"),
    ("/index.html?utm_source=x", False, "utm 参数"),
    ("/index.html?ref=abc", False, "ref 参数"),
    ("/index.html?fbclid=xyz", False, "fbclid 参数"),
    ("/index.html?gclid=xyz", False, "gclid 参数"),
    ("/index.html?mc_cid=xyz", False, "mc_cid 参数"),
    ("/index.html?mc_eid=xyz", False, "mc_eid 参数"),
]


def main():
    groups = parse(ROBOTS)

    # Locales on disk but not deployed must be blocked; deployed ones allowed.
    i18n_dir = os.path.join(ROOT, "site", "assets", "i18n")
    sys.path.insert(0, os.path.join(ROOT, "_recon"))
    from config import LOCALES, LOCALE_PATH
    on_disk = sorted(os.path.splitext(f)[0] for f in os.listdir(i18n_dir)
                     if f.endswith(".js"))
    for loc in on_disk:
        want = loc in LOCALES
        cases = CASES + [("/%s/index.html" % loc, want,
                          "locale %s" % ("已部署" if want else "未部署"))]

    fails = []
    print("crawler        url                                         expect  got")
    for agent in ["Googlebot", "GPTBot", "ClaudeBot", "PerplexityBot",
                  "bingbot"]:
        rules = pick_group(groups, agent)
        for url, want, desc in cases:
            got = allowed(rules, url)
            if got != want:
                fails.append((agent, url, want, got, desc))
        print(f"  {agent:14s} {len(cases)} cases")

    print()
    for agent, url, want, got, desc in fails:
        print(f"  MISMATCH  {agent:14s} {url:42s} "
              f"expect={'crawl' if want else 'block':6s} "
              f"got={'crawl' if got else 'block':6s} ({desc})")

    # Crawlers that must be fully blocked.
    print()
    for bot in ["CCBot", "Bytespider"]:
        rules = pick_group(groups, bot)
        blocked = not allowed(rules, "/") and not allowed(
            rules, "/qr-code-generator/wifi/")
        print(f"  {bot:14s} fully blocked: {'OK' if blocked else 'FAIL'}")
        if not blocked:
            fails.append((bot, "/", False, True, "should be fully blocked"))

    # No AI crawler may have its own group: an allow-only group would bypass
    # every Disallow and hand it full access.
    print()
    ai_bots = {"GPTBot", "ClaudeBot", "PerplexityBot", "OAI-SearchBot",
               "anthropic-ai", "Google-Extended", "ChatGPT-User",
               "Applebot-Extended", "Amazonbot", "Meta-ExternalAgent",
               "YouBot", "cohere-ai"}
    named = set()
    for agents, _rules in groups:
        for a in agents:
            if a != "*":
                named.add(a)
    intruders = ai_bots & named
    print(f"  AI crawlers with their own group: "
          f"{'OK (none)' if not intruders else 'FAIL ' + str(intruders)}")
    if intruders:
        fails.append(("*", "ai-groups", False, True, str(intruders)))

    print()
    if fails:
        print(f"ROBOTS TEST FAIL ({len(fails)} problem(s))")
        return 1
    print("ROBOTS TEST PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
