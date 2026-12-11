# 单仓多插件双宿主架构、自动热同步与最小完备测试矩阵

本手册适用于以**单一开源 Git 仓库（Monorepo Showcase）**统一承载、联调并独立发布一个或多个**同时兼容 `uni-app`（Vue 2 / Vue 3，不含 nvue）与 `uni-app x`（含蒸汽模式 Vapor Mode 与 VDOM 模式）**的 `uni_modules` 插件。

---

## 1. 为什么采用「根目录 `uni-app x` + `playground-uniapp` 自动同步」架构？

跨 `uni-app` 与 `uni-app x` 双框架开发插件时，需要同时满足四个工程诉求：
1. **HBuilderX 右键一键独立发版**：插件真身必须直接位于标准工程根目录的 `uni_modules/<plugin-id>/` 下，右键任意子插件即可独立打包发布到 DCloud 插件市场。
2. **共用 1 个 App 自定义调试基座**：多个含 `utssdk/app-*` 原生依赖的插件放在同一个 `uni-app x` 主工程下，只需制作一次 Android / iOS / HarmonyOS 自定义基座即可联调全部插件（注意：不同插件引用同一原生三方库时须对齐版本号）。
3. **开源用户 Clone 即运行（跨平台零软链接、零手动命令）**：不依赖操作系统相关的软链接（如 Windows `mklink /J`），也不要求运行前手敲同步命令。
4. **Git 严格单一数据源（Single Source of Truth）**：利用传统 `uni-app` 在 HBuilderX 点击「运行」时**自动执行** `vite.config.js`（Vue 3）与 `vue.config.js`（Vue 2）的内置机制，在编译扫描 `easycom` 前毫秒级增量同步 `../uni_modules/*` 与 `../static/*` 并挂载 `fs.watch`，将衍生副本加入 `.gitignore`。

---

## 2. 标准仓库目录蓝图

```text
<repo-root>/                             # ★ 根目录 = 标准 uni-app x 演练场工程（一键切换 Vapor / VDOM）
├── .agents/skills/uniapp-plugin-dev/    # 通用全端插件开发规范 Skill
├── uni_modules/                         # ★ 所有插件唯一真实源码目录
│   ├── <author>-<plugin-a>/             # 插件 ID 遵循 <author>-<name>，组件标签可用简写前缀（如 <ka-svg>）
│   └── <author>-<plugin-b>/
├── pages/
│   ├── index/index.uvue                 # 插件合集导航首页（严格 <script setup lang="uts"> + ucss）
│   └── <plugin-id>/index.uvue           # 各插件专属交互测试页
├── static/
│   └── <plugin-id>/                     # 按插件 ID 隔离测试静态资源，防止互相污染
├── scripts/
│   └── sync-uniapp-playground.cjs       # 通用零依赖增量同步 + fs.watch 热监听脚本（CommonJS，ESM/CJS 双通）
├── playground-uniapp/                   # ★ 传统 uni-app 演练场工程（一键切换 Vue 3 / Vue 2）
│   ├── uni_modules/                     # （自动同步生成，写入根 .gitignore）
│   ├── static/                          # （自动同步生成，写入根 .gitignore）
│   ├── pages/
│   │   ├── index/index.vue              # Options API 编写，Vue 2 & Vue 3 双通
│   │   └── <plugin-id>/index.vue
│   ├── App.vue
│   ├── index.html                       # Vue 3 Vite H5 入口
│   ├── main.js                          # #ifndef VUE3 / #ifdef VUE3 双兼容启动入口
│   ├── uni.promisify.adaptor.js         # Vue 2 Promise 适配
│   ├── manifest.json                    # 切换 "vueVersion": "3" | "2"
│   ├── pages.json
│   ├── vite.config.js                   # Vue 3 启动时自动调用 sync-uniapp-playground.cjs
│   └── vue.config.js                    # Vue 2 启动时自动调用 sync-uniapp-playground.cjs
├── App.uvue                             # <script setup lang="uts">
├── index.html                           # script src="/main"（无后缀，自动匹配 main.uts）
├── main.uts                             # ★ 必须用 main.uts（而非 main.ts），确保取消蒸汽模式切 VDOM 时不报错
├── manifest.json                        # "uni-app-x": { "vapor": true, "styleIsolationVersion": "2" }
├── pages.json
├── .gitignore
└── README.md
```

---

## 3. 双宿主「单工程双模」关键技巧

### 3.1 `uni-app x` 主工程：1 个工程通测「蒸汽模式 + VDOM 模式」

- **入口文件命名铁律**：HBuilderX 5.31+ 新建蒸汽模式默认生成 `main.ts` 与无 `lang` 的 `<script setup>`；虽然蒸汽模式兼容 `main.ts` 和 `main.uts`，但取消勾选蒸汽模式切回 **VDOM 模式**时编译器**仅识别 `main.uts`** 且要求强类型 UTS 语法。
- **最佳实践**：主工程统一使用 **`main.uts`**，且 `App.uvue` 与 `pages/**/*.uvue` 演示页统一使用 `<script setup lang="uts">` + 严格 `ucss` 编写。这样只需在 `manifest.json` 切换 `"vapor": true / false`，**同一个工程即可零报错测试 Vapor 与 VDOM 两种架构**（且无需为蒸汽模式的 `ts`/`js`/`uts` 默认语言选项重复建工程，因为插件组件自身已显式声明 `lang="uts"`）。

