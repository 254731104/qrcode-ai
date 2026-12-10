# -*- coding: utf-8 -*-
"""
apply_branding.py — 把真实品牌/域名值一次性铺到所有构建产物。

用法： python _recon/apply_branding.py

设计要点：
  * 映射集中在顶部，将来有真实品牌名/正式域名时改这里重跑即可。
  * 只做静态替换，不触碰 brand-fill.js 的 TOKEN 常量与 i18n 的 __BRAND__/__I18N__
    变量名（它们是运行时机制，替换会破坏词典与兜底逻辑）。
  * 联系邮箱暂无：把 mailto 链接改为站内 contact 页，避免编造邮箱或触发 A3。
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
CFG = ROOT / "site.config.json"

# ---- 真实值 ----------------------------------------------------------------
BRAND = "QRCode AI"                       # 无品牌名 -> 用站点功能名（与原站一致）
SITE_URL = "https://qrcode-ai-cxz.pages.dev"  # Cloudflare 分配域名
DESCRIPTION = (
    "Free QR code generator online with logo, brand colors and scan analytics. "
    "Create codes for links, WiFi, PDFs and contact cards, then export PNG, SVG or EPS."
)
TAGLINE = "AI-Powered QR Codes, Beautifully Simple"

MAP = {
    "__NAME__": BRAND,
    "__SITE_URL__": SITE_URL,
    "__BRAND_TWITTER__": "",              # 无社媒账号 -> 留空，不编造
    "__BRAND_DESCRIPTION__": DESCRIPTION,
    "__BRAND_TAGLINE__": TAGLINE,
    "__CONTACT_EMAIL__": "",              # 兜底：mailto 模式先替换，残留独立 token 清空
}

MAILTO_OLD = 'href="mailto:__CONTACT_EMAIL__">__CONTACT_EMAIL__</a>'
MAILTO_NEW = 'href="/contact.html">our contact page</a>'

STATIC_EXT = {".html", ".xml", ".txt", ".json"}

# ---- 1) 更新根目录 site.config.json（未来重建的唯一源）----------------------
cfg = json.loads(CFG.read_text(encoding="utf-8"))
cfg["brand"]["name"] = BRAND
cfg["brand"]["shortName"] = BRAND
cfg["brand"]["tagline"] = TAGLINE
cfg["brand"]["description"] = DESCRIPTION
cfg["brand"]["twitterHandle"] = ""
cfg["site"]["url"] = SITE_URL
cfg["adsense"]["publisherId"] = ""
cfg["adsense"]["enabled"] = False
cfg["affiliate"]["commissionPercent"] = "0"
cfg["legal"]["companyName"] = ""
cfg["legal"]["registeredAddress"] = ""
cfg["legal"]["contactEmail"] = ""
CFG.write_text(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# ---- 2) 静态产物：HTML / XML / TXT / JSON（跳过 JS）--------------------------
changed = []
for p in SITE.rglob("*"):
    if not p.is_file() or p.suffix.lower() not in STATIC_EXT:
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    o = s
    s = s.replace(MAILTO_OLD, MAILTO_NEW)   # 先处理整段 mailto 链接
    for tok, val in MAP.items():
        s = s.replace(tok, val)
    if s != o:
        p.write_text(s, encoding="utf-8")
        changed.append(p.relative_to(SITE).as_posix())

# ---- 3) 运行时配置 site-config.js 单独处理 ----------------------------------
jsc = SITE / "assets/js/site-config.js"
if jsc.exists():
    s = jsc.read_text(encoding="utf-8")
    for tok, val in MAP.items():
        s = s.replace(tok, val)
    jsc.write_text(s, encoding="utf-8")
    changed.append("assets/js/site-config.js")

# ---- 4) i18n 词典：把 __NAME__ 标记改为 i18n.js 实际识别的 __BRAND__ -----------
# i18n.js 只替换 __BRAND__，词典却写 __NAME__，导致 footer 版权等可见文本
# 残留字面占位符。统一标记让运行时替换生效。
for p in (SITE / "assets/i18n").glob("*.js"):
    s = p.read_text(encoding="utf-8", errors="ignore")
    if "__NAME__" in s:
        p.write_text(s.replace("__NAME__", "__BRAND__"), encoding="utf-8")
        changed.append(p.relative_to(SITE).as_posix())

print(f"已更新 {len(changed)} 个文件 + 根目录 site.config.json")
