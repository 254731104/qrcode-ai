# QR Code AI — 网站逆向复刻

> ## 🚀 上线前必读
> **所有 `__XXX__` 占位符必须替换成真实值。** 配置文件：`site.config.json`
> 逐项清单：[`site/_LAUNCH_CHECKLIST.md`](site/_LAUNCH_CHECKLIST.md)
> 扫描命令：`python _recon/config.py`

| 项 | 内容 |
|---|---|
| 目标站点 | `https://qrcode-ai.com/`（Nuxt 3 SSR 应用，英文版 `/en-US`） |
| 复刻产物 | `site/` — **135 个页面**（含 93 个类型落地页 + 10 个条码格式页 + 2 个分类入口）+ 纯静态资源 |
| 逆向方式 | HTML/CSS 抓取 + 设计令牌提取 + JS chunk 分析 + 行为重建 |
| 品牌主色 | `#005EFF`（原站 CSS 变量 `--primary`） |
| 字体 | Gabarito（正文/UI）· TWK Issey（衬线）· Geist Mono（等宽），均取自原站 woff2 |
| 视觉签名 | `superellipse(1.4)` 超椭圆圆角（按钮/输入框）、`superellipse(1.25)`（容器） |
| 验证状态 | 8 套自动化测试全部通过；站点审计 10516 个本地引用 0 断链 |

## 0. 占位符体系（2026-10-29 新增）

原先 116 处品牌硬编码散落在 8 个构建脚本里，现已收敛为单一配置源：

| 文件 | 作用 |
|---|---|
| `site.config.json` | **唯一事实源**：品牌名、域名、AdSense ID、法定主体、定价、法律实体 |
| `_recon/config.py` | 配置加载器 + 占位符扫描 |
| `_recon/brand.py` | `brandify()` 统一替换品牌串；`site_url()` 生成绝对地址 |

改 `site.config.json` 一个文件 → 全站 135 个页面自动跟着变。

**P0 修复记录**（2026-10-29）

| 原问题 | 修复 |
|---|---|
| 全部页面 canonical 指向原站 → 本站不会被收录 | 改走 `__SITE_URL__` |
| `ads.txt` 冒用原站 `pub-4777085562103932` | 改为配置驱动，默认不生成 |
| 品牌标识全为 "QR Code AI" / `@QRCODEAI` | 全部走 `__NAME__` |
| 定价页编造 Free/$9/$29（源自线上 404 页） | 按实测重建：$14.99 / $89.99 / $89.99 + 真实免费层额度 |
| 正文用衬线字体（与原站相反） | 恢复 Gabarito 为正文，TWK Issey 降为编辑体 |
| 缺 `superellipse` 视觉签名 | 新增 `site/assets/css/types.css` |
| 无 JSON-LD / 无 hreflang / 运行时注入 hreflang | 构建期静态输出 |
| 28 URL / 48 locale → 28 URL / 6 locale | 扩展到 135 URL，locale 矩阵化就绪 |

## 0.1 构建链

```bash
# 全量重建（按顺序）
for s in build build_home build_legal build_auth build_dashboard \
         build_types build_types2 build_indexes build_seo; do
  python _recon/$s.py
done

# 校验
python _recon/audit.py            # 站点完整性 → AUDIT PASS
python _recon/config.py           # 占位符扫描
node tests/test-qr.js             # 二维码算法
```

---

完整的逐项核对清单见 [`AUDIT-CHECKLIST.md`](AUDIT-CHECKLIST.md)。

## 一、页面清单（135 个页面）

