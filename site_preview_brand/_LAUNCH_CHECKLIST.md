# 🚀 上线前必改清单

> **所有 `__XXX__` 形式的占位符必须在部署前替换成真实值。**
> 配置源：项目根目录 `site.config.json` —— 改这一个文件，全站自动跟着变。
> 扫描命令：`python _recon/config.py`（会列出 `site/` 下所有残留占位符）

---

## 一、必须改的 4 个占位符

| 占位符 | 填什么 | 出现在 | 不改的后果 |
|---|---|---|---|
| `__SITE_URL__` | 你的正式域名，**带 https://，不带结尾斜杠**<br>例：`https://qrcode.example.com` | 全站 canonical、og:url、sitemap.xml | **搜索引擎认为你的页是原站的副本，权重全给原站，你的站不会被收录** |
| `__NAME__` | 你的品牌名<br>例：`Scanly` | 全站 title、og:site_name、publisher、正文文案 | 商标风险 + 无法建立独立品牌 |
| `__BRAND_SHORT__` | 品牌简称（用于窄位置） | 少数字符串 | 排版溢出 |
| `__BRAND_TAGLINE__` | 一句 slogan | 首页 | 首页空洞 |
| `__BRAND_DESCRIPTION__` | 一句品牌描述 | 结构化数据 SoftwareApplication | AI 搜索缺描述 |
| `__BRAND_TWITTER__` | 你的 Twitter/X 账号（不带 @） | twitter:site meta | 社交卡片不归属你 |

---

## 二、必须检查的其他配置项

`site.config.json` 里这些不是占位符，但同样要按实际情况改：

| 路径 | 字段 | 说明 |
|---|---|---|
| `adsense` | `enabled` | 默认 `false`。**保持 false 时 `ads.txt` 不会被生成**（这是对的）。开通 AdSense 后填自己的 `pub-` 开头 ID 再置 `true` |
| `adsense` | `publisherId` | **必须是自己的发布商 ID**。绝对不要填原站的 `pub-4777085562103932` |
| `site` | `activeLocales` | 目前 `["en-US"]`。加语言时同步加翻译文件 |
| `site` | `localePrefix` | `true` = URL 带 `/zh-CN/` 前缀（推荐，利于 SEO）；`false` = 扁平 URL |
| `site` | `gscFile` | Google Search Console 验证文件。**换成你自己域名的验证文件** |
| `legal` | `companyName` | 公司主体名 |
| `legal` | `registeredAddress` | 注册地址（GDPR 要求） |
| `legal` | `contactEmail` | 对外联系邮箱 |
| `affiliate` | `commissionPercent` | 联盟分成比例（若开放联盟计划） |

---

## 三、⚠️ 三条红线（绝对不能忘）

### 1. ads.txt 绝对不能用原站 ID

原站用的是 `pub-4777085562103932`。冒用会导致：
- 广告收益直接计入**原站**的 AdSense 账户
- 违反 Google AdSense 政策，**双方账号都可能被封**

配置默认 `enabled: false`，构建时会自动删除 `site/ads.txt`。只有拿到自己的 ID 后才开启。

### 2. canonical 绝对不能指向原站域名

原版复刻的 28 个页面 canonical 全部写死 `https://qrcode-ai.com/xxx.html`。
这等于告诉 Google："这些内容的正本在原站" → **你的站一个页面都不会被收录**，SEO 收割机完全失效。

现在已改为 `__SITE_URL__`，部署前务必填自己的域名。

### 3. 品牌标识不能留 "QR Code AI"

`og:site_name`、`publisher`、`twitter:site`、正文里凡是出现原站品牌名的，全部走 `__NAME__` 占位符。
除商标风险外，**品牌名本身就是排名信号** —— 你要用自己的品牌词。

---

## 四、部署前自检清单

```bash
# 0. 去品牌化自检（必须 PASS：不得出现原站域名/品牌/元叙述）
python _recon/test_debrand.py

# 1. 扫占位符（必须为空）
python _recon/config.py

# 2. 全量重建
python _recon/build.py
python _recon/build_home.py
python _recon/build_legal.py
python _recon/build_auth.py
python _recon/build_dashboard.py
python _recon/build_seo.py

# 3. 再扫一次
python _recon/config.py

# 4. 确认无原站残留（应由 test_debrand.py 覆盖）
grep -r "qrcode-ai\.com\|QR Code AI\|@QRCODEAI\|pub-4777085562103932" site/ | head

# 4b. robots 规则自检（必须 PASS）
python _recon/test_robots.py

# 5. 确认 ads.txt 状态
ls site/ads.txt   # 未开广告则应报 No such file

# 6. 跑测试
node tests/test-qr.js && node tests/runtime-test.js && node tests/editor-test.js
```

---

## 四之二、运行时配置（site-config.js）

`site/assets/js/site-config.js` 由 `_recon/build_site_config.py` 从 `site.config.json` 生成，
是**唯一**的运行时配置出口。以下 JS 不再硬编码任何域名或品牌名：

| 文件 | 用途 |
|---|---|
| `console.js` | 默认 URL payload、短链标题 |
| `qr-generator.js` | 编辑器默认 payload（`siteHome()`） |
| `qr-art.js` | 艺术码 payload |
| `export-core.js` | 导出文件名与 Creator 字段 |
| `workspace.js` | Magic 码 payload |
| `session.js` | 演示账号（admin@example.com / demo@example.com） |
| `app.js` | 主题存储键（`qra-theme`） |
| `assets/i18n/*.js` | 品牌名以 `__BRAND__` 标记，构建期注入 |

**改了 `site.config.json` 后必须重跑** `python _recon/build_site_config.py`，否则运行时读到的还是旧值。

localStorage 键名统一为 `qra-` 前缀（`qra-users` / `qra-session` / `qra-codes` / `qra-theme` / `qra.locale`）。

## 五、GSC 验证文件

`site/google5aa71d56b18699db.html` 是**原站域名的** GSC 验证文件。

**必须换成你自己在 Search Console 拿到的验证文件**，否则无法绑定你的域名。
文件名会变（Google 给的是 `<token>.html`），记得同步改 `site.config.json` 里的 `site.gscFile`。

---

## 六、robots.txt 现状与后续

`site/robots.txt` 已由 `_recon/build_robots.py` 按 `site.config.json` 生成（不是手写）。
当前已包含：私有页封禁、`?lang=` / utm / 点击标识参数去重、未部署 locale 路径封禁、
只封 CCBot 与 Bytespider、AI 爬虫继承 `*` 组。

部署前只需确认：

- [x] `Disallow: /*?lang=` —— 多语言参数变体去重
- [x] 只封 `CCBot` 和 `Bytespider`（纯数据爬虫），AI 爬虫继承 `*` 组
- [x] 封私有页：`/dashboard.html`、`/sign-in.html`、`/sign-up.html`、`/legal/report-abuse`
- [x] 未部署 locale 路径自动封禁（由配置推导）
- [ ] 激活更多 locale 后重跑 `python _recon/build_robots.py` 与 `python _recon/test_robots.py`

**为什么不能给 AI 爬虫单独建 Allow 组**：Google/Bing 规范规定，爬虫只遵守**最具体的那一个** User-agent 组，其他组（包括 `*`）全部忽略。给某个爬虫建一个只写 `Allow:` 的组，等于让它绕过所有限制——这是原站踩过坑后明确写进注释的教训。
