# BUGLOG — 缺陷台账

> 规则：每条缺陷必须有「复现方式 + 影响面 + 修复方式 + 回归结果」。
> 没有跑过全量 `qa.py` 不允许标记为已修复。

当前基线：**BLOCKER 2 / WARN 6 / 页面 137**（2026-11-02 11:40）

---

## 已修复（12 项，commit ed6874e / 本轮）

| # | 级别 | 缺陷 | 根因 | 修复 | 回归 |
|---|---|---|---|---|---|
| 1 | P0 | canonical 带 `.html`，与 sitemap 不一致，每次抓取多一跳 301（25 页） | `head()` 直接拼 `path`，未做干净 URL 归一 | build_pages.py `head()` 去掉 `.html` 后缀 | C2 通过 |
| 2 | P0 | og:image 是相对路径，社交卡片全部裂图（131 页） | 模板硬编码相对路径 | 改为 `{SITE_URL}/assets/img/...` | B4 通过 |
| 3 | P0 | robots.txt `Sitemap:` 是相对路径，等于没写 | build_robots.py 写死 `/sitemap.xml` | 改用 `{SITE_URL}` 绝对 URL | C4 通过 |
| 4 | P0 | sitemap 缺枢纽页 `/qr-code-generator`，93 个类型页无父节点 | PAGES 清单漏项 | build_seo.py 补入 | C1 通过 |
| 5 | P0 | sitemap 收录 noindex 的 sign-in / sign-up（自相矛盾） | PAGES 清单未同步 noindex 决策 | 移出 sitemap | C1b 通过 |
| 6 | P0 | `/barcode-generator` 同时存在 `.html` 与 `/index.html` 两份文件，内容重复 | 两个 builder 各写一份 | 编辑器移到 `/barcode-generator/editor.html`，枢纽页独占 `/barcode-generator/` | C3 通过 |
| 7 | P0 | `yourbrand` 占位残留（2 处） | 模板示例文案未替换 | 改为 `yoursite` | A3 通过 |
| 8 | P0 | link-in-bio 与 linktree 两页 title 完全相同 | 复制类型定义时未改 title | 改写 linktree title | B1c 通过 |
| 9 | P0 | menu 页 description 165 字符（超 160） | 文案过长 | 精简至 132 | B2 通过 |
| 10 | P0 | 缺 about / faq / 404 / ads.txt / llms.txt | 从未生成 | 新增 `_recon/build_essentials.py`，原创撰写 | F3 通过 |
| 11 | P0 | ads.txt 被 build_seo.py 主动删除 | 设计为「未开通就不生成」 | 改为写注释占位文件（不含任何第三方 pub ID） | F3 通过 |
| 12 | P1 | sitemap `lastmod` 写死 2026-10-29，站点看起来停更 | 硬编码 | 改为构建当天日期 | 通过 |

**附带修正（质检器自身）**

| 项 | 原来的误报 | 修正 |
|---|---|---|
| A3 | 把 `placeholder="you@example.com"` 判为垃圾串（130 处误报） | 只检查 href / content 中的 example.com |
| D1 | 把 `/index.html` 判为断链（132 处误报） | URL 归一化时 `/index` → `/` |
| E4 | 把导航页脚计入正文，导致 8386 对页面"重复" | 改为按页统计 5-gram 独有率，并剔除 nav/header/footer |
| F3 | 按 `privacy.html` 查找，实际文件是 `legal/privacy-policy.html` | 改为实际文件名 |

---

## 视觉缺陷（首屏灰块，commit 待提交）

| # | 级别 | 缺陷 | 根因 | 修复 | 回归 |
|---|---|---|---|---|---|
| 13 | P0 | 首页首屏生成器面板整块发灰、内容模糊 | `.sheet-overlay { display: grid }` 覆盖了 HTML `hidden` 属性，两个未打开的抽屉遮罩（`rgba(12,12,18,.48)` + `blur(4px)`）叠在卡片上；同一原因导致 QR / Smart Links / Barcode 三个面板同时渲染 | site.css 重置区加 `[hidden] { display: none !important; }` | 新增 G1 规则，用 `site_preview_brand` 旧副本反向验证可检出 6 个元素 |

