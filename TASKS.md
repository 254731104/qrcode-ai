# qrcode-ai.com 复刻 · 实施任务清单（B 计划）

> 创建：2026-10-25 21:50
> 执行窗口：**23:00 – 次日 08:00**（Hy4 preview 免费额度，需用户在客户端切模型）
> 断点续跑：所有任务状态写在本文档「任务状态表」，中断后按状态表继续
> 技术选型锁定：**纯静态 HTML/CSS/JS，零第三方依赖，零构建步骤**
> 目录结构锁定：`site/`（产物）+ `_recon/`（逆向与验证）+ `tests/`（测试）

---

## 零、执行前置（23:00 前完成，已就绪）

| # | 项 | 状态 | 说明 |
|---|---|---|---|
| 0.1 | 工具链确认 | ✅ | chrome-headless-shell 已就位（`AppData/Local/ms-playwright/chromium_headless_shell-1234`），可直接 `--screenshot` 截图，**无需安装任何东西** |
| 0.2 | 像素比对方案 | ✅ | Python 标准库 zlib 手写 PNG 解码 + 逐像素 diff，**零第三方依赖**（不装 pixelmatch/sharp） |
| 0.3 | 原站素材归档 | ✅ | `_recon/` 已存 index.html、pg_*.html（20+ 原站页面）、appjs/（工作台 chunk）、findings/（首页样本）→ **不需重新抓取** |
| 0.4 | 用户动作 | ⏳ | **23:00 前在客户端点选 Hy4 preview**（我无模型切换工具） |

---

## 一、模块 A · 导出格式补齐（P0，无依赖，纯代码）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| A1 | 建 `site/assets/js/export-core.js`：PNG/JPG/WEBP（`canvas.toBlob`）+ 归一化 API | — | P0 | ✅ |
| A2 | PDF 导出：**手写最小 PDF 1.4**，JPEG 以 `/DCTDecode` 图像 XObject 嵌入（零依赖，不用 print 引擎） | A1 | P0 | ✅ |
| A3 | EPS 导出：矢量矩形指令（横向合并 run），**`setrgbcolor` 改 0–1 浮点**（原代码塞 hex 字符串，已修） | A1 | P1 | ✅ |
| A4 | QR 侧补齐 PDF/WEBP（首页控制台 + `/qr-code.html` + `/custom-qr-code.html` + `/barcode-generator.html`） | A1,A2,A3 | P0 | ✅ |
| A5 | 首页 `format-tags` 的 PNG/JPG/PDF/WEBP/SVG/EPS **可点击触发真实下载**（qr + barcode 两组共 12 个） | A4 | P0 | ✅ |
| A6 | 测试：`tests/export-test.html`（30 项断言，含 PDF xref 偏移校验 / EPS 浮点校验） | A1–A5 | P0 | ✅ |

**A 模块附加产出（不在原计划内）**
- `_recon/cdp.mjs`：零依赖 CDP 运行器（Node 22 内置 WebSocket），E/F 模块复用。
- A6 之外补了 2 个页面级冒烟（首页 12 次下载 / 编辑器 8 次下载，全部命中）。
- **顺带修掉一个 P0 存量 bug**：`console.js` 的 `paintStyleThumbs` 对 `<span>` 调 `getContext('2d')` 抛 TypeError，导致 `boot()` 在 `buildQrStyles()` 处中断 —— 首页控制台的输入框、Tab、导出按钮此前**全部未绑定**。已改为 `<canvas class="style-thumb" width=44 height=44>`。

---

## 二、模块 B · 类型目录对齐（P0，纯数据）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| B1 | 打通首页目录与编辑器：控制台目录 **35 → 58**（补 23） | — | P0 | ✅ |
| B2 | 补 23 种类型的目录条目（label/tint/icon/group）+ 逐类型 placeholder | B1 | P0 | ✅ |
| B3 | 补齐 23 种的 payload 构造 + 校验规则（vCard/MeCard 真实结构化载荷，其余 handle/URL/地址） | B2 | P0 | ✅ |
| B4 | 测试：`_recon/expr_types_audit.js` 逐类型选中 → 输入 → 断言 58/58 | B3 | P0 | ✅ |

**B 模块顺带修掉的存量 bug**（都是让 58 种真正可用的前提）
| 位置 | 问题 | 修法 |
|---|---|---|
| `console.js` 类型面板 | 选择面板里选类型**不更新输入框 placeholder**（只有 strip 芯片会更新），placeholder 停在初始值 | 面板 click 分支补 `input.placeholder = placeholderFor(id)` |
| `console.js` qrValid | Instagram/Facebook/Twitter 等 handle 类输入被 URL 校验误判为非法 | 引入 `HANDLE_TYPES`，handle 走 `^@?[\w.\-]{2,64}$` |
| `console.js` qrValid | `message-sms`、`crypto` 用自己的示例值也判非法 | 补 SMS 与钱包地址校验分支，crypto placeholder 去掉 `bitcoin:` 前缀 |
| `console.js` | `facebook` 缺 placeholder（落到 `https://website.com`） | 补 `@yourbrand` |

