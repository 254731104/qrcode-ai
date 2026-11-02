# QR Code AI — 整站复刻实施计划

> 版本 v1.0 · 2026-10-22
> 目标：从主站营销页到登录后工作台，全量复刻 qrcode-ai.com 的功能。

---

## 零、侦察结论与证据等级

在制定计划前先说明**每条信息的来源与可信度**，避免把推测当事实。

| 证据源 | 覆盖范围 | 可信度 | 说明 |
|---|---|---|---|
| 主站 SSR HTML（28 页已抓） | 公开页文案、SEO、组件类名 | **高** | 服务端直出，内容确定 |
| `entry.css`（175KB） | 设计令牌、明暗主题、阴影/圆角体系 | **高** | 官方样式表 |
| 主站 Nuxt chunk | 交互逻辑、校验规则 | **中高** | 压缩代码，可反推行为 |
| 你提供的 3 张截图 | 工作台布局、两个创建向导 | **高**（视觉）/ **中**（交互） | 像素确定，点击行为未知 |
| `app.qrcode-ai.com` 路由探测 | 工作台真实路由与模块清单 | **高** | HTTP 状态码实测 |
| `app` 路由 chunk JS | 各模块的图标集与能力关键词 | **中高** | 图标名即功能名 |
| 48 个 `hreflang` | 多语言范围 | **高** | 官方 SEO 标签 |

### 已确认的工作台路由（HTTP 实测）

| 路径 | 状态 | 对应模块 |
|---|---|---|
| `/` | 200 | QR Codes 列表（默认落地） |
| `/links` | 200 | Smart Links |
| `/barcodes` | 200 | Barcodes |
| `/logos` | 200 | Logos Diffusion |
| `/magics` | 200 | QR Magics |
| `/analytics` | 200 | Analytics |
| `/domains` | 200 | Domains |
| `/api` | 200 | API |
| `/settings` | 200 | Settings |
| `/profile` | 200 | 账户资料 |
| `/qr-codes`、`/smart-links`、`/logos-diffusion` | **404** | 单数/复数猜测错误，已改为上表 |

### 从 chunk 反推的功能证据

- **Smart Links**（28KB，模块最重）：`IconRouting` `IconUtm` `IconLock` `IconCalendar` `IconApple` `IconAndroid` `IconDuplicate` `IconHistory` `IconFolder` + 关键词 `csv/destination/domain/limit/click` + 错误文案 `Smart link export download failed`
  → 功能：UTM 标记、过期时间、密码保护、平台路由（iOS/Android）、目标跳转、CSV 导入导出、历史版本、文件夹归属、克隆
- **Domains**（24KB）：`CNAME` `IconTick` `IconAlert` `IconDomain` `IconArrowRefresh` `DialogRootRedirect` + `TYPE/NAME/VALUE/TTL` 表头
  → 功能：DNS 记录表格（CNAME）、验证状态轮询、根域名重定向对话框
- **Logos Diffusion**：法语错误文案 + `IconMagic` `IconResize` `Failed to convert canvas to file`
  → 功能：上传 logo → 扩散生成二维码图案、画布尺寸调整、导出
- **QR Magics**：chunk 仅 1.3KB（空壳，功能在未加载的动态 chunk 中）
- **Analytics**：独立 chunk 2.6KB，图表能力确认（主站已见 `UiChartArea`）

---

## 一、整站信息架构

```
qrcode-ai.com（主站 · 营销/获客层）
├── 首页 /en-US
├── 生成器类（4）qr-code · custom-qr-code · qr-code-art · barcode-generator
├── 工具类（6）utm-builder · deep-link · contextual-routing · app-download-link
│              url-shortener · custom-domain-name · team-workspaces · tracking
├── 商业页（3）pricing · features · affiliate-program
├── 模板/示例（2）templates · 45 个类型落地页
├── 法律页（8）
└── 认证（2）sign-in · sign-up

app.qrcode-ai.com（子域 · 工作台层，需登录）
├── 9 个功能模块（导航顺序已由截图确定）
├── 2 个创建向导（QR 4 步 / Barcode 3 步）
└── 账户（profile / settings / team / notifications）
```