| 页面 | 文件 | 说明 |
|---|---|---|
| 首页 | `index.html` | Hero、品牌墙、三模式介绍、数据计数、8 项功能、22 个类型入口、竞品对比、FAQ |
| 二维码生成器 | `qr-code.html` | 完整编辑器 + 3 步说明 + 实时扫码分析面板 + FAQ |
| 自定义二维码 | `custom-qr-code.html` | 定制编辑器 + 使用场景 + 6 个平台工具 + FAQ |
| QR 艺术码 | `qr-code-art.html` | AI 提示词生成 + 图片模式 + 本地程序化背景 |
| 模板库 | `templates.html` | 12 个可筛选模板 + 模板说明 |
| 功能总览 | `features.html` | 8 项功能详解 + 工作流工具 |
| 定价 | `pricing.html` | Free / Pro / Team 三档 + 能力对照表 + FAQ |
| 条形码生成器 | `barcode-generator.html` | 10 种 symbology 说明 + 编辑器 |
| UTM 构建器 | `utm-builder.html` | 5 参数实时拼接 + 参数对照 + 一键转二维码 |
| 深链生成器 | `deep-link-generator.html` | App URI + Web 回退 + iOS/Android 通用链接 |
| 上下文路由 | `contextual-routing.html` | 按平台/安装状态分流 + 路由规则说明 |
| 应用下载链接 | `app-download-link.html` | 双商店链接 + 平台偏好 + 最佳实践 |
| 自定义域名 | `custom-domain-name.html` | 域名 + slug 生成 + DNS 记录表 |
| 团队工作区 | `team-workspaces.html` | 邀请表单 + 品牌预设锁定 + 角色权限表 |
| 网址短链 | `url-shortener.html` | 短链生成 + 自定义 slug |
| 扫码分析 | `tracking.html` | 计数动画、国家榜、设备分布、CSV 导出 |
| 联盟计划 | `affiliate-program.html` | 申请表单 + 三档佣金表 |
| 联系我们 | `contact.html` | 表单校验 + 支持渠道卡片 |
| 登录 | `sign-in.html` | Google 登录 + 邮箱登录（对应 `app.qrcode-ai.com`） |
| 注册 | `sign-up.html` | Google 注册 + 邮箱注册 + 密码强度条 |
| 后台 | `dashboard.html` | 登录后工作台：统计卡 + 扫码图表 + 二维码列表 + 5 个子视图 |
| 法律页 ×8 | `legal/*.html` | 隐私政策、服务条款、DPA、子处理方、许可、SLA、滥用举报、联盟条款 |

**类型落地页（93 个 QR 类型 + 10 个条码格式）**

| 分类 | 数量 | 说明 |
|---|---|---|
| QR 类型页 | 93 | 每个类型独立 title/desc/H1/正文/步骤/FAQ/JSON-LD，平均 708 词，段落全唯一 |
| 条码格式页 | 10 | Code 128 / EAN-13 / EAN-8 / UPC-A / UPC-E / Code 39 / ITF-14 / GS1-128 / ISBN / Data Matrix |
| 分类入口页 | 2 | `/qr-code-generator/` 与 `/barcode-generator/` |

**附属文件**：`sitemap.xml`（**135 条 URL**）、`robots.txt`、`ads.txt`（配置驱动，默认不生成）、`google5aa71d56b18699db.html`（⚠️ 需换成自己的 GSC 文件）

---

## 二、演示账号（本地）

| 邮箱 | 密码 | 角色 | 可见范围 |
|---|---|---|---|
| `admin@qrcode-ai.com` | `admin123` | **Super admin** | 全部视图，含 **Team**（成员管理） |
| `demo@qrcode-ai.com` | `demo123` | Member | 除 Team 外的全部视图 |

> 登录页底部有「Demo accounts — click to fill」卡片，点一下自动填入。
> 任何其他邮箱 + 任意密码会**自动创建 member 账号**，方便试不同身份。

**这些账号存在哪**：纯 `localStorage`，键为 `qrcode-ai-users`（账号表）和 `qrcode-ai-session`（当前会话）。清浏览器数据即清空。**没有任何请求发往服务器**，也不存在真正的权限校验 —— 前端隐藏 ≠ 安全，仅用于演示交互流程。

**会话机制**：
- `session.js` 负责账号与令牌；`auth.js` 在提交时做**真实的凭证比对**（密码错会报错）
- `dashboard.js` 顶部有**路由守卫**：无会话直接 `location.replace('/sign-in.html')`
- 已登录再访问登录/注册页会被自动送回 dashboard
- 登出清空令牌并跳回登录页

**后台功能**（全部本地可用）：

