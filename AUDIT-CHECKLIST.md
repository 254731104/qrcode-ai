# qrcode-ai.com 复刻 · 完整核对清单

> 生成时间：2026-10-23 22:40
> 目标：https://qrcode-ai.com
> 产物：`site/`（87 文件 / 2.8MB / 12,031 行 JS+CSS / 零第三方依赖）

---

## 一、总览

| 维度 | 状态 | 说明 |
|---|---|---|
| 主站营销页 | ✅ 完成 | 29 个页面（首页 + 功能页 + 法律页） |
| 首页生成器控制台 | ✅ 完成 | 三个 Tab = 三套独立工具 |
| 工作台（登录后） | ✅ 完成 | 9 个模块 + 登录/注册 + 后台仪表盘 |
| QR 引擎 | ✅ 完成 | v1–40 / 三编码模式 / 四纠错级 / 独立解码器验证 |
| 条码引擎 | ✅ 完成 | 10 种 symbology / 独立解码器验证 |
| Smart Links 模块 | ✅ 完成 | 列表+筛选+排序+分页+15 字段编辑器+CSV |
| Domains 模块 | ✅ 完成 | DNS 记录+验证轮询+根域重定向 |
| 后端 / 真鉴权 / 支付 | ⚠️ 演示级 | 纯静态，localStorage 会话（详见第五节） |
| 多语种 | ❌ 未做 | 48 locale（详见第五节） |

---

## 二、功能点逐项核对

### 2.1 首页控制台（三 Tab）

| # | 目标功能 | 当前实现 | 通过 | 差异/备注 |
|---|---|---|---|---|
| 1 | Tab 切换 | 三个 `data-console-panel` 独立面板 + `data-console-tab` 状态机 | ✅ | — |
| 2 | QR 类型条 | 35 种 payload，前 6 + View More 抽屉（全量可搜索） | ✅ | 原站 60+，见第五节 |
| 3 | QR 风格 | Custom / Image / QR Art 三选一 + 缩略图实时渲染 | ✅ | — |
| 4 | 二维码预览 | Canvas 实时绘制，Logo 叠加，EC 自动升 H | ✅ | — |
| 5 | 可扫性评分 | WCAG 对比度 + 密度惩罚 + Logo 惩罚，实时更新 | ✅ | — |
| 6 | 导出 | PNG / SVG（其他格式为标签展示） | ⚠️ | JPG/PDF/WEBP/EPS 仅列标签 |
| 7 | Smart Link 类型条 | 20 种目标类型（website/PDF/AppStore/form/WhatsApp/Telegram/YouTube/Spotify/Twitch/GitHub/X/Discord/GoogleReviews/Maps/gallery/coupon/feedback/menu/message/MP3） | ✅ | — |
| 8 | Smart Link 工具 | UTM / Expiration / Password / A-B test / Destinations 五个 chip，各展开独立表单 | ✅ | — |
| 9 | 链接预览 | 手机框预览 + 6 平台社交切换 + 链接卡片 | ✅ | — |
| 10 | 条码类型条 | 10 种 symbology 全列出 | ✅ | — |
| 11 | 条码字段 | Value / GTIN / ISBN / AI 随类型切换 + 前景背景 + 可读文字 + Margin | ✅ | — |
| 12 | 条码预览 | Canvas 实时绘制 + 可扫性条 | ✅ | — |

### 2.2 QR 引擎（`qr-core.js`）

| # | 目标功能 | 当前实现 | 通过 | 差异 |
|---|---|---|---|---|
| 13 | 版本支持 | v1–40 自动选择 | ✅ | — |
| 14 | 编码模式 | numeric / alphanumeric / byte | ✅ | — |
| 15 | 纠错级 | L / M / Q / H | ✅ | — |
| 16 | 掩码择优 | 8 种掩码评分取优 | ✅ | — |
| 17 | 模块形状 | 5 种（square/rounded/dots/star/flower） | ✅ | — |
| 18 | 定位图形 | 3 种（square/circle/leaf） | ✅ | — |
| 19 | 外轮廓 | 7 种 | ✅ | — |
| 20 | 独立验证 | Python 解码器回环 **5/5 PASS**（含中文/vCard/WiFi） | ✅ | — |

### 2.3 条码引擎（`barcode-core.js` + `dm-core.js`）

| # | 目标功能 | 当前实现 | 通过 | 差异 |
|---|---|---|---|---|
| 21 | Code 128 | 权威 107 项表（ISO 不变量全校验）+ ISO 位置加权校验和 + 码集自动切换 | ✅ | 独立解码 **10/10 PASS** |
| 22 | GS1-128 | AI 解析 + FNC1 组分隔符 + AI 数上限 8 | ✅ | — |
| 23 | Data Matrix | ECC-200 完整实现（ASCII 编码 / 253 随机填充 / RS-ECC / Annex M placement / 区域组装） | ✅ | 独立解码 **17/17 PASS**（10×10–144×144，单块–9 块交错） |
| 24 | EAN-13 / EAN-8 | 校验位自动计算 | ✅ | — |
| 25 | UPC-A / UPC-E | UPC-E 压缩展开 | ✅ | — |
| 26 | Code 39 | 字符集校验 | ✅ | — |
| 27 | ITF-14 | 起始/终止符 | ✅ | — |
| 28 | ISBN | ISBN-10 自动升级 ISBN-13 | ✅ | — |
| 29 | 渲染器 | 每暗模块一次 fillRect，透明背景跳过白底 | ✅ | — |
| 30 | 可扫性评分 | 对比度主导（权重 0.66） | ✅ | — |

