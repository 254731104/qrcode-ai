# 浏览器 E2E 验证记录

> 日期：2026/12/10 14:22:05　站点：http://127.0.0.1:8765
> 方式：原生 CDP 驱动 Chrome headless，真实 DOM 交互（非 DOM stub）
> 结果：**36/36 通过，0 失败**

| 编号 | 路径 | 预期 | 实际 | 判定 |
|---|---|---|---|---|
| PAGE /index.html | /index.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /qr-code.html | /qr-code.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /custom-qr-code.html | /custom-qr-code.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /qr-code-art.html | /qr-code-art.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /barcode-generator/editor.html | /barcode-generator/editor.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /utm-builder.html | /utm-builder.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /deep-link-generator.html | /deep-link-generator.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /pricing.html | /pricing.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /dashboard.html | /dashboard.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /sign-in.html | /sign-in.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /sign-up.html | /sign-up.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /contact.html | /contact.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /affiliate-program.html | /affiliate-program.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /tracking.html | /tracking.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /url-shortener.html | /url-shortener.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /templates.html | /templates.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| PAGE /features.html | /features.html | HTTP 200 + H1 + 正文 > 200 字符 | true | PASS |
| QR-01 | 首页 | 输入文本后二维码画布改变 | true | PASS |
| QR-02 | 首页 | 清空输入后不编码占位符 URL，应有错误提示 | true | PASS |
| QR-03 | 首页 | 超长输入给出明确错误而非静默失败 | true | PASS |
| EXP-01 | 二维码编辑器 | SVG 导出包含模块路径（非仅定位眼） | true | PASS |
| EXP-02 | 二维码编辑器 | PNG 画布可导出为非空 dataURL | true | PASS |
| ART-01 | 二维码艺术页 | 点击 Generate 后画布内容变化 | true | PASS |
| ART-02 | 二维码艺术页 | 二维码编码内容不含 __SITE_URL__ 占位符 | true | PASS |
| AUTH-01 | 注册页 | 新邮箱注册成功并跳转 dashboard | true | PASS |
| AUTH-02 | 登录页 | 已有账号可用邮箱登录（无需密码框） | true | PASS |
| AUTH-03 | 登录页 | 演示账号填充后获得 Super admin 角色 | true | PASS |
| AUTH-04 | 注册页 | 非法邮箱被拒绝且不产生账号 | true | PASS |
| STATE-01 | 全站 | 主题切换写入 qrcode-theme | true | PASS |
| STATE-02 | 营销页 | 营销页主题与全站主题键同步 | true | PASS |
| STATE-03 | 后台 | 语言按钮切换后写入 qra.locale | true | PASS |
| DATA-01 | 后台 | 退出登录不丢失工作区数据（业务数据属浏览器资产） | true | PASS |
| DATA-02 | 后台 | 创建链接后配额 used 递增且渲染更新 | true | PASS |
| ERR-01 | /no-such-page-e2e | 404 | 404 | PASS |
| ERR-02 | 首页 | 页面无可见未替换占位符 | true | PASS |
| ERR-03 | 全站 | 页面运行期间无未捕获 JS 异常 | true | PASS |

## JS 异常

无