**关键架构事实**：主站与工作台是**两个独立应用**（Nuxt，各自的 chunk 体系），设计令牌共用。

---

## 二、页面清单与优先级

### P0 — 核心闭环（不做就无法称为"复刻"）

| # | 页面 | 类型 | 现状 | 工作量 |
|---|---|---|---|---|
| 1 | 工作台外壳 | 布局 | 自创 | 2h |
| 2 | QR Codes 列表 | 列表+空态 | 结构不符 | 3h |
| 3 | New QR Code 向导 | 4步表单 | 无 | 6h |
| 4 | Create Barcode 向导 | 3步表单 | 无 | 4h |
| 5 | 认证 + 会话 | 表单+守卫 | 演示级 | 2h |
| 6 | Barcode 引擎 | 引擎 | **7/10 通过** | 2h |
| 7 | QR 引擎 | 引擎 | ✅ 已验证 14/14 | 0 |

### P1 — 工作台完整度

| # | 页面 | 关键功能（chunk 证据） | 现状 | 工作量 |
|---|---|---|---|---|
| 8 | Smart Links `/links` | UTM·过期·密码·平台路由·克隆·CSV·历史·文件夹 | 无 | 5h |
| 9 | Barcodes `/barcodes` | 列表 + 3步向导 | 仅引擎 | 2h |
| 10 | Logos Diffusion `/logos` | logo 上传 → 扩散图案 · 画布尺寸 · 导出 | 无 | 4h |
| 11 | QR Magics `/magics` | ⚠️ chunk 空壳，功能未知 | 无 | 待确认 |
| 12 | Analytics `/analytics` | 图表·国家·设备·UTM | 仅静态表 | 4h |
| 13 | Domains `/domains` | DNS 表格·CNAME·验证轮询·根域重定向 | 无 | 4h |
| 14 | API `/api` | 密钥管理·请求日志·文档 | 仅展示 | 3h |
| 15 | Settings `/settings` | 个人资料·语言·主题·账单·登出 | 仅 4 行 | 3h |
| 16 | Profile `/profile` | 账户信息 | 无 | 2h |

### P2 — 主站补全

| # | 项目 | 说明 | 工作量 |
|---|---|---|---|
| 17 | 45 个类型落地页 | `/qr-code-generator/{type}` 单页 SEO | 3h（脚本生成） |
| 18 | 8 个工具页深化 | 现有仅静态说明，需可交互 | 4h |
| 19 | 英文文案补全 | 部分为我撰写，非原文 | 2h |

### P3 — 系统能力（决定能否上线）

| # | 项目 | 说明 | 工作量 |
|---|---|---|---|
| 20 | 后端服务 | Node + SQLite：用户/码/事件/域名 | 8h |
| 21 | 真实鉴权 | bcrypt + JWT + 服务端校验 + 路由守卫 | 4h |
| 22 | i18n 框架 | 48 locale（先做 zh-CN / de-DE 验证） | 6h |
| 23 | 支付订阅 | 套餐·升降级·发票·额度 | 需先解决合规 |
| 24 | 邮件服务 | 验证/找回/通知 | 2h |

---

## 三、页面-功能对照清单

### 3.1 工作台外壳（截图 1 精确还原）

| 区域 | 元素 | 交互 | 状态 |
|---|---|---|---|
| 顶栏 | Logo / 语言(🇺🇸) / 通知铃铛 / 帮助(?) / 头像 | 语言切换、通知下拉、帮助、头像菜单 | 默认态 + 未读角标 |
| 导航组1 | QR Codes **+** · Smart Links **+** · Barcodes **+** · Logos Diffusion · QR Magics | 点击切换；**+ 号弹出快速新建** | 选中高亮 + 左侧色条 |
| 导航组2 | Analytics · Domains · API(可折叠 **⌄**) · Settings | API 可展开子项 | 折叠/展开 |
| 底部 | 用户卡片(Yu Jeff / Personal Workspace / ✓) · Create Team · 工作区切换(⇕) | 用户菜单、创建团队、切换工作区 | 展开态 |
| 内容区 | 标题 + 主操作 + 搜索 + 排序 | 见各模块 | 空态 / 有数据态 |