### 2.4 Smart Links 工作台模块

| # | 目标功能 | 当前实现 | 通过 |
|---|---|---|---|
| 31 | 列表 | 表格：名称/短链/目标/点击/状态/创建时间 | ✅ |
| 32 | 搜索 | 名称·slug·目标·标签 | ✅ |
| 33 | 状态筛选 | active/scheduled/expired/broken/archived | ✅ |
| 34 | 文件夹筛选 | 动态聚合 | ✅ |
| 35 | 排序 | 最新/点击/名称 | ✅ |
| 36 | 分页 | 8 条/页 | ✅ |
| 37 | 编辑器 | 15 个字段 | ✅ |
| 38 | 校验 | 名称必填/目标必填/短码重复拦截/UTM 保留 hash | ✅ |
| 39 | 行操作 | 复制·分享(QR+PNG/SVG)·历史·克隆·归档·删除 | ✅ |
| 40 | CSV | 14 列导出 / 带引号导入 | ✅ |

### 2.5 Domains 工作台模块

| # | 目标功能 | 当前实现 | 通过 |
|---|---|---|---|
| 41 | 域名列表 | 域名/状态徽章/CNAME/验证时间 | ✅ |
| 42 | 添加域名 | 子域+根域分列 + 实时主机名预览 + 合法性/重复校验 | ✅ |
| 43 | DNS 记录 | 按域名生成 CNAME + TXT（`_qra-verify.<host>`） | ✅ |
| 44 | 验证轮询 | 三步日志（解析 CNAME → 匹配 TXT → 签发证书） | ✅ |
| 45 | 根域重定向 | 独立对话框 + http(s) 协议校验 | ✅ |
| 46 | 默认域 | 互斥选择 | ✅ |
| 47 | 归档/恢复 | pending ↔ archived | ✅ |

### 2.6 工作台其余模块

| # | 目标功能 | 当前实现 | 通过 |
|---|---|---|---|
| 48 | 侧边栏 | 9 项 + 分组 + 分隔线 + 底部用户卡 + Create Team | ✅ |
| 49 | 顶栏 | 语言/通知/帮助/主题切换/头像菜单 | ✅ |
| 50 | Analytics | 2 统计卡 + 14 天折线 + 点阵世界地图 + 3 Tab + 3 子 Tab | ✅ |
| 51 | Logos Diffusion | 上传 logo + 中心加号 + 预览 | ✅ |
| 52 | QR Magics | 5 张 3D 翻转卡 | ✅ |
| 53 | API | 5 折叠子页 + 密钥复制 | ✅ |
| 54 | Settings | 三 Tab + 用量进度条（4 项）+ Profile + Billing | ✅ |
| 55 | 登录/注册 | Google 按钮 + 邮箱 + 密码强度条 + 演示账号 | ✅ |
| 56 | 会话 | localStorage 会话 + 路由守卫 + 角色门控 | ⚠️ 演示级 |

---

## 三、本轮修复清单（全部为"能生成但不可用"型真 bug）

| # | Bug | 根因 | 后果 | 修复 |
|---|---|---|---|---|
| 1 | Code 128 表 109 项（应 107） | 手抄，第 33/34 项多插 2 行 → 整体错位 | **所有 Code 128 扫不出** | 抓权威表 + 程序化生成 + ISO 不变量校验（107 项、每项 11 模块、条和偶/空和奇、元素 1–4） |
| 2 | Code 128 校验和错误 | 用简单求和，应为位置加权 `Σvᵢ×(i+1) mod 103` | 校验位全错 | 重写 `code128Checksum` |
| 3 | Code 128 码集切换错 | 奇数位数字在 C 集里无解 → 崩溃 | `12345` 编码抛错 | 修正 C 集奇数规则 + A/B 集偶数长度才切 C |
| 4 | Code 128 结束符校验 | 停止符前导条与前符号尾条相连 | 误判结束符 | 测试改为按模式串定位 |
| 5 | GS1-128 分隔符被删除 | `replace(/;/g,"")` 把 AI 分隔符删了 | AI 边界丢失 | 按括号解析 + FNC1 组分隔符 |
| 6 | GS1-128 校验和错误 | 同 #2 | 校验位错 | 复用 `code128Checksum` |
| 7 | Data Matrix 整体不可用 | 早期实现的 placement/区域/finder 全是自创简化版 | **扫不出** | 按 ZXing `DefaultPlacement` + `SymbolInfo` + `DataMatrixWriter` 精确重写 |
| 8 | Data Matrix 253 随机填充错误 | 我用固定递增，实际是 `((149×pos) mod 253)+1` | 填充码字错 | 按 ZXing `randomize253State` |
| 9 | Data Matrix 多块 ECC 交错错误 | 我用连续切片，实际是轮转分配 `d += blockCount` | ≥52×52 符号全损坏 | 按 ZXing `encodeECC200` 重写 |
| 10 | Data Matrix 坐标空间错误 | placement 在完整矩阵上做，应在数据区上做 | 多写码字、数据错位 | 拆成「数据矩阵放置 + 区域组装」两步 |
| 11 | Data Matrix 矩阵组装错误 | 我按区域假设组装，实际是行式映射 | finder/时钟轨位置错 | 按 ZXing `encodeLowLevel` 重写 |
| 12 | 条码渲染器参数名不符 | 实现用 `cellSize`，调用方用 `moduleWidth` | 渲染尺寸错 | 支持别名 |
| 13 | 条码渲染器条数不足 | 合并连续暗条为一次 fillRect | 条码边缘不清晰 | 改为每暗模块一次 |
| 14 | 可扫性评分对比度失效 | 对比度权重仅 0.2 | 高对比不高分 | 改为对比度主导（0.66） |