| 功能 | 说明 |
|---|---|
| 统计卡 | 4 张（QR 码数 / 总扫码 / 动态码 / 触达国家），进入时数字滚动动画 |
| 扫码图表 | 14 天柱状图，悬停显示具体数值 |
| 二维码列表 | 8 条种子数据，每行渲染**真实可扫的 QR 缩略图**（调用 qr-core.js） |
| 搜索 / 筛选 | 按名称、ID、类型实时搜索；按动态/静态筛选 |
| 新建 | 对话框填写名称 + 类型 + 动态开关，实时校验 |
| 编辑 | 重命名 |
| 删除 | 二次确认后删除 |
| 下载 | 调用 QR 引擎导出该条的 PNG |
| 5 个子视图 | QR Codes / Analytics（国家榜+设备分布）/ Folders / Team（仅超管）/ API / Settings |
| 数据持久化 | 增删改写入 `qrcode-ai-codes`，刷新不丢 |

**响应式**：900px 以下侧边栏变抽屉（汉堡按钮唤出），640px 以下统计卡单列。

> ⚠️ 认证页与 dashboard 均为 `noindex`，并已在 `robots.txt` 中 `Disallow` —— 不进入索引排名。

---

## 二、认证页说明

原站的登录不在主站路径下，而是独立的 **app 子域** `https://app.qrcode-ai.com`（主站 "My Account" 按钮指向该处）。该子域为登录后的 dashboard，未登录时 SSR 直接下发 dashboard 骨架，登录表单本身由客户端渲染 —— 因此无法通过抓 HTML 拿到，复刻规格依据你提供的截图 + 已提取的主站设计令牌（深色主题、`--card` 卡片、圆角 28px、绿色勾选 `#34d399`）。

**布局**：居中双栏卡片（最大 560px），左栏 = 品牌区 + Google 按钮 + `or` 分隔线 + 邮箱框 + 辅助链接；右栏 = 7 条绿色勾选特性 + `Trusted by +500K creators worldwide` + 3 个品牌 logo。900px 以下折叠为单栏。

**交互**：
- Google 按钮与邮箱表单均带 loading 态（按钮内嵌 spinner）
- 邮箱格式校验、必填校验，失焦即时报错并聚焦首个错误项
- 注册页额外校验密码 ≥8 字符，并实时显示强度条（弱/一般/好/强）
- 明暗主题切换与全站一致（localStorage 持久化）
- 提交为本地模拟：1.1s 后 Toast 反馈并清空表单，**不发送任何请求、不创建会话**

> ⚠️ 认证页为 `noindex`，不会进入 sitemap 索引排名（`sign-in.html` 优先级 0.3，`sign-up.html` 0.6）。

---

## 二、功能清单

### 二维码引擎（`qr-core.js`，从 ISO/IEC 18004 规范自行实现）
- **编码**：Model 2，版本 1–40，numeric / alphanumeric / byte 三种模式自动择优
- **纠错**：L / M / Q / H 四级
- **掩码**：8 种掩码全量评估，按 ISO 惩罚规则自动选优
- **渲染**：5 种模块形状（方形/圆角/圆点/菱形/星形）、3 种定位图形、7 种外轮廓（含心形/花形）、Logo 叠加、渐变色支持
- **导出**：PNG（512px / 1024px）、SVG、JPEG、EPS、打印

### 内容类型（59 种）
URL、纯文本、多行文本、Email、SMS、电话、地理位置、MeCard、WiFi、vCard、联系人、WhatsApp、Instagram、Facebook、TikTok、TikTok Shop、YouTube、X/Twitter、LinkedIn、Snapchat、Discord、Telegram、Twitch、SoundCloud、Spotify、LINE、PayPal、Bitcoin、Ethereum、PIX、活动日程、菜单、PDF、图片库、Google Form、预订页、Calendly、Amazon、Etsy、应用商店、Google Maps / Drive / Docs / Slides / Reviews、GitHub、应用下载链接、深链、上下文路由、短链、UTM、Code 128、Code 39、EAN-13、UPC-A、Data Matrix、彩蛋。

### 全站交互
明暗主题切换（localStorage 持久化 + 首屏防闪烁脚本）、桌面悬停下拉导航、移动端抽屉导航（两级折叠 + 遮罩 + ESC 关闭）、FAQ 手风琴、Toast 通知、客服浮窗与表单校验、模板分类筛选、剪贴板复制、滚动导航栏毛玻璃、表单实时校验与错误提示、深度链接参数（`?type=wifi&wifiSsid=...`）。

