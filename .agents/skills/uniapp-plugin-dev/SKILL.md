---
name: uniapp-plugin-dev
description: >-
  Use this skill when designing, developing, refactoring, debugging, or
  publishing uni_modules component and UTS plugins that must support both
  uni-app (Vue 2 and Vue 3, excluding nvue) and uni-app x (both VDOM mode and
  Vapor Mode / 蒸汽模式) across App (Android, iOS, HarmonyOS), Web/H5, and
  mainstream MiniPrograms.
---

# uni-app / uni-app x（含蒸汽模式）全端插件开发规范

本 Skill 完全基于 DCloud 官方文档提炼，适用于从零架构、重构或发布**同时兼容 `uni-app`（Vue 2 / Vue 3，不含 nvue）与 `uni-app x`（含 VDOM 模式与蒸汽模式 Vapor Mode）全端**（App Android/iOS/HarmonyOS、Web/H5、主流小程序）的 `uni_modules` 插件。

> **唯一权威文档来源**
> - `uni-app`（Vue 2 / Vue 3）、`uni_modules`、条件编译、App-Vue / App-Harmony / 小程序：`https://uniapp.dcloud.net.cn/`
> - `uni-app x`、蒸汽模式（Vapor Mode）、`.uvue`、`ucss`、UTS 语言、UTS 插件与 `<native-view>`：`https://doc.dcloud.net.cn/uni-app-x/`

---

## 按需查阅路由（Progressive Disclosure）

编写或排查任意模块前，**仅按当前涉及的端与主题读取对应参考手册**：

| 当前任务 / 涉及范围 | 参考手册 |
| :--- | :--- |
| 搭建/维护**单仓多插件开源演练场**（`uni-app x` + `playground-uniapp` 零命令自动热同步）、新增插件 SOP 与**最小完备白盒测试矩阵** | [monorepo-playground-and-testing.md](./references/monorepo-playground-and-testing.md) |
| 规划 `uni_modules` 目录结构、easycom 同名 `.vue`/`.uvue` 共存、`package.json`（含 `vapor` 声明）与 `.npmignore` 发布隔离 | [plugin-structure-and-package.md](./references/plugin-structure-and-package.md) |
| 编写条件编译（含 `VUE3-VAPOR`）、处理 `static` 静态资源、文件系统/网络/二进制 Base64 跨端 API 差异 | [conditional-compile-and-api.md](./references/conditional-compile-and-api.md) |
| 编写 `uni-app x` 的 `.uvue` 组件、`.uts` 强类型逻辑、`UTSJSONObject`、生命周期与 `ucss` 样式 | [uts-and-uvue-rules.md](./references/uts-and-uvue-rules.md) |
| 适配 `uni-app x` **蒸汽模式（Vapor Mode）**：`manifest.json`、样式隔离 2.0、`defineOptions`、模板/透传/`flatten` 限制与双模兼容 | [vapor-mode.md](./references/vapor-mode.md) |
| 编写 UTS 插件目录（`interface.uts` / `unierror.uts`）、`<native-view>` 标准模式、App 三端原生混编与 `config.json` | [native-view-app.md](./references/native-view-app.md) |
| 编写同时兼容 Vue 2 与 Vue 3 的 `.vue` 组件、小程序 `options`（`virtualHost`/`styleIsolation`）、App-Vue（含鸿蒙）与各小程序适配 | [uniapp-compat-and-mp.md](./references/uniapp-compat-and-mp.md) |

---

## 全端技术路线总览（不含 nvue）