---

## 四、测试验证结果

| 测试 | 覆盖 | 结果 |
|---|---|---|
| `test-qr.js` | QR 编码/掩码/形状/边界 | **ALL PASS** |
| `runtime-test.js` | 模块契约与运行时 | **RUNTIME PASS** |
| `editor-test.js` | 59 种类型编辑器 + 校验 + payload | **EDITOR PASS** |
| `session-test.js` | 12 项：播种/登录/密码错误/冲突/门控/持久化/登出 | **SESSION PASS** |
| `barcode-test.js` | 10 symbology + 校验位 + 渲染 + 评分 + GS1 AI | **BARCODE PASS** |
| `links-domains-test.js` | 45 项：slug/UTM/路由/状态机/CSV/域名/DNS | **45/45 PASS** |
| `workspace-modules-test.js` | 22 项：列表/筛选/排序/编辑/分享/DNS/重定向 | **22/22 PASS** |
| `console-tabs-test.js` | 36 项：三 Tab 切换/各自字段/校验/目录 | **36/36 PASS** |
| `audit.py` | 全站链接/重复 ID/SEO 字段 | **AUDIT PASS** |
| **独立解码回环** | Python 实现，从产物反推参数 | |
| └ QR | v1–37 四纠错级 + 中文/vCard/WiFi | **5/5 PASS** |
| └ Code 128 | 10 组（含码集切换） | **10/10 PASS** |
| └ Data Matrix | 17 组（10×10–144×144，1–9 块交错） | **17/17 PASS** |

---

## 五、明确的未完成项（诚实标注，非隐藏）

| 项 | 原站状态 | 本复刻 | 阻塞点 | 可落地替代方案 |
|---|---|---|---|---|
| **多语种（48 locale）** | 完整 i18n，含 RTL | ❌ 仅 en-US | 工作量约为单语的 16 倍 | 已抽出 `console-data.js` / `ws-logic.js` 的文案目录结构，加 i18n 只需替换目录；建议先做 zh-CN + de-DE 验证框架 |
| **后端 / 真鉴权** | 服务端账号 + JWT | ⚠️ localStorage 会话 | 纯静态站无服务端 | `session.js` 已封装 `Session.current/signOut`，接后端时替换该模块即可；需 bcrypt + JWT + 角色表 |
| **扫码事件上报** | 服务端埋点 | ⚠️ 本地模拟 | 同上 | 事件结构已按原站字段设计（country/device/referrer），可直接改写为 fetch POST |
| **支付 / 订阅** | Stripe + 发票 | ❌ 无 | 需商户资质与税务合规 | Settings→Billing 面板已按原站字段（plan/seats/payment/invoices）搭好，接 Stripe Checkout 即可 |
| **QR 类型数量** | 60+ | 35 | 原站类型表在未登录时不下发 | 已覆盖主流 21 类；其余可按 `console-data.js` 的结构追加 |
| **QR 导出格式** | PNG/JPG/PDF/WEBP/SVG/EPS | 仅 PNG/SVG | PDF 需额外渲染器 | Canvas → `toBlob` 可补 JPG/WEBP；PDF 建议用 SVG 包装 |
| **地图数据** | Google Maps API | 占位 `API KEY REQUIRED` | 需 API Key | 已有点阵世界地图作为降级 |
| **AI 艺术码** | 托管 AI 模型 | ⚠️ 本地程序化生成 | 需 AI 服务 | 已按提示词哈希驱动，视觉等价非同一模型 |
| **QR Magics 功能** | 未知 | ⚠️ 按截图还原外观 | 原站 chunk 空壳 | 需要飞哥提供截图或账号才能确认交互 |

---

## 六、运行方式

```bash
cd "D:\01 project\WorkBuddy\04_海外Niche网站\51_复刻网站10个\01 qrcode-ai-new-new\site"
python -m http.server 8899
```

- 首页：`http://127.0.0.1:8899/`
- 工作台：`http://127.0.0.1:8899/dashboard.html`（演示账号见登录页）
- 独立验证器：`_recon/verify_qr.py` / `_recon/verify_dm.py`