### 3.2 QR Codes 列表

| 功能 | 行为 | 状态 |
|---|---|---|
| 搜索 | 按名称实时过滤 | 输入态 |
| 排序 | 下拉：Last Created / Last Scanned / Name / Scans | 默认 Last Created |
| 视图切换 | 圆钮切换 列表 ⇄ 网格 | 两种布局 |
| 空态 | 插画 + "You have not created any QR codes yet" + Create 按钮 | 空 / 非空 |
| 行操作 | 编辑 / 下载 / 分享 / 删除 | hover 显示 |
| 分页 | ⚠️ 待确认（产品可能用无限滚动） | — |

### 3.3 New QR Code 向导（截图 3，4 步）

| 步骤 | 内容 | 交互 | 状态 |
|---|---|---|---|
| 1 | Short Link（👑付费）+ 域名下拉(`qrc-al.com`) + slug 输入 | 域名选择、slug 随机生成、冲突检测 | 默认 / 付费锁定 |
| 2 | 内容类型图标条：Website URL · Instagram · Google Reviews · WiFi · PDF · TikTok · **MORE** | 切换类型换输入框；MORE 展开全部 60 种 | 选中态（下划线） |
| 2b | 功能芯片：UTM · Expiration · Password · A/B test · Destinations | 点击展开子面板 | 折叠/展开 + 启用态 |
| 3 | 三种样式卡：**Custom QR**(选中) · Image QR · QR Art | 切换模式 | 选中边框高亮 |
| 4 | 三 Tab：Designs / Logo / Style | Tab 切换 | 默认 Designs |
| 4b | Templates 网格 + **Surprise me** 按钮 | 选模板 / 随机 | hover 高亮 |
| 右侧 | 实时预览 + 可扫性评分条 + 格式切换图标组 + Create 按钮 | 随输入实时更新 | 高/中/低/不可扫 |

### 3.4 Create Barcode 向导（截图 2，3 步）

| 步骤 | 内容 | 交互 | 状态 |
|---|---|---|---|
| 1 | 10 种条码网格：Code 128(选中) · Code 39 · EAN-13 · EAN-8 · UPC-A / UPC-E · ITF-14 · GS1-128 · ISBN · Data Matrix | 切换类型 | 选中下划线 |
| 2 | Value 输入框（示例 `ABC-123456`） | 实时校验，格式错误即时提示 | 有效/无效 |
| 3 | 外观：Foreground / Background 取色 + 渐变条 + **Show human-readable text** 开关 | 调色、渐变、开关 | 实时预览 |
| 右侧 | 预览卡（Product packaging）+ 6 个格式图标 + **No Scannable** 评分 | 随输入更新 | 可扫性分级 |

### 3.5 智能链接 `/links`（chunk 证据）

| 功能 | 证据 | 优先级 |
|---|---|---|
| UTM 标记 | `IconUtm` + `utm` | P1 |
| 过期时间 | `IconCalendar` `IconClock` + `expiry` | P1 |
| 密码保护 | `IconLock` + `password` | P1 |
| 平台路由 | `IconApple` `IconAndroid` | P1 |
| 目标跳转 | `IconRouting` `destination` | P1 |
| 克隆 | `IconDuplicate` | P1 |
| 历史版本 | `IconHistory` | P2 |
| 文件夹归属 | `IconFolder` | P2 |
| CSV 导入导出 | `csv` + 错误文案 | P1 |
| 配额提示 | `limit` | P2 |

### 3.6 域名 `/domains`（chunk 证据）

