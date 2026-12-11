# kaka-plugins（全端 `uni_modules` 插件库与双框架演练场）

本仓库统一承载并维护 `kaka-*` 系列跨端 `uni_modules` 插件，同时内置 **`uni-app x`（蒸汽模式 Vapor Mode & VDOM 模式）** 与 **传统 `uni-app`（Vue 3 & Vue 2）** 双宿主可视化测试演练场，Clone 即可在 HBuilderX 中零配置直接运行体验。

---

## 已收录插件

| 插件 ID | 组件标签 | 版本 | 全端支持（除 nvue） | 插件文档 |
| :--- | :--- | :--- | :--- | :--- |
| **`kaka-svg`** | `<ka-svg>` | `v2.0.0` | `uni-app`（Vue 2/3）+ `uni-app x`（Vapor & VDOM）全端 | [查看 kaka-svg 文档](./uni_modules/kaka-svg/readme.md) |

---

## 目录架构

```text
.
├── uni_modules/                         # ★ 所有插件唯一真实源码目录（右键子插件即可独立发布到 DCloud 插件市场）
│   └── kaka-svg/                        # 多颜色全端一致 SVG 矢量组件
├── pages/                               # uni-app x 演练场页面（兼容 Vapor 蒸汽模式与 VDOM 模式）
│   ├── index/index.uvue                 # 插件总导航首页
│   └── kaka-svg/index.uvue              # kaka-svg 全属性交互测试页
├── static/                              # 按插件 ID 隔离的测试静态素材（如 static/kaka-svg/*.svg）
├── scripts/
│   └── sync-uniapp-playground.cjs       # 零依赖增量同步 + fs.watch 热监听器
├── playground-uniapp/                   # ★ 传统 uni-app（Vue 2 / Vue 3）演练场（点击运行自动同步 uni_modules 与 static）
│   ├── pages/
│   │   ├── index/index.vue
│   │   └── kaka-svg/index.vue
│   ├── vite.config.js                   # Vue 3 运行时自动触发增量同步与监听
│   └── vue.config.js                    # Vue 2 运行时自动触发增量同步与监听
├── App.uvue
├── main.uts                             # 统一 main.uts 入口，兼顾 Vapor 蒸汽模式与 VDOM 模式切换
├── manifest.json                        # uni-app x 项目配置
└── pages.json
```

---

## 本地运行与测试指南（全程零终端命令）

### 1. 测试 `uni-app x`（蒸汽模式 & VDOM 模式）
1. 将**仓库根目录**直接拖入 **HBuilderX（建议 5.07+）**。
2. 点击顶部菜单 **运行** -> 选择浏览器、微信开发者工具，或 Android / iOS / HarmonyOS 真机与模拟器（App 端含原生依赖，首次运行请制作自定义调试基座或本地联编）。
3. **切换 Vapor / VDOM 模式**：双击根目录 `manifest.json`，勾选或取消 **蒸汽模式**（`"vapor": true / false`）即可在同一工程内切换两种渲染架构。

### 2. 测试传统 `uni-app`（Vue 3 & Vue 2）
1. 将子目录 **`playground-uniapp`** 拖入 **HBuilderX**。
2. 直接点击顶部菜单 **运行**（浏览器 / 各家小程序开发者工具 / App 标准基座）：
   - 编译启动瞬间，`vite.config.js`（Vue 3）或 `vue.config.js`（Vue 2）会自动将外层 `../uni_modules/*` 与 `../static/*` 增量同步进来并开启实时文件监听；
   - 开发期间只需修改根目录 `uni_modules/<plugin-id>/` 下的唯一源码，保存后自动同步并触发热重载。
3. **切换 Vue 3 / Vue 2**：双击 `playground-uniapp/manifest.json`，切换 Vue 版本选择（`"vueVersion": "3" / "2"`）后重新运行即可。

---

## 发布与新增插件工作流

- **独立发布插件**：在 HBuilderX 项目管理器中展开根目录 `uni_modules/`，右键目标插件（如 `uni_modules/kaka-svg`）-> **发布到插件市场**。
- **新增插件**：在根目录 `uni_modules/` 下新建 `kaka-<name>` 插件，并在 `pages/kaka-<name>/index.uvue` 与 `playground-uniapp/pages/kaka-<name>/index.vue` 添加演示页即可，`sync-uniapp-playground.cjs` 会自动识别并同步所有新增插件。
