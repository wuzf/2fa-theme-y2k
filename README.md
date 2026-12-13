# Y2K Window · 千禧视窗

**[在线体验此主题](https://2fa-themes.pages.dev/#y2k-for-2fa)**

这是 [wuzf/2fa](https://github.com/wuzf/2fa) 项目的主题，不能单独运行：需要先部署 2FA（2.0.0 或更高版本），再在 **设置 → 外观与主题 → 主题 → 社区主题** 中安装。

一款适用于 2FA 的 Y2K / 千禧风格主题。整个界面是千禧年桌面上的一扇窗口：水蓝光泽标题栏和三颗糖果色窗口按钮，左侧资源管理器按服务列出文件夹，右侧是带液晶屏的账户小部件，底部玻璃任务栏放着「开始」圆球（添加账户）、扫描二维码和账户数托盘。

版本 **1.0.0**，主题 ID **`y2k-for-2fa`**，使用 Theme API 2 / SDK API 1。

## 安装

自己构建时（见下方「本地开发」），在 2FA 打开 **设置 → 外观与主题 → 导入主题**，选择 `dist/2fa-theme.zip`，预览后应用外观。

完整前端主题以同源 JavaScript 运行。账户和验证码交给主机 SDK 处理；主题不自行计算 OTP。需要恢复官方界面时，在实例网址后添加 `?safeMode=1`。

## 使用

- 点击验证码复制；下一组验证码、HOTP 和账户菜单沿用主机能力。
- 搜索与服务筛选可同时使用；“视图”中选择分组及排序。
- “管理”中添加或导入账户，使用备份、工具、外观、语言、明暗模式和恢复入口。
- 明暗模式与语言跟随主机；支持主机品牌名称、说明、Logo 和背景。

## 主题设置

| 设置     | 选项        | 默认 |
| -------- | ----------- | ---- |
| 强调色   | 冰蓝 / 莓粉 | 冰蓝 |
| 信息密度 | 舒适 / 紧凑 | 舒适 |
| 背景纹理 | 开 / 关     | 开   |
| 金属光泽 | 开 / 关     | 开   |

## 本地开发

需要 Node.js 20 或更新版本。

```powershell
npm install
npm run build
npm run dev
```

预览：[http://127.0.0.1:4219](http://127.0.0.1:4219)。深色莓粉预览：[打开](http://127.0.0.1:4219/?scheme=dark&accent=pink)。`scheme=dark`、`accent=pink`、`density=compact`、`texture=false`、`gloss=false`、`lang=en` 可组合使用。

预览仅使用合成账户；复制不写入剪贴板，管理操作展示演示弹窗。正式账户的操作需在安装主题的 2FA 实例中完成。

```powershell
$env:HOST_ROOT = (Resolve-Path '..\2fa').Path
npm test
npm run test:host
npm run format:check
```

构建输出 `dist/2fa-theme.zip`、SHA-256 校验文件及完整解包内容。构建支持 `node scripts/build.js --out-dir <目录>`。

## 验证

测试覆盖复制、过期票据、HOTP、离线队列、搜索筛选、键盘导航、卸载与真实主机 SDK 接入。最终 ZIP 另经主机实际导入/导出校验。Chrome 检查浅深色、两种配色和手机/桌面布局。

## 许可证

MIT。SDK 适配基于 Neon Vault、Receipt 和 Pixel，完整保留上游许可证，见 [NOTICE.md](NOTICE.md)。不包含外部图片、远程字体或 CDN 依赖。