### 工具页计算器
UTM 拼接、深链/上下文路由/App 链接/自定义域名/短链构造（均支持一键转二维码）、CSV 导出、滚动数字动画、模拟实时扫码流。

---

## 二之二、Smart Links / Domains 模块（本轮新增）

**Smart Links** · `site/assets/js/links.js`

| 能力 | 说明 |
|---|---|
| 列表 | 名称 / 短链 / 目标 / 点击 / 状态 / 创建时间 + 行内操作 |
| 筛选 | 搜索（名称·slug·目标·标签）、状态（active·scheduled·expired·broken·archived）、文件夹、排序（最新·点击·名称）、分页 8/页 |
| 编辑器 | 名称 / 短码 / 目标 URL / 文件夹 / 5 个 UTM 参数 / iOS·Android 路由 / 多目的地 A-B / 密码 / 起止时间 / 标签 |
| 校验 | 名称必填、目标必填、短码重复拦截、UTM 覆盖查询串且保留 hash |
| 行操作 | 复制短链、分享（实时 QR + PNG/SVG 下载）、点击历史、克隆、归档/恢复、删除（二次确认） |
| 批量 | CSV 导出（14 列）/ 导入（引号·逗号·换行全支持） |
| 状态机 | `archived > scheduled > expired > broken > active` |

**Domains** · `site/assets/js/domains.js`

| 能力 | 说明 |
|---|---|
| 列表 | 域名 / 状态徽章 / CNAME 记录 / 验证时间 + 行内操作 |
| 添加 | 子域 + 根域分列输入，实时预览主机名，域名合法性 + 重复校验 |
| DNS 记录 | 按域名生成 CNAME（→ qr.example.com）+ TXT（`_qra-verify.<host>`） |
| 验证 | 分步日志（解析 CNAME → 匹配 TXT → 签发证书），pending → active/failed |
| 根域重定向 | 独立对话框，校验 http(s) 协议 |
| 其他 | 设为默认域（互斥）、归档/恢复、移除 |

**分层结构**：`ws-logic.js`（纯函数业务规则，可单测）→ `ws-ui.js`（共享对话框/菜单/复制/下载）→ `links.js` / `domains.js`（视图编排）。

## 二之三、首页控制台 · 三个 Tab 是三套独立工具

原先三个 Tab 只是静态按钮，**内容完全相同**。现已拆成三套独立面板（`site/assets/js/console.js` + `console-data.js`）。

| Tab | 内容类型 | 专属字段 | 预览区 |
|---|---|---|---|
| **QR Codes** | 35 种 payload 类型（前 6 + View More 全量抽屉） | 目标值、配色、Logo 上传、3 种风格（Custom / Image / QR Art） | 实时二维码 + 可扫性彩虹条 + 6 种导出格式 |
| **Smart Links** | 20 种目标类型（website / PDF / App Store / form / WhatsApp / Telegram / YouTube / Spotify / Twitch / GitHub / X / Discord / Google Reviews / Maps / gallery / coupon / feedback / menu / message / MP3） | 短码、标题、描述、**5 个工具**（UTM / Expiration / Password / A-B test / Destinations）、社交预览 | 手机框预览 + 社交平台切换 + 链接卡片 |
| **Barcodes** | 10 种 symbology（Code 128 / EAN-13 / EAN-8 / UPC-A / UPC-E / Code 39 / ITF-14 / ISBN / GS1-128 / Data Matrix） | Value / GTIN / ISBN / AI、前景背景色、可读文字开关、Margin | 实时条码 + 可扫性条 |

**文案依据**：全部字段名、占位符、错误提示取自原站 `en-US` i18n 字典 chunk（`Make a Smart Link from website URL`、`Choose a barcode symbology`、`13 digits, for example 4006381333931`、`Code 128 supports up to 80 characters` 等），非自拟。

**校验规则**：按类型分派 —— URL 校验、email 格式、电话号码、EAN/UPC 位数、Code 39 字符集、ISBN 格式、GS1-128 AI 数量上限 8。

## 三、与原站的差异（需确认项）