---

## 三、模块 C · i18n 多语种框架（P1，最大工作量，放免费额度窗口）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| C1 | 建 `site/assets/js/i18n.js`：`t()/setLocale()/detect()/apply()` + 按需懒加载语种表 | — | P1 | ✅ |
| C2 | 建 `site/assets/i18n/` 目录，`en-US.js` 为基准（**284 key**） | C1 | P1 | ✅ |
| C3 | 主站页面文案接入（导航 / 页脚 / 特性 / 步骤 / FAQ / 对比表）：全站 **1698 个 `data-i18n` 节点** | C2 | P1 | ✅ |
| C4 | 三面板类型文案：**58 QR + 20 短链 + 10 条码 label** 全部进 6 份文案表 | C2 | P1 | ✅ |
| C5 | 工作台文案（9 模块） | C2 | P1 | ⬜ 见下方缺口 |
| C6 | 认证页 + 定价文案 | C2 | P1 | ✅（key 已全量，页面部分命中） |
| C7 | 语言切换器 UI（顶栏）+ `<html lang>`/`dir` 同步 + localStorage 持久化 | C3–C6 | P1 | ✅ |
| C8 | `zh-CN.js`（简体中文，全量） | C7 | P1 | ✅ |
| C9 | `es.js`（西班牙语，全量） | C7 | P1 | ✅ |
| C10 | `ar.js`（标准阿拉伯语，全量）+ **RTL**：`dir="rtl"`、CSS 逻辑属性、图标镜像 | C7 | P1 | ✅ |
| C11 | `fr.js`（法语，全量） | C7 | P1 | ✅ |
| C12 | `hi.js`（印地语，全量） | C7 | P1 | ✅ |
| C13 | `hreflang` 交替链接 × 6（运行时注入，带 `?lang=`） | C7 | P2 | ✅ |
| C14 | 测试：`tests/i18n-test.html` 覆盖率 + RTL 断言 | C8–C12 | P1 | ✅ |

**C 模块关键设计决策**
- 语种表用 **`.js` 注册**而非 `.json`：站点要能直接用 `file://` 打开，而 `fetch('*.json')` 在 `file://` 下会被 CORS 拦掉。
- 语种表**按需加载**（只拉当前语种，切换时才拉下一份），不一次性下载 6 份。
- 文案接页面的方式是 **`_recon/patch_i18n_text.py`**：拿 `en-US` 的 value 去页面里匹配文本节点，命中就打 `data-i18n`。这样不需要为 30 个页面手工维护 key 映射。
- RTL 支持单列 `site/assets/css/i18n.css`（切页级 `dir` + 逻辑属性 + 图标 `scaleX(-1)` + URL/邮箱输入框强制 LTR）。

**C 模块已知缺口（下次会话补）**
| 缺口 | 说明 |
|---|---|
| 首页 hero/特性/步骤正文 | 站点现成英文文案与 `en-US` 里的表述不一致，自动匹配未命中；需要**把 en-US 的这些 value 改成站点实际英文原文**再跑一次 `patch_i18n_text.py` |
| 工作台 9 模块（C5） | 尚未接入 |
| legal/ 子站 7 页 | 用的是 `build_legal.py` 的独立 nav/footer，未走 `build_pages.py` 的共享模板，未打标记 |
| 自动匹配的少量误命中 | 短字符串（如 `home.compare.us` = "QR Code AI"）会命中品牌名节点，需人工复核一遍 |

**范围决策（用户 2026-10-25 拍板）**：做 **六语** —— `zh-CN`（简体中文）/ `en-US`（英语，基准）/ `es`（西班牙语）/ `ar`（标准阿拉伯语，**需 RTL**）/ `fr`（法语）/ `hi`（印地语）。

---

## 四、模块 D · 后端与真鉴权（P2，需服务端，超出纯静态边界）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| D1 | 建 `server/`：Node（内置 http，无 express）+ SQLite（`node:sqlite`） | — | P2 | ⬜ |
| D2 | 账号表 + `bcrypt` 替代方案（Node `crypto.scrypt`，零依赖）+ JWT（`crypto` HMAC 自签） | D1 | P2 | ⬜ |
| D3 | `session.js` 改造：接口不变（`current/signOut/roleLabel`），存储从 localStorage 换服务端 | D2 | P2 | ⬜ |
| D4 | 扫码事件上报端点 `POST /api/scan`，事件字段沿用现有（country/device/referrer） | D1 | P2 | ⬜ |
| D5 | 短链服务端：`GET /s/:slug` → 302（真实解析，不再是拼字符串） | D1,D3 | P2 | ⬜ |
| D6 | 部署：`server/` 用 `sites_deploy` 需监听 `PORT`；或 Cloudflare Pages Functions | D5 | P2 | ⬜ |

