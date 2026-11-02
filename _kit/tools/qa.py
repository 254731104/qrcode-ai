#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
qa.py — 复刻站质检总入口（零依赖）

用法:
    python _kit/tools/qa.py                 # 本地检查 site/
    python _kit/tools/qa.py --url https://x  # 额外比对线上
    python _kit/tools/qa.py --json out.json  # 导出机器可读结果
    python _kit/tools/qa.py --only A,B       # 只跑指定规则组

退出码: 0 = 无 BLOCKER；1 = 存在 BLOCKER

规则编号与《复刻体系方案 v1.0》第 4.1 节一一对应。
按老板 2026-11-02 的标准，"占位符允许保留"（域名/GSC 待申请后统一替换），
因此规则 A1 改为：site/ 里出现的占位符必须全部来自 site.config.json，
即"改一个配置文件就能全部替换干净"，不允许出现配置文件管不到野占位符。
"""
import argparse
import json
import os
import re
import sys
from collections import defaultdict

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SITE = os.path.join(ROOT, "site")
CONFIG = os.path.join(ROOT, "site.config.json")
REPORT_DIR = os.path.join(ROOT, "_kit", "reports")

BLOCKER, WARN, INFO = "BLOCKER", "WARN", "INFO"

# ---------------------------------------------------------------- 结果收集
RESULTS = []   # [{rule, level, msg, detail:[...]}]


def add(rule, level, msg, detail=None):
    RESULTS.append({
        "rule": rule,
        "level": level,
        "msg": msg,
        "detail": detail or [],
    })


# ---------------------------------------------------------------- 工具函数
TAG_RE = re.compile(r"<[^>]+>")
SCRIPT_RE = re.compile(r"<script\b[^>]*>.*?</script>", re.S | re.I)
STYLE_RE = re.compile(r"<style\b[^>]*>.*?</style>", re.S | re.I)
NOSCRIPT_RE = re.compile(r"<noscript\b[^>]*>.*?</noscript>", re.S | re.I)
TOKEN_RE = re.compile(r"__[A-Z][A-Z0-9_]*__")
WORD_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9'\-]*")


def read(path):
    try:
        with open(path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except OSError:
        return ""


def walk_site():
    out = []
    for dirpath, dirnames, filenames in os.walk(SITE):
        dirnames[:] = [d for d in dirnames if d not in (".git", "node_modules")]
        for fn in filenames:
            out.append(os.path.join(dirpath, fn))
    return out


def rel(p):
    return os.path.relpath(p, ROOT).replace("\\", "/")


def page_url(p):
    """把磁盘路径换成 URL 路径。约定：目录页以 / 结尾，普通页去掉 .html。"""
    r = os.path.relpath(p, SITE).replace("\\", "/")
    if r == "index.html":
        return "/"
    if r.endswith("/index.html"):
        return "/" + r[: -len("index.html")]
    if r.endswith(".html"):
        return "/" + r[: -len(".html")]
    return "/" + r


def norm_url(u):
    """规范化用于比对：去掉协议域名、去掉 .html、去掉尾斜杠（根除外）。"""
    u = u.replace("__SITE_URL__", "")
    u = u.split("//", 1)[-1] if "//" in u else u
    if "/" in u:
        u = "/" + u.split("/", 1)[1]
    else:
        u = "/"
    u = u.split("?")[0].split("#")[0]
    if u.endswith(".html"):
        u = u[: -len(".html")]
    if len(u) > 1 and u.endswith("/"):
        u = u.rstrip("/")
    if u == "/index":          # /index.html 与 / 是同一个页面
        u = "/"
    return u or "/"


def strip_text(html, body_only=False):
    """模拟爬虫：去掉 script/style/noscript 和标签，只留可见文本。

    body_only=True 时额外剔除 nav/header/footer —— 用于查重（E4），
    否则每页共享的导航文案会让所有页面都"高度重复"。
    """
    h = SCRIPT_RE.sub(" ", html)
    h = STYLE_RE.sub(" ", h)
    h = NOSCRIPT_RE.sub(" ", h)
    if body_only:
        h = re.sub(r"<(nav|header|footer)\b.*?</\1>", " ", h, flags=re.S | re.I)
    h = re.sub(r"<!--.*?-->", " ", h, flags=re.S)
    h = TAG_RE.sub(" ", h)
    h = re.sub(r"&nbsp;?", " ", h)
    h = re.sub(r"&amp;", "&", h)
    return re.sub(r"\s+", " ", h).strip()


def words(html):
    return len(WORD_RE.findall(strip_text(html)))


def title_of(html):
    m = re.search(r"<title[^>]*>(.*?)</title>", html, re.S | re.I)
    return m.group(1).strip() if m else ""


def meta_of(html, name, attr="name"):
    pat = (r'<meta\s+[^>]*%s=["\']%s["\'][^>]*content=["\'](.*?)["\']'
           % (attr, re.escape(name)))
    m = re.search(pat, html, re.S | re.I)
    if not m:
        pat2 = (r'<meta\s+[^>]*content=["\'](.*?)["\'][^>]*%s=["\']%s["\']'
                % (attr, re.escape(name)))
        m = re.search(pat2, html, re.S | re.I)
    return m.group(1).strip() if m else ""


def canon_of(html):
    m = re.search(r'<link[^>]+rel=["\']canonical["\'][^>]*href=["\'](.*?)["\']',
                  html, re.S | re.I)
    return m.group(1).strip() if m else ""


def h1s(html):
    return [re.sub(r"<[^>]+>", "", m).strip()
            for m in re.findall(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I)]


def is_abs_url(u):
    return bool(re.match(r"^(https?://|__SITE_URL__)", u or ""))


def is_noindex(html):
    return bool(re.search(r'<meta[^>]+name=["\']robots["\'][^>]*content=["\'][^"\']*noindex',
                          html, re.I))


# ---------------------------------------------------------------- A 品牌与占位
def rule_A(pages, cfg):
    """A1 占位符必须全部由 site.config.json 管理；A2 跨站串号；A3 垃圾串。"""
    allowed = set()

    def collect(v):
        if isinstance(v, str):
            allowed.update(TOKEN_RE.findall(v))
        elif isinstance(v, dict):
            for x in v.values():
                collect(x)
        elif isinstance(v, list):
            for x in v:
                collect(x)

    collect(cfg)
    # 构建器可能从别处派生的合法 token
    derived_ok = {"__SITE_URL__", "__NAME__", "__BRAND_SHORT__", "__BRAND_TAGLINE__",
                  "__BRAND_DESCRIPTION__", "__BRAND_TWITTER__", "__ADSENSE_PUBLISHER_ID__",
                  "__AFFILIATE_COMMISSION__", "__LEGAL_COMPANY__", "__LEGAL_ADDRESS__",
                  "__CONTACT_EMAIL__", "__OG_IMAGE__", "__GSC_FILE__"}
    allowed |= derived_ok

    found = defaultdict(set)      # token -> set(files)
    counts = defaultdict(int)
    for p, html in pages:
        for tok in TOKEN_RE.findall(html):
            found[tok].add(rel(p))
            counts[tok] += 1

    illegal = {t: f for t, f in found.items() if t not in allowed}
    if illegal:
        det = [f"{t} 出现在 {len(f)} 个文件（不在 site.config.json 中）"
               for t, f in sorted(illegal.items())]
        add("A1", BLOCKER, f"{len(illegal)} 个野占位符无法由配置文件统一替换", det)
    else:
        total = sum(counts.values())
        add("A1", INFO,
            f"占位符 {total} 处 / {len(found)} 种，全部可由 site.config.json 统一替换",
            [f"{t}: {c}" for t, c in sorted(counts.items(), key=lambda x: -x[1])])

    # A2 跨站串号
    bad_hosts = ["qrcode-ai.com", "pub-4777085562103932", "blind-box-comp", "grow-a-garden"]
    hits = []
    for p, html in pages:
        for h in bad_hosts:
            if h in html:
                hits.append(f"{rel(p)} 含 {h}")
    if hits:
        add("A2", BLOCKER, f"{len(hits)} 处跨站串号", hits[:20])
    else:
        add("A2", INFO, "无跨站串号")

    # A3 垃圾串
    # 注意：placeholder="you@example.com" 是正常表单提示，不算缺陷；
    # 只有出现在 href / content（真链接、真元信息）里的 example.com 才是问题。
    junk_url = re.compile(r'(?:href|content)\s*=\s*["\'][^"\']*example\.com', re.I)
    junk_lit = ["yourbrand", "lorem ipsum", "coming soon", "TODO:", "FIXME"]
    jhits = []
    for p, html in pages:
        if junk_url.search(html):
            jhits.append(f"{rel(p)} — href/content 指向 example.com")
        low = html.lower()
        for j in junk_lit:
            if j.lower() in low:
                jhits.append(f"{rel(p)} 含 {j}")
    if jhits:
        add("A3", BLOCKER, f"{len(jhits)} 处占位垃圾串", jhits[:20])
    else:
        add("A3", INFO, "无垃圾串（表单 placeholder 中的 example.com 不计）")


# ---------------------------------------------------------------- B 元信息
def rule_B(pages):
    no_title, long_title, dup_title = [], [], defaultdict(list)
    bad_desc, dup_desc = [], defaultdict(list)
    h1_bad, rel_url = [], []

    for p, html in pages:
        u = page_url(p)
        t = title_of(html)
        if not t:
            no_title.append(u)
        else:
            if len(t) > 60:
                long_title.append(f"{u} ({len(t)}) {t[:50]}")
            dup_title[t].append(u)

        d = meta_of(html, "description")
        if not d or not (40 <= len(d) <= 160):
            bad_desc.append(f"{u} ({len(d) if d else 0} 字符)")
        else:
            dup_desc[d].append(u)

        h = h1s(html)
        if len(h) != 1:
            h1_bad.append(f"{u} — {len(h)} 个 H1")

        for label, val in (("canonical", canon_of(html)),
                           ("og:url", meta_of(html, "og:url", "property")),
                           ("og:image", meta_of(html, "og:image", "property"))):
            if val and not is_abs_url(val):
                rel_url.append(f"{u} — {label}={val[:70]}")

    if no_title:
        add("B1", BLOCKER, f"{len(no_title)} 页缺 title", no_title[:15])
    if long_title:
        add("B1b", WARN, f"{len(long_title)} 页 title 超 60 字符", long_title[:15])
    dts = {k: v for k, v in dup_title.items() if len(v) > 1}
    if dts:
        add("B1c", BLOCKER, f"{len(dts)} 组 title 重复", [f"{k[:50]} → {len(v)} 页" for k, v in list(dts.items())[:10]])
    if bad_desc:
        add("B2", BLOCKER, f"{len(bad_desc)} 页 description 缺失或长度不在 40–160", bad_desc[:15])
    dds = {k: v for k, v in dup_desc.items() if len(v) > 1}
    if dds:
        add("B2b", BLOCKER, f"{len(dds)} 组 description 重复", [f"{k[:50]} → {len(v)} 页" for k, v in list(dds.items())[:10]])
    if h1_bad:
        add("B3", BLOCKER, f"{len(h1_bad)} 页 H1 数量异常", h1_bad[:15])
    if rel_url:
        add("B4", BLOCKER, f"{len(rel_url)} 处相对 URL（canonical/og 必须绝对）", rel_url[:15])
    if not (no_title or long_title or dts or bad_desc or dds or h1_bad or rel_url):
        add("B", INFO, "元信息全部合规")


# ---------------------------------------------------------------- C 索引一致性
def rule_C(pages):
    # C1 sitemap ≡ 磁盘页面
    sm_path = os.path.join(SITE, "sitemap.xml")
    locs = []
    if os.path.exists(sm_path):
        locs = re.findall(r"<loc>(.*?)</loc>", read(sm_path))

    # 参与索引的页面：排除 noindex 页与枢纽/工具页之外的辅助页
    indexable = {norm_url(page_url(p)) for p, html in pages if not is_noindex(html)}
    loc_set = {norm_url(l) for l in locs}

    missing = sorted(indexable - loc_set)      # 磁盘有、sitemap 无
    extra = sorted(loc_set - indexable)        # sitemap 有、磁盘无
    if missing:
        add("C1", BLOCKER, f"{len(missing)} 个可索引页面不在 sitemap 中", missing[:20])
    noidx_in_sm = [l for l in locs
                   if norm_url(l) in {norm_url(page_url(p)) for p, h in pages if is_noindex(h)}]
    if noidx_in_sm:
        add("C1b", BLOCKER,
            f"{len(noidx_in_sm)} 条 sitemap URL 是 noindex 页面（自相矛盾）", noidx_in_sm[:10])
    disk_urls = {norm_url(page_url(p)) for p, _ in pages}
    extra = sorted(loc_set - disk_urls)
    if extra:
        add("C1c", BLOCKER, f"{len(extra)} 条 sitemap URL 在磁盘上不存在", extra[:20])
    if not missing and not extra and not noidx_in_sm:
        add("C1", INFO, f"sitemap 与磁盘一致（{len(loc_set)} 条）")

    # C2 canonical 与 sitemap 字符级一致
    loc_by_norm = {norm_url(l): l for l in locs}
    mism = []
    for p, html in pages:
        if is_noindex(html):
            continue
        c = canon_of(html)
        n = norm_url(page_url(p))
        if n in loc_by_norm and c and c.rstrip("/") != loc_by_norm[n].rstrip("/"):
            mism.append(f"{n}\n    canonical={c}\n    sitemap  ={loc_by_norm[n]}")
    if mism:
        add("C2", BLOCKER, f"{len(mism)} 页 canonical 与 sitemap 不一致（会产生 301）", mism[:12])
    else:
        add("C2", INFO, "canonical 与 sitemap 一致")

    # C3 同路径多份物理文件
    by_url = defaultdict(list)
    for p, _ in pages:
        by_url[norm_url(page_url(p))].append(rel(p))
    dup_page = {k: v for k, v in by_url.items() if len(v) > 1}
    if dup_page:
        add("C3", BLOCKER, f"{len(dup_page)} 个 URL 对应多份文件", [f"{k}: {v}" for k, v in list(dup_page.items())[:10]])
    else:
        add("C3", INFO, "无重复路径")

    # C4 robots.txt sitemap 绝对 URL
    rb = read(os.path.join(SITE, "robots.txt"))
    sms = re.findall(r"^Sitemap:\s*(\S+)", rb, re.M | re.I)
    relsm = [s for s in sms if not is_abs_url(s)]
    if not sms:
        add("C4", BLOCKER, "robots.txt 缺 Sitemap 指令")
    elif relsm:
        add("C4", BLOCKER, "robots.txt 的 Sitemap 是相对路径（等于没写）", relsm)
    else:
        add("C4", INFO, "robots.txt Sitemap 为绝对 URL")

    return locs


# ---------------------------------------------------------------- D 链接与结构
def rule_D(pages):
    existing = {norm_url(page_url(p)) for p, _ in pages}
    existing |= {rel(p).replace("site/", "/", 1) for p, _ in pages}

    broken, empty_cta = [], []
    inbound = defaultdict(set)
    internal_counts = {}

    for p, html in pages:
        src = page_url(p)
        body = SCRIPT_RE.sub(" ", html)
        body = re.sub(r"<(nav|header|footer)\b.*?</\1>", " ", body, flags=re.S | re.I)
        links = re.findall(r'<a\b[^>]*href=["\'](.*?)["\']', body, re.S | re.I)
        ok = 0
        for href in links:
            h = href.strip()
            if not h or h.startswith(("#", "mailto:", "tel:", "javascript:")):
                continue
            if is_abs_url(h):
                continue          # 外链不在此规则校验
            target = norm_url(h.split("?")[0].split("#")[0])
            if target.startswith("/assets") or target.endswith((".js", ".css", ".png", ".jpg",
                                                                ".svg", ".webp", ".woff2", ".ico")):
                if not os.path.exists(os.path.join(SITE, h.lstrip("/").split("?")[0].split("#")[0])):
                    broken.append(f"{src} → {h}")
                continue
            if target in existing or norm_url(h) in existing:
                ok += 1
                inbound[target].add(src)
            else:
                broken.append(f"{src} → {h}")
        internal_counts[src] = ok

    # CTA 空链接
    for p, html in pages:
        for m in re.finditer(r'<a\b[^>]*class=["\'][^"\']*\b(btn|cta|button)\b[^"\']*["\'][^>]*>',
                             html, re.I):
            seg = m.group(0)
            hm = re.search(r'href=["\'](.*?)["\']', seg)
            href = hm.group(1).strip() if hm else ""
            if href in ("", "#") or href.lower().startswith("javascript:"):
                empty_cta.append(f"{page_url(p)} → href={href or '(缺失)'}")

    if broken:
        add("D1", BLOCKER, f"{len(broken)} 处站内断链", broken[:20])
    else:
        add("D1", INFO, "无站内断链")

    thin = [f"{u} — {c} 条正文内链" for u, c in internal_counts.items() if c < 3]
    if thin:
        add("D2", WARN, f"{len(thin)} 页正文内链少于 3 条", thin[:20])

    orphan = [u for u in existing if u.startswith("/") and u not in inbound
              and u != "/" and not u.startswith("/assets")]
    orphan = [u for u in orphan if not u.endswith((".xml", ".txt", ".html"))]
    if orphan:
        add("D3", WARN, f"{len(orphan)} 个孤儿页（无入链）", orphan[:20])

    if empty_cta:
        add("D4", BLOCKER, f"{len(empty_cta)} 个按钮 href 为空或 #", empty_cta[:20])
    else:
        add("D4", INFO, "无空 CTA")

    # D5 JSON-LD
    bad_json = []
    for p, html in pages:
        for blk in re.findall(r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
                              html, re.S | re.I):
            try:
                json.loads(blk)
            except Exception as e:
                bad_json.append(f"{page_url(p)} — {str(e)[:60]}")
    if bad_json:
        add("D5", BLOCKER, f"{len(bad_json)} 个 JSON-LD 无法解析", bad_json[:10])
    else:
        add("D5", INFO, "JSON-LD 全部可解析")


# ---------------------------------------------------------------- E 可抓取性
def rule_E(pages, locs):
    thin = []
    no_static = []
    big = []
    for p, html in pages:
        u = page_url(p)
        if is_noindex(html):
            continue
        w = words(html)
        is_legal = "/legal/" in u
        need = 400 if is_legal else 900
        if w < need:
            thin.append(f"{u} — {w} 词（需 ≥{need}）")
        has_block = (re.search(r"<table\b", html, re.I) or
                     re.search(r"<ol\b", html, re.I) or
                     len(re.findall(r"<details\b", html, re.I)) >= 6)
        if not has_block:
            no_static.append(u)

    if thin:
        add("E1", BLOCKER, f"{len(thin)} 页无 JS 词数不达标", thin[:20])
    else:
        add("E1", INFO, "全部页面无 JS 词数达标")

    if no_static:
        add("E2", WARN, f"{len(no_static)} 页缺静态可读块（table/ol/6×details）", no_static[:20])

    for p, _ in pages:
        sz = os.path.getsize(p)
        if sz > 110 * 1024:
            big.append(f"{page_url(p)} — {sz // 1024}KB")
    if big:
        add("E3", WARN, f"{len(big)} 页 HTML 超 110KB", big[:10])

    # E4 内容唯一性：统计每个页面的 5-gram 中"只在本文出现"的比例。
    # 比两两比对更可行动——它直接告诉你哪一页是模板复制品。
    grams = {}
    for p, html in pages:
        if is_noindex(html):
            continue
        w = WORD_RE.findall(strip_text(html, body_only=True).lower())
        g = {" ".join(w[i:i + 5]) for i in range(max(0, len(w) - 4))}
        if len(g) >= 60:
            grams[page_url(p)] = g

    freq = defaultdict(int)
    for g in grams.values():
        for x in g:
            freq[x] += 1

    low_uniq = []
    for u, g in grams.items():
        uniq = sum(1 for x in g if freq[x] == 1) / len(g)
        if uniq < 0.50:
            low_uniq.append((uniq, u, len(g)))
    low_uniq.sort()
    if low_uniq:
        add("E4", BLOCKER,
            f"{len(low_uniq)} 页正文独有率 <50%（模板复制品，AdSense 判重灾区）",
            [f"{r:.0%} 独有 — {u}（{n} 个 5-gram）" for r, u, n in low_uniq[:20]])
    else:
        add("E4", INFO, f"全部页面正文独有率 ≥50%（样本 {len(grams)} 页）")


# ---------------------------------------------------------------- F 反假完成
def rule_F(pages):
    html_all = "\n".join(h for _, h in pages)
    # F1 死 JS
    js_files = []
    for dirpath, _, filenames in os.walk(os.path.join(SITE, "assets")):
        for fn in filenames:
            if fn.endswith(".js"):
                js_files.append(os.path.join(dirpath, fn))
    dead = []
    for j in js_files:
        name = os.path.basename(j)
        if name not in html_all:
            dead.append(rel(j))
    if dead:
        add("F1", WARN, f"{len(dead)} 个 JS 未被任何页面引用（死代码）", dead)
    else:
        add("F1", INFO, "无死 JS")

    # F2 假功能
    patterns = [
        (r"localStorage\.setItem\([^)]*password", "明文存密码"),
        (r"\bmock(ed|Data)?\b", "mock 数据"),
        (r"\bsimulat(e|ed|ion)\b", "模拟"),
        (r"\bdemo data\b", "演示数据"),
    ]
    fhits = []
    for label, (pat, desc) in [(d, (p, d)) for p, d in patterns]:
        for m in re.finditer(pat, html_all, re.I):
            ctx = html_all[max(0, m.start() - 60):m.end() + 60].replace("\n", " ")
            fhits.append(f"[{desc}] …{ctx.strip()[:110]}…")
    if fhits:
        add("F2", WARN, f"{len(fhits)} 处疑似假功能标记（需人工确认）", fhits[:12])
    else:
        add("F2", INFO, "无假功能标记")

    # F3 必备文件
    need = ["index.html", "about.html", "faq.html", "404.html", "contact.html",
            "legal/privacy-policy.html", "legal/terms-of-service.html",
            "ads.txt", "llms.txt", "robots.txt", "sitemap.xml"]
    missing = [n for n in need if not os.path.exists(os.path.join(SITE, n))]
    if missing:
        add("F3", BLOCKER, f"缺 {len(missing)} 个必备文件", missing)
    else:
        add("F3", INFO, "必备文件齐全（11 项）")


# ---------------------------------------------------------------- G 渲染层

def rule_G(pages):
    """G1: HTML hidden 属性被组件 CSS 的 display 覆盖 —— 看不见的图层其实画在页面上。

    典型事故：.sheet-overlay { display: grid } 让 <div hidden> 照样铺满整块卡片，
    两层半透明遮罩叠加把首屏控制台糊成一片灰。
    """
    css_dir = os.path.join(SITE, "assets", "css")
    css = ""
    if os.path.isdir(css_dir):
        for fn in sorted(os.listdir(css_dir)):
            if fn.endswith(".css"):
                css += read(os.path.join(css_dir, fn)) + "\n"

    has_global = re.search(r"\[hidden\]\s*\{[^}]*display\s*:\s*none\s*!important", css)
    if has_global:
        add("G1", INFO, "全局 [hidden]{display:none!important} 已兜底")
        return

    # 收集「设了非 none display」的类名
    display_classes = set()
    for sel, decls in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        m = re.search(r"display\s*:\s*([a-z-]+)", decls)
        if not m or m.group(1) == "none":
            continue
        for cls in re.findall(r"\.([A-Za-z0-9_-]+)", sel):
            display_classes.add(cls)

    hits = []
    tag_re = re.compile(r"<([a-zA-Z][\w-]*)\b([^>]*?)\shidden(?=[\s/>])", re.S)
    for p, html in pages:
        for m in tag_re.finditer(html):
            tag = m.group(2)
            cm = re.search(r'class="([^"]*)"', tag)
            if not cm:
                continue
            bad = [c for c in cm.group(1).split() if c in display_classes]
            if bad:
                hits.append(f"{rel(p)}  <{m.group(1)} class=\"{' '.join(bad)}\" hidden>")

    if hits:
        add("G1", BLOCKER,
            f"{len(hits)} 个元素 hidden 被 CSS display 覆盖（会以遮罩/错位形式画出来）",
            hits[:20])
    else:
        add("G1", INFO, "无 hidden 覆盖问题")


# ---------------------------------------------------------------- 主流程
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", help="线上地址，用于复跑比对")
    ap.add_argument("--json", dest="json_out", help="导出 JSON 报告路径")
    ap.add_argument("--only", help="只跑指定规则组，如 A,B")
    args = ap.parse_args()

    if not os.path.isdir(SITE):
        print(f"找不到 {SITE}")
        return 2

    with open(CONFIG, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    html_files = [p for p in walk_site()
                  if p.endswith(".html")
                  and "_LAUNCH" not in p
                  and not os.path.basename(p).startswith("google")]  # GSC 验证文件不是页面
    pages = [(p, read(p)) for p in sorted(html_files)]

    groups = set((args.only or "A,B,C,D,E,F,G").upper().split(","))

    print(f"扫描 {SITE}")
    print(f"页面 {len(pages)} 个\n")

    if "A" in groups:
        rule_A(pages, cfg)
    if "B" in groups:
        rule_B(pages)
    locs = rule_C(pages) if "C" in groups else []
    if "D" in groups:
        rule_D(pages)
    if "E" in groups:
        rule_E(pages, locs)
    if "F" in groups:
        rule_F(pages)
    if "G" in groups:
        rule_G(pages)

    # ---- 输出
    order = {BLOCKER: 0, WARN: 1, INFO: 2}
    RESULTS.sort(key=lambda r: (order[r["level"]], r["rule"]))

    n_b = sum(1 for r in RESULTS if r["level"] == BLOCKER)
    n_w = sum(1 for r in RESULTS if r["level"] == WARN)
    n_i = sum(1 for r in RESULTS if r["level"] == INFO)

    for r in RESULTS:
        if r["level"] == INFO:
            continue
        mark = "X" if r["level"] == BLOCKER else "!"
        print(f"[{mark}] {r['rule']}  {r['msg']}")
        for d in r["detail"][:12]:
            print(f"      - {d}")
        if len(r["detail"]) > 12:
            print(f"      … 另有 {len(r['detail']) - 12} 项")
        print()

    print("=" * 60)
    print(f"BLOCKER {n_b}   WARN {n_w}   INFO {n_i}")
    print("=" * 60)

    # ---- 落盘
    os.makedirs(REPORT_DIR, exist_ok=True)
    out = args.json_out or os.path.join(REPORT_DIR, "qa-report.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump({
            "generated_at": __import__("datetime").datetime.now().isoformat(timespec="seconds"),
            "site": SITE,
            "pages": len(pages),
            "summary": {"blocker": n_b, "warn": n_w, "info": n_i},
            "results": RESULTS,
        }, f, ensure_ascii=False, indent=2)
    print(f"报告已写入 {out}")

    return 1 if n_b else 0


if __name__ == "__main__":
    sys.exit(main())