| # | 项目 | 原站 | 本复刻 | 说明 |
|---|---|---|---|---|
| 1 | **QR Art 生成** | 调用托管 AI 服务生成艺术背景 | 本地程序化生成：由提示词哈希驱动的确定性 PRNG + 5 套配色 | 无外部 AI 调用；视觉效果是等价实现而非同一模型输出 |
| 2 | **短链/路由域名** | `qr.example.com` 真实解析服务 | 字符串拼接出的 `qr.example.com/go?...` | 不注册任何真实短链，纯前端演示 |
| 3 | **扫码分析数据** | 服务端真实事件 | 全部为模拟数据（国家/设备/时间） | 页面已标注"simulated"；布局与字段结构对齐 |
| 4 | **表单提交** | 真实后端 | 前端校验 + Toast 提示，不发送 | 所有表单标注 "local demo" |
| 5 | **定价/联盟** | 真实付费与结算 | 仅展示结构，无支付 | `ads.txt` 保留原站发布商 ID |
| 6 | **社交链接** | 指向真实主页 | 占位 `href="#"` | 需替换为实际账号地址 |
| 7 | **登录态** | 完整账户体系 | 账号、会话、路由守卫、角色门控齐全，但全部在 localStorage | 前端演示级，**无服务端校验**，接后端即可替换 |
| 8 | **App 仪表盘** | `app.qrcode-ai.com` 后台（编辑器 + 真实数据） | 已复刻工作台结构（列表/图表/统计/团队），但**按自设信息架构**，非原站逐项还原 | 原站 dashboard 登录后 SSR 下发，抓不到实质布局 |
| 9 | **60 种类型** | 60 种 | 59 种 | 未单独建页的次要类型合并进编辑器选择器 |
| 10 | **导航栏 Pricing** | 存在 | 存在 | 原站 `/en-US` 首页未直接暴露该入口，按 footer 结构补齐 |
| 11 | **法律页正文** | 官方文本 | 等效撰写的同类条款 | 结构与条款类型对齐，非逐字复制 |
| 12 | **条码编码** | 独立 symbology 引擎 | 统一用 QR 引擎承载 payload | 页面已说明各格式的字符集与校验位要求 |
| 13 | **竞品对比数据** | 官方声明 | 基于公开产品页整理，已标注观察时间 | 可能随竞品变化而过期 |

---

## 四、本地运行方式

**方式一：直接双击**
```
site/index.html
```
纯静态、零依赖，可直接用浏览器打开。

**方式二：本地服务器（推荐，可测试全部功能）**
```bash
cd site
python -m http.server 8899
# 浏览器打开 http://127.0.0.1:8899/
```

> 说明：部分浏览器对 `file://` 协议下的剪贴板 API 有限制，用本地服务器打开可获得完整体验。

**部署**：整个 `site/` 目录可直接上传 Cloudflare Pages / Netlify / GitHub Pages，无需构建。

---

## 五、验证结果

| 测试 | 命令 | 结果 |
|---|---|---|
| QR 算法正确性 | `node tests/test-qr.js` | ALL PASS（11 组编码用例 + 结构断言） |
| 运行时冒烟 | `node tests/runtime-test.js` | RUNTIME PASS（渲染、形状、SVG、错误处理） |
| 编辑器交互 | `node tests/editor-test.js` | EDITOR PASS（59 类型、校验、payload 构建） |
| 会话与账号 | `node tests/session-test.js` | SESSION PASS（12 项：播种/登录/密码错误/自建账号/注册冲突/角色门控/持久化/登出） |
| Smart Links / Domains 规则 | `node tests/links-domains-test.js` | 45 项 PASS（slug/UTM/路由/状态机/CSV/域名校验/DNS 记录） |
| 工作台模块集成 | `node tests/workspace-modules-test.js` | 22 项 PASS（列表渲染/搜索/筛选/排序/编辑/校验/分享/DNS/重定向） |
| 首页三 Tab 控制台 | `node tests/console-tabs-test.js` | 36 项 PASS（三 Tab 切换/各自字段/校验/目录完整性） |
| 站点完整性 | `python _recon/audit.py` | AUDIT PASS（2058 个本地引用 0 断链、无重复 ID、SEO 字段齐全） |
| **独立解码回环** | `node tests/dump_qr.js` + `python _recon/verify_qr.py` | **14/14 PASS** |