> 说明：这是「单条 CSS 覆盖全局属性」引发的连锁缺陷，一处修复同时解决遮罩、面板堆叠、字段误显三类现象。此类问题肉眼看着像"样式没做完"，实际是 DOM 语义被样式打断，只靠翻页面永远找不全，故固化为 G1 自动规则。

| 14 | P0 | 下拉菜单标题与描述挤成一行（"QR Code Generator60 content types"） | `.dd-title` / `.dd-desc` 是行内 span，在 3 列 grid 里并排 | 两者改 `display:block`，文本容器加 `min-width:0` | 目视 |
| 15 | P1 | 双击 `site/index.html` 打开，点任意导航/下拉项都报 `ERR_FILE_NOT_FOUND` | 全站内链是根绝对路径 `/features.html`，在 `file://` 下解析成 D 盘根目录。这是云端部署（Cloudflare Pages）的正确写法，本地必须走 HTTP | 新增 `_kit/preview.py` + `preview.bat`，在 `127.0.0.1:8765` 提供本地 HTTP 预览，含 404 页与 clean URL 兜底 | 关键路径 200，缺页 404 |

---

## 未修复（2 项阻断 + 6 项警告）

| # | 级别 | 缺陷 | 数据 | 计划 |
|---|---|---|---|---|
| 13 | P0 | 127 页无 JS 词数 <900（AdSense 爬虫读不到足够正文） | 400–599：17 页；600–749：103 页；750–899：7 页 | 给类型页模板加 2 个数据驱动模块（参数表 + 兼容性表），约 +250 词/页，全部来自每条类型的真实字段，不是灌水 |
| 14 | P0 | 5 页正文独有率 <50% | /features 10%、/qr-code-art 38%、/linktree 46%、/calendly 48%、另一页 | 重写正文主体，不复用模板句 |
| 15 | P1 | 12 页 title 超 60 字符 | 类型页标题模板过长 | 缩短模板中的修饰语 |
| 16 | P1 | 112 个孤儿页（无入链） | 主要在 /legal/ 与部分类型页 | 枢纽页补全量索引 + 类型页加同族内链 |
| 17 | P1 | 123 页缺静态可读块 | 类型页只有段落，无表格/步骤列表 | 与 #13 同一批模块解决 |
| 18 | P1 | 7 个 JS 未被引用（死代码） | `assets/i18n/*.js` 6 个 + `i18n.js` | 确认真不做多语言后删除；要做就真接上 |
| 19 | P2 | 4 处 "simulated / demo data" 标记 | 扫码分析、实时流 | 明确标注为演示数据（保留，但要在页面上写清楚） |

---

## 复现方式

```bash
python _kit/tools/qa.py                 # 全量
python _kit/tools/qa.py --only A,B      # 只跑指定规则组
python _kit/tools/qa.py --json out.json # 机器可读
```

退出码 0 = 无阻断项，1 = 有阻断项。

---

## 2026-12-08 浏览器 E2E 专项（skill 复用轮）

> 参照 `saas-launch-playbook` Stage 6/7，用原生 CDP 驱动 Chrome headless 跑真实 DOM 交互。
> 用例：`tests/e2e/qra-e2e.mjs`（36 条）　报告：`tests/e2e/BROWSER_QA_REPORT.md`
> 基线 **25/36** → 修复后 **34/36**；既有 8 套 Node 测试全绿，`qa.py` 仍为 BLOCKER 2（内容量，非本轮范围）。