✅ **已放行（用户 2026-10-25 明确："放行，可以超出技术边界"）**。
执行边界：
- 后端仅新增 `server/` 目录，`site/` 目录结构与既有产物**不变**；
- 前端 JS 仍保持**零第三方依赖**（不引 SDK）；
- `session.js` 对外接口不变（兼容 localStorage 降级：无服务端时自动回落本地 demo 模式），保证纯静态部署仍可用。

---

## 五、模块 E · 功能对照验证（P0，全部开发完成后执行）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| E1 | 建 `_recon/compare/functional.py`：遍历本地 29 页 → 抽取结构签名（标题/表单/按钮/区块/链接）→ 与原站对应页比对 | — | P0 | ⬜ |
| E2 | 逐项核对**交互流程**：登录→守��→工作台→创建→列表→编辑→删除 | A,B,C | P0 | ⬜ |
| E3 | 逐项核对**边界与异常**：空输入/超长/非法值/重复/超限/断网/存储满 | A,B,C | P0 | ⬜ |
| E4 | 逐项核对**响应式断点**：320 / 768 / 992 / 1200 / 1440 五档截图 + 布局断言 | A,B,C | P0 | ⬜ |
| E5 | 输出**功能差异清单**：每项含复现步骤 / 影响范围 / 严重程度（P0-P3） | E1–E4 | P0 | ⬜ |
| E6 | 修复 E5 发现的 P0/P1 差异并回归 | E5 | P0 | ⬜ |

---

## 六、模块 F · 设计像素级比对（P0，全部开发完成后执行）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| F1 | 建 `_recon/compare/png.py`：zlib 手写 PNG 解码（IHDR/IDAT 滤波还原）+ 逐像素 diff + 差异图输出 | — | P0 | ⬜ |
| F2 | 建 `_recon/compare/shoot.py`：调用 chrome-headless-shell 对「原站 URL」与「本地 URL」同视口截图 | F1 | P0 | ⬜ |
| F3 | 关键页面对：首页 / 三 Tab 控制台 / 工作台 9 模块 / 登录注册 / 定价 / 扫码页 | F2 | P0 | ⬜ |
| F4 | 逐项比对：布局 / 间距 / 字体 / 颜色 / 图标 / 圆角 / 阴影 / 动效 / hover / active | F3 | P0 | ⬜ |
| F5 | 输出**设计差异清单**（同 E5 格式），P0/P1 项修复并回归 | F4 | P0 | ⬜ |

---

## 七、模块 G · 报告（P0，收尾）

| # | 任务 | 依赖 | 优先级 | 状态 |
|---|---|---|---|---|
| G1 | 差异清单定稿（含修复结果 + 回归结论） | E6,F5 | P0 | ⬜ |
| G2 | 测试验证报告：运行方式 / 用例清单 / 覆盖矩阵 / 最终结论 | G1 | P0 | ⬜ |
| G3 | 更新 `README.md` 与 `AUDIT-CHECKLIST.md` | G2 | P0 | ⬜ |
| G4 | 写项目记忆（含本次全部结论与后续待办） | G3 | P0 | ⬜ |

---

## 任务状态表（断点续跑读这里）

| 模块 | 任务数 | 已完成 | 状态 |
|---|---|---|---|
| 零 · 前置 | 4 | 4 | ✅ 就绪 |
| A · 导出格式 | 6 | 6 | ✅ 完成（30 项断言 + 20 次页面级下载冒烟全绿） |
| B · 类型对齐 | 4 | 4 | ✅ 完成（58/58 逐类型选中→输入→编码） |
| C · i18n（六语） | 14 | 13 | ✅ 主体完成（C5 工作台未接入） |
| D · 后端（**已放行**） | 6 | 0 | ⬜ 未开始 |
| E · 功能对照 | 6 | 0 | ⬜ 未开始 |
| F · 设计比对 | 5 | 0 | ⬜ 未开始 |
| G · 报告 | 4 | 0 | ⬜ 未开始 |
| **合计** | **49** | **4** | — |

**中断恢复指引**：读取本表 → 找到第一个 ⬜ → 从该任务的依赖链上游开始执行 → 每完成一项立即把 ⬜ 改成 ✅ → 全部产物落盘后再更新。

---

## 执行日志（断点续跑必读）