### 3.2 `playground-uniapp` 子工程：1 个工程通测「Vue 3 + Vue 2」

- `main.js` 保持官方 `#ifndef VUE3` / `#ifdef VUE3` 双分支入口；
- 演示页 `.vue` 统一采用 **Options API**（不写 `<script setup>` 和 `lang="ts"`）；
- 同时放置 `vite.config.js` 与 `vue.config.js`，顶部第一行调用 `sync-uniapp-playground.cjs` 的 `setupSync()`：
  - **增量比对（`size` + `mtimeMs`）**：仅复制真正发生变更的文件并清理已删除文件，防止无差别覆写触发无限热重载死循环；
  - **句柄解绑（`watcher.unref()`）**：在开发服务常驻时持续热同步，在执行单次发行构建（`build`）完成后不阻塞 Node 进程退出；
  - **全局单例防重（`global.__...__`）**：防止配置热重载时重复注册多个 `fs.watch` 句柄。

---

## 4. 新增一个插件的标准 SOP（4 步法）

1. **创建插件目录**：在根目录创建 `uni_modules/<author>-<name>/`，按 [plugin-structure-and-package.md](./plugin-structure-and-package.md) 初始化 `package.json`（含 `"vapor": "√"`）、`.npmignore`、`readme.md`、`changelog.md`。
2. **双管线实现**：
   - 组件类插件：在 `components/<comp-name>/` 下同时编写 `<comp-name>.uvue`（`<script setup lang="uts">` + 样式隔离 2.0）与 `<comp-name>.vue`（Options API + 销毁双钩子 + `virtualHost`）；纯算法拆分为 `utssdk/`（UTS 强类型）与 `common/`（纯 JS）。
   - 原生扩展：三端原生实现放入 `utssdk/app-{android,ios,harmony}/`，涉及 `UniNativeViewElement` 的代码用 `// #ifdef UNI-APP-X` 隔离，UI 操作确保切回主线程。
3. **编写双端对齐演示页**：
   - 测试静态素材放入 `static/<plugin-id>/`；
   - 新增 `pages/<plugin-id>/index.uvue` 与 `playground-uniapp/pages/<plugin-id>/index.vue`，在两边的 `pages.json` 与 `pages/index/index.(uvue|vue)` 导航列表注册（同步脚本会自动同步新插件与新素材，无需修改脚本）。
4. **最小矩阵验收与右键发布**：按下方白盒矩阵完成测试后，在 HBuilderX 右键 `uni_modules/<plugin-id>` -> **发布到插件市场**。

---

## 5. 全端插件「最小完备白盒测试矩阵」推导法

**核心原则**：不要做「框架 × 版本 × 模式 × 15 个端」的盲目笛卡尔积穷举测试，而是**按插件源码中的实际条件编译分支（`#ifdef`）与独立底层渲染器拆分等价类**，每个等价类测 1 个代表端即可 100% 覆盖全部代码逻辑：

| 序号 | 宿主工程与配置 | 运行目标端 | 覆盖的代码等价类分支 |
| :--- | :--- | :--- | :--- |
| **1** | `playground-uniapp`（Vue 3，最后切一次 Vue 2 验编译） | **Web / H5（Chrome）** | `.vue` + `common/*.js` 的 `#ifdef WEB \|\| H5` 分支及浏览器事件/样式 |
| **2** | 同上 | **任一主流小程序**（如微信小程序） | `.vue` 的 `virtualHost` / `styleIsolation` + `#ifdef MP` 文件系统/沙盒 API 分支 |
| **3** | 同上 | **App-Vue**（Android 或 iOS 任一，标准基座） | `.vue` WebView 渲染 / `renderjs` + `#ifdef APP-PLUS`（非鸿蒙 `plus.*` API）分支 |
| **4** | 根目录 `uni-app x`（`vapor: true` 蒸汽模式） | **Web（Chrome）** | `.uvue` Web Vapor 渲染器 + `utssdk/` 的 `#ifdef WEB` 分支 |
| **5** | 同上 | **微信小程序** | `.uvue` 小程序非蒸汽编译路径（`#ifndef VUE3-VAPOR`）+ `utssdk/` 非 Web JS 分支 |
| **6** | 同上 | **App-Android**（自定义基座/联编） | `utssdk/app-android/` Kotlin 原生实现 + Vapor 原生视图桥接与主线程调度 |
| **7** | 同上 | **App-iOS**（Mac 模拟器/自定义基座） | `utssdk/app-ios/` Swift 原生实现 + `UTSiOS.destroyInstance` 内存释放 |
| **8** | 同上 | **App-Harmony**（鸿蒙模拟器/真机） | `utssdk/app-harmony/` ArkTS / `.ets` `@Builder` 原生实现（无 `plus` 环境） |
| **9** | 根目录 `uni-app x`（切 `vapor: false` VDOM 模式） | **任一 App 端编译运行一次** | 验证 `.uvue` 与 `.uts` 在非蒸汽模式下直接全量转译为原生强类型语言无类型推导报错 |

> 若某插件在特定平台写了专属差异分支（例如同时写了 `#ifdef MP-WEIXIN` 和 `#ifdef MP-ALIPAY`，或传统鸿蒙 `#ifdef APP-HARMONY` 专属逻辑），再针对该专属 `#ifdef` 增加对应端次即可。