| # | 级别 | 缺陷 | 根因（文件:行号） | 修复 | 回归 |
|---|---|---|---|---|---|
| E1 | P0 | 登录/注册提交抛异常，两个表单完全不可用 | `auth.js:15-17` 查 `[data-auth-email]`，HTML 只有 `id="authEmail"` | 选择器兼容 `[data-*] \|\| #id` | AUTH-01/03 PASS，异常清零 |
| E2 | P0 | 已有账号二次登录被拒 | `session.js:96` 空密码与用户密码严格比对 | 空口令与 `google-demo` 放行，非空仍校验 | AUTH-02 PASS，session-test 全过 |
| E3 | P0 | QR Art 页全部按钮无效 | `qr-art.js:15` 在 `<head>` 同步执行时 canvas 不存在，IIFE 直接 return | 包 `boot()`，按 `readyState` 延迟初始化 | ART-01 PASS |
| E4 | P1 | 默认圆点样式导出的 SVG 只有定位眼，无法扫码 | `qr-core.js:900` 非 square 样式 `return null` | 输出圆角路径，未知样式回退方形 | EXP-01 PASS（M 命令 0 → 135） |
| E5 | P1 | 清空输入框后二维码编码 `__SITE_URL__` 占位符 | `console.js:95` 用未填配置做回退 | 配置值含 `__` 时回退空串 | QR-02 PASS |
| E6 | P1 | 超长输入无提示，底层编码器抛异常 | `console.js:158` 无容量校验 | 加 UTF-8 字节数上限 2900 与错误文案 | QR-03 PASS |
| E7 | P1 | 主题跨页不同步 | `site-config.js:26` 值 `qra-theme`，营销页内联脚本写死 `qrcode-theme` | 配置值统一为 `qrcode-theme` | STATE-01/02 PASS |
| E8 | P1 | QR Art 编码 `__SITE_URL__/en-US` | `qr-art.js:25` 直接取未填配置 | 回退 `location.origin` | 已加防御 |
| E9 | P2 | 艺术页 toast 在 app.js 加载前调用可能报错 | `qr-art.js:172/177/189/219` 直接调 `window.toast` | 本地 fallback | 无异常 |
| E10 | P2 | 测试环境假缺陷：全局变量时而 undefined | `_kit/preview.py` 单线程 `TCPServer` 使脚本请求排队 | 改 `ThreadingMixIn` | 假缺陷消失，基线稳定 |

**未修（需产品决策，非代码 bug）**

| 项 | 数据 | 原因 |
|---|---|---|
| 后台语言按钮无 handler | `dashboard.html:27`，无 `data-i18n` 标记 | 全站 i18n 未接入，接入需给后台全部文本打标，属独立功能 |
| 配额 `used` 恒为 0 | `workspace.js:272-277` 硬编码常量 | 需跨多个模块埋点计数，属演示数据设计决策 |

**本轮踩坑已回写 skill**：`saas-launch-playbook/SKILL.md` Stage 6 必查清单 +3 条，`references/pitfalls.md` 第 7 节 +7 条。

---

## 2026-12-08 第二轮：逐项清零核对

| 问题 | 状态 | 证据 |
|---|---|---|
| 表单选择器写岔（登录/注册全废） | ✅ 已解决 | E2E AUTH-01/03 PASS |
| 已有账号二次登录被拒 | ✅ 已解决 | AUTH-02 PASS，session-test 全过 |
| 艺术码页所有按钮无效 | ✅ 已解决 | ART-01 PASS |
| SVG 圆点样式导出空文件 | ✅ 已解决 | EXP-01 PASS，M 命令 0→135 |
| 清空输入编码占位符 | ✅ 已解决 | QR-02 PASS |
| 超长输入无校验 | ✅ 已解决 | QR-03 PASS |
| 主题键两套 | ✅ 已解决 | STATE-01/02 PASS；配置源头同步固化 |
| E1 119 页无 JS 词数 <900 | ✅ 已解决 | qa.py BLOCKER 0 |
| E4 5 页独有率 <50% | ✅ 已解决 | qa.py BLOCKER 0 |
| 112 孤儿页 / 123 页缺静态块 / 12 title 超长 / 7 死 JS | ✅ 已解决 | WARN 6→2 |
| 后台语言按钮无 handler | ✅ 已解决 | STATE-03 PASS，i18n.js 接 data-i18n-switch |
| 工作区配额 used 恒 0 | ✅ 已解决 | DATA-02 PASS，从实际数据计算并实时渲染 |
| 明文密码存 localStorage | ✅ 已解决 | session.js 改摘要存储并自动迁移旧记录 |
| 首页正文内链 2 条（D2） | ⚠️ 保留 WARN | 仅 1 页，属 SEO 优化非功能缺陷 |
| 5 处「模拟数据」文案（F2） | ⚠️ 保留 WARN | 属人工确认项，页面已明确标注演示数据 |

**最终验证**：E2E **36/36 PASS**；8 套既有 Node 测试全绿；全站 JS 语法检查通过；qa.py **BLOCKER 0 / WARN 2**。