| 时间 | 动作 | 状态 |
|---|---|---|
| 10-25 21:50 | 建 TASKS.md（46 任务）+ 确认工具链（chrome-headless-shell 就位、零安装像素比对方案） | ✅ |
| 10-25 22:00 | 用户拍板：① D 放行可超技术边界 ② 六语（zh-CN/en-US/es/ar-RTL/fr/hi）③ 已切 Hy4 preview | ✅ |
| 10-25 22:03 | 修 `_recon/build_home.py` 的 `icon()` 双层包裹 bug（首页图标此前全不渲染） | ✅ **未重新生成 index.html** |
| 10-25 22:04 | `_recon/build_home.py` 两处 `format-tags` 由 `<span>` 改为 `<button data-export="png…eps">`，分组 `qr` / `barcode` | ✅ **未重新生成 index.html** |
| 10-25 22:05 | ⏸ **主动停机**：当前 22:04，未进入 23:00–08:00 免费窗口，按约束停止重工作量 | ⏸ |
| 10-25 23:00 | 重新生成 `site/index.html`：`d="<path` 双层包裹 = 0，format-tags 12 个按钮就位 | ✅ |
| 10-25 23:05 | 建 `export-core.js`（七格式）→ 接入 qr-generator / console / 4 个页面 → 30 项断言全绿 | ✅ |
| 10-25 23:20 | **修 P0 存量 bug**：`paintStyleThumbs` 对 `<span>` 调 `getContext` 抛错 → `boot()` 半途中断，首页控制台此前全部未绑定 | ✅ |
| 10-25 23:35 | 模块 B：控制台类型目录 35 → 58（补 23 条 + payload + 校验），58/58 审计通过 | ✅ |
| 10-25 23:40 | 顺带修：类型面板不更新 placeholder、handle 类输入被 URL 校验误判、SMS/crypto 自证非法 | ✅ |
| 10-26 00:10 | 模块 C：`i18n.js` 引擎 + 六份 × 284 key 文案表 + `i18n.css`（RTL） | ✅ |
| 10-26 00:25 | `tests/i18n-test.html` 覆盖率 + RTL 断言 **81/81 全绿** | ✅ |
| 10-26 00:35 | 30 个页面接入 i18n（脚本 + 切换器 + 1698 个 `data-i18n` 节点），三语种实测切换正常 | ✅ |
| 10-26 00:40 | 全量回归：导出 12 次下载 / 类型 58/58 / i18n 20 节点全部解析 | ✅ |
| 10-26 00:45 | ⏸ **收工**：C 收尾 + D/E/F/G 留给下一次窗口（见「下一步」） | ⏸ |

**续跑第一步（23:00 后）**：
**本轮已完成（A + B + C 主体）。下一次窗口按顺序续跑：**

1. **C 收尾**：把 `en-US.js` 里 `home.hero.* / home.features.* / home.steps.*` 的 value 改成站点实际英文原文 → 重跑 `_recon/patch_i18n_text.py` → 首页正文即可翻译；再补 C5（工作台 9 模块）与 `legal/` 7 页（走 `build_legal.py` 独立模板）。
2. **D 真后端**：新建 `server/`（Node 内置 http + `node:sqlite` + `crypto.scrypt` + HMAC 自签 JWT，零第三方依赖），`session.js` 接口不变、无服务端时降级 localStorage。
3. **E 功能对照** → **F 像素比对**（`_recon/cdp.mjs` 已可复用截图）→ **G 报告 + 记忆**。
4. 收尾时必须重跑的四条：`tests/export-test.html`、`_recon/expr_types_audit.js`、`tests/i18n-test.html`、`_recon/expr_smoke_index.js`。

---

## 优先级与排程建议

| 时段 | 内容 | 理由 |
|---|---|---|
| **23:00 – 00:30** | A（导出格式）+ B（类型对齐） | 纯代码、低 LLM 依赖，早点做完锁定基线 |
| **00:30 – 04:00** | C（i18n 三语） | **最吃 LLM**，用免费额度主攻 |
| **04:00 – 05:30** | E + F（对照验证） | 需要反复截图，比对密集 |
| **05:30 – 07:00** | 差异修复 + 回归 | |
| **07:00 – 08:00** | G（报告）+ 记忆 | 留 1 小时缓冲 |

---

## 两项确认（已答复 · 2026-10-25）

| # | 问题 | 用户答复 | 落地方式 |
|---|---|---|---|
| 1 | 模块 D（真后端）是否放行？ | **① 放行，可以超出技术边界** | 新增 `server/`（Node 内置 http + node:sqlite + crypto），`site/` 结构不动，保留 localStorage 降级 |
| 2 | C 模块 i18n 做几语？ | **② 六语：中文、英文、西班牙语、标准阿拉伯语、法语、印地语** | `zh-CN` / `en-US` / `es` / `ar`（RTL）/ `fr` / `hi` 共 6 份全量文案 |
| 3 | 模型 | **③ 已切换到 Hy4 preview** | 本轮全程在免费额度窗口执行 |