| 框架 / 渲染模式 | 目标运行端 | 推荐入口文件 | 底层渲染 / 能力模型 |
| :--- | :--- | :--- | :--- |
| **`uni-app x` 蒸汽模式**（`VUE3-VAPOR`） | App（鸿蒙 5.0+ / iOS 5.11+ / Android 5.21+）+ Web（5.41+） | `components/<name>/<name>.uvue` + `utssdk/app-*` | 去除 VDOM，模板直编字节码/原生渲染指令或 Vue Vapor；仅支持 `<script setup>` 与样式隔离 2.0 |
| **`uni-app x` VDOM 模式**（`!VUE3-VAPOR`） | App（Android / iOS / HarmonyOS）+ Web + 小程序（微信/支付宝等） | `components/<name>/<name>.uvue` + `utssdk/app-*` | 原生渲染（App 端 UTS → Kotlin/Swift/ArkTS），原生 UI 扩展使用 `<native-view>` 标准模式；小程序不支持 `<native-view>` |
| **`uni-app`**（Vue 2 & Vue 3） | Web / H5 | `components/<name>/<name>.vue` | 标准 Web 渲染 |
| **`uni-app`**（Vue 2 & Vue 3） | App-Vue（Android / iOS） | `components/<name>/<name>.vue` | WebView 渲染（逻辑与视图分离；重 DOM 交互可用 `renderjs`；原生能力可调 UTS API 插件） |
| **`uni-app`**（Vue 3） | App-Harmony（HarmonyOS NEXT） | `components/<name>/<name>.vue` | 鸿蒙 ArkWeb 渲染（**无 `plus` 对象**，原生能力通过 `utssdk/app-harmony/` 扩展） |
| **`uni-app`**（Vue 2 & Vue 3） | 主流小程序（微信/支付宝/抖音/百度/QQ/快手/鸿蒙元服务） | `components/<name>/<name>.vue` | 各平台原生小程序自定义组件（无蒸汽模式；注意 `options`、`virtualHost`、`styleIsolation` 及沙盒路径协议差异） |

---

## 官方规范核心红线

1. **同名双文件隔离框架**：同一 `easycom` 组件目录下同时提供 `<name>.vue`（供 `uni-app` Vue 2/3）与 `<name>.uvue`（供 `uni-app x` VDOM & Vapor 双模），避免把 UTS 强类型语法混入供 Vue 2 编译的文件。
2. **`uni-app x` 强制 `<script setup>` 且兼容蒸汽模式**：蒸汽模式彻底不支持选项式 API 与 `mixins`，不支持 `v-memo` 等 VDOM 指令；组件选项必须使用 `defineOptions(...)`，并按**样式隔离策略 2.0** 编写；卸载清理必须调用 `onUnmounted(() => ...)`，禁止用 `function onUnmounted()` 遮蔽。
3. **蒸汽模式差异显式分流**：需要区分蒸汽模式与非蒸汽模式（VDOM / 小程序）时，使用 `#ifdef VUE3-VAPOR` / `#ifndef VUE3-VAPOR`（或 `!VUE3-VAPOR`）；小程序端无蒸汽模式。
4. **传统 `uni-app` 单文件兼容 Vue 2 & 3**：`<name>.vue` 使用 **Options API**，销毁钩子同时声明 `beforeDestroy` 与 `beforeUnmount`（或 `destroyed` 与 `unmounted`），`v-model` 与深度选择器按 `#ifdef VUE2` / `#ifdef VUE3` 区分。
5. **UTS 强类型与空安全**：UTS 采用名义类型系统、**不支持 `undefined`**（空值一律用 `null`），可空对象必须判空或用 `?.`，`any` 不可隐式解包（需 `as`），变量与函数无声明提升。
6. **原生 `<native-view>` 隔离与线程安全**：`UniNativeViewElement` 及 `bindAndroidView` / `bindIOSView` / `bindHarmony*` 仅属于 `uni-app x` App 端，与传统 `uni-app` 共存须用 `#ifdef UNI-APP-X` 隔离；UTS 原生层操作 UI 视图须确保在主线程执行。
7. **鸿蒙 `APP-HARMONY` 禁止调用 `plus.*`**：鸿蒙端无 HTML5+ 运行时，文件/WebView 通信应使用 `uni.getFileSystemManager()`、`uni.createWebviewContext()` 或 `utssdk/app-harmony/` 原生混编。
8. **原生 `config.json` 严禁写注释**：`utssdk/app-{android,ios,harmony}/config.json` 必须为严格标准 JSON，修改原生依赖或清单后需重新制作自定义基座或触发原生编译生效。
9. **条件编译严禁跨互斥平台 `&&`**：多平台组合用 `||`；框架/模式维度（`VUE2`、`VUE3`、`UNI-APP-X`、`VUE3-VAPOR`）与平台维度组合时优先使用嵌套 `#ifdef`。
10. **Git 管理与发布隔离**：开发辅助目录（如 `.agents/`）纳入 Git 时，插件根目录必须配置 `.npmignore` 过滤，确保上传 DCloud 插件市场时包体纯净。