| 功能 | 证据 |
|---|---|
| DNS 记录表（TYPE/NAME/VALUE/TTL） | 表头字符串 |
| CNAME 配置指引 | `CNAME` |
| 验证状态（待验证/生效/失败） | `IconTick` `IconAlert` `IconClock` |
| 自动轮询刷新 | `IconArrowRefresh` |
| 根域名重定向 | `DialogRootRedirect` |

---

## 四、响应式断点

| 断点 | 表现 | 依据 |
|---|---|---|
| ≥1200px | 完整三区（侧栏 + 内容 + 预览） | 主站 CSS 实测 |
| 900–1200px | 侧栏收窄，向导预览下移 | 推测 |
| 768–900px | 侧栏变抽屉（汉堡唤出） | 推测 |
| <768px | 单列，向导步骤纵向堆叠 | 推测 |

⚠️ 工作台的精确断点**未验证**（我已复刻的 900/640 为自定）。

---

## 五、不确定性清单（需你确认）

| # | 事项 | 影响 | 我的建议 |
|---|---|---|---|
| 1 | **QR Magics 是什么** | 1 个模块工作量未知 | 提供截图最快 |
| 2 | **Logos Diffusion 玩法细节** | 扩散算法未明 | 提供操作录屏/截图 |
| 3 | 列表是分页还是无限滚动 | 交互实现方式 | 按无限滚动做（现代 SaaS 惯例） |
| 4 | 48 语种全做还是先 3 语 | i18n 工作量差 16 倍 | 先 zh-CN + de-DE + en-US |
| 5 | 是否需要真后端 | 决定能否上线 | **建议先做**，否则永远是 demo |
| 6 | 支付是否接真实网关 | 合规/税务 | 先做套餐展示，不接支付 |
| 7 | 套餐价格与权益 | 我现在是编的 | 提供真实价格表 |
| 8 | 联盟分佣比例 | 同上 | 提供真实比例 |
| 9 | Logo Diffusion / Magics 是否付费 | 影响是否加锁 | 从截图看 Logo Diffusion 无锁 |
| 10 | 通知中心的内容类型 | 图标已知、内容未知 | 提供截图 |

**另外必须重申**：**我无法接管你已登录的豆包浏览器**（REA 浏览器工具本会话不可用）。已抓的 `app` 子域 SSR 全部是空壳（未登录），所以登录后页面的**文案与像素我拿不到**，只能靠截图 + chunk 图标名反推。

---

## 六、建议执行顺序

### 阶段 1：让工作台"像"（P0，约 19h）
1. 工作台外壳 + 9 个导航项 + 顶部/底部组件
2. QR Codes 列表（含空态、搜索、排序、视图切换）
3. Barcode 引擎补完 3 种（**先去抓权威表，别再手抄**）
4. Create Barcode 3 步向导
5. New QR Code 4 步向导

**交付标准**：能登录 → 9 个模块可点 → 两个向导可完整走通并导出。

### 阶段 2：模块做实（P1，约 30h）
按 `/links` → `/domains` → `/analytics` → `/api` → `/settings` 顺序，每个都做到 chunk 里确认过的功能点齐全。

### 阶段 3：主站补全（P2）
45 个类型落地页脚本生成 + 工具页交互化。

### 阶段 4：系统能力（P3）
后端 → 真鉴权 → i18n → 支付。

---

## 七、当前资产盘点

| 资产 | 状态 |
|---|---|
| 主站 29 页 | ✅ 已完成（视觉+文案对齐） |
| QR 引擎 | ✅ 独立解码器验证 14/14 可扫 |
| Barcode 引擎 | ⚠️ 7/10（EAN 家族 + Code39 + ISBN 通过；Code128/GS1-128/DataMatrix 待修） |
| 认证 + 会话 | ⚠️ 演示级（localStorage，无服务端） |
| 工作台 | ⚠️ 6 视图自创版，与真实结构不符，待重做 |
| 多语种 | ❌ 无 |
| 后端 | ❌ 无 |

**估算**：当前完成度约 **18%**（按功能项加权）。阶段 1+2 完成后可达 **约 55%**（前端功能层），阶段 4 是从"能演示"到"能上线"的分水岭。