独立验证器用 Python 独立实现了格式信息解析、8 种掩码逆变换、块去交织和完整数据解码，能正确还原原始 payload —— 覆盖 v1–v37、四个纠错等级、URL/数字/字节/中文/vCard/WiFi 多种载荷。

### 验证过程中发现并修复的 3 个致命缺陷

| # | 缺陷 | 影响 | 根因 |
|---|---|---|---|
| 1 | 之字形数据放置顺序错误 | **所有**二维码无法被扫码器识别 | 遍历方向切换位置写错，退化为死循环 |
| 2 | EC 分块表数据错误 | 版本 ≥3 的多块二维码全部损坏 | 手工誊写规范表格时多处数值出错，改为按 ISO Table 1/13-22 程序化推导，160 行全部校验通过 |
| 3 | 格式信息位序错误 | 掩码/EC 参数被解码器误读 | 第二副本的分界位索引偏差（bit 7 归属错误） |

> 这三个缺陷靠肉眼审查无法发现，是独立解码器交叉验证抓出来的。若只跑"能生成二维码"的正向测试，这三个 bug 都会漏过。

---

## 六、目录结构

```
01 qrcode-ai-new-new/
├── site/                      ← 复刻产物（可直接部署）
│   ├── *.html                 ← 29 个页面（另含 1 个 GSC 验证文件，共 30 个 .html）（含登录/注册/后台）
│   ├── legal/                 ← 8 个法律页
│   └── assets/
│       ├── css/tokens.css     ← 设计令牌（明暗双主题）
│       ├── css/site.css       ← 布局与组件（含 4 个响应式断点）
│       ├── css/auth.css       ← 认证页样式
│       ├── js/qr-core.js      ← QR 编码引擎（无依赖）
│       ├── js/dm-core.js       ← Data Matrix ECC-200 引擎（无依赖）
│       ├── js/barcode-core.js  ← 10 种条码编码器（无依赖）
│       ├── js/qr-generator.js ← 编辑器
│       ├── js/qr-art.js       ← 艺术模式
│       ├── js/tools.js        ← 工具页
│       ├── js/app.js          ← 全站交互
│       ├── js/auth.js         ← 登录/注册逻辑
│       ├── js/session.js      ← 演示账号与会话
│       ├── js/ws-logic.js       ← 业务规则（纯函数，可单测）
│       ├── js/ws-ui.js          ← 共享对话框/菜单/复制/下载
│       ├── js/links.js          ← Smart Links 模块
│       ├── js/domains.js        ← Domains 模块
│       ├── css/dashboard.css   ← 后台样式
│       ├── css/workspace-modules.css ← 表格/对话框/表单/菜单
│       ├── fonts/             ← 7 个 woff2（Gabarito + TWK Issey）
│       └── img/               ← logo、品牌图、示意图
├── tests/                     ← 自动化测试（含 session-test.js）
├── _recon/                    ← 逆向记录与构建脚本
│   ├── *.html                 ← 原站页面快照（27 个）
│   ├── entry.css              ← 原站完整样式表（175KB）
│   ├── verify_qr.py           ← 独立解码验证器
│   ├── build*.py              ← 页面生成脚本
│   └── audit.py               ← 站点完整性审计
└── README.md                  ← 本文件
```

---

## 七、复用的原站资产

| 资产 | 来源 | 说明 |
|---|---|---|
| 7 个 woff2 字体 | 原站 `/_nuxt/` | Gabarito 全字重 + TWK Issey，均为可再分发的开放字体 |
| Logo SVG | 原站页脚内联 | 已本地化为 `assets/img/logo.svg` |
| 14 张品牌 logo（WebP） | `assets.qrcode-ai.com/global/brand-logos/` | 用于"信任品牌"展示条 |
| 8 张示意图（WebP） | `assets.qrcode-ai.com/index/` | Hero 与功能区配图 |

**文案**：导航、标题、正文、FAQ、价格表等均为原站真实文本，通过 HTML 解析提取；法律页为等效撰写的同类条款。
