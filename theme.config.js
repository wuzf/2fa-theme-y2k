export const theme = {
  themeApiVersion: 2,
  kind: "app",
  sdkApiVersion: 1,
  id: "y2k-for-2fa",
  name: "Y2K Window · 千禧视窗",
  version: "1.0.0",
  author: "2FA Theme Contributors",
  description:
    "千禧桌面窗口：水蓝标题栏、服务文件夹资源管理器、液晶屏小部件与玻璃任务栏。",
  entry: "src/theme.js",
  preview: "preview.webp",
  styles: [
    "src/styles/tokens.css",
    "src/styles/components.css",
    "src/styles/application.css",
    "src/styles/desktop.css",
  ],
  capabilities: ["accounts", "host-flows", "preferences"],
  settings: [
    {
      key: "density",
      type: "select",
      label: "信息密度 / Density",
      default: "comfortable",
      options: [
        { value: "comfortable", label: "舒适 / Comfortable" },
        { value: "compact", label: "紧凑 / Compact" },
      ],
    },
    {
      key: "accent",
      type: "select",
      label: "强调色 / Accent",
      default: "ice",
      options: [
        { value: "ice", label: "冰蓝 / Ice blue" },
        { value: "pink", label: "莓粉 / Berry pink" },
      ],
    },
    {
      key: "texture",
      type: "boolean",
      label: "背景纹理 / Background texture",
      default: true,
    },
    {
      key: "gloss",
      type: "boolean",
      label: "金属光泽 / Metallic gloss",
      default: true,
    },
  ],
};
