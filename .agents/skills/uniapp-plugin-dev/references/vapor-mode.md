# `uni-app x` 蒸汽模式（Vapor Mode）规范与双模兼容指南

参考来源：`https://doc.dcloud.net.cn/uni-app-x/`（蒸汽模式 / Vapor Mode、样式隔离 2.0、条件编译与组件迁移文档）

---

## 1. 蒸汽模式定位与平台支持版本

**蒸汽模式（Vapor Mode）** 基于 Vue 3 Vapor 架构，**彻底移除虚拟 DOM（VDOM）与运行时 Diff**，在编译期将模板与样式直接编译为高效的字节码或原生渲染指令，直连底层原生渲染管线（App 端）或 Vue Vapor 渲染器（Web 端）。

| 平台 | 最低 HBuilderX 版本 | 说明 |
| :--- | :--- | :--- |
| **App-Harmony（鸿蒙）** | HBuilderX 5.0+ | 原生渲染管线 + Vapor |
| **App-iOS** | HBuilderX 5.11+ | 原生渲染管线 + Vapor |
| **App-Android** | HBuilderX 5.21+ | HBuilderX 5.25+ 起新建 `uni-app x` 项目默认开启蒸汽模式 |
| **Web / H5** | HBuilderX 5.41+ | Web 端采用 Vue Vapor 渲染模式 |
| **小程序（MP-*）** | 无蒸汽模式概念 | 继续沿用小程序原生渲染；跨端代码需注意非 Vapor 路径兼容 |

---

## 2. 项目配置（`manifest.json`）与编译模式

在宿主 `uni-app x` 项目的 `manifest.json` -> `uni-app-x` 节点下配置：

```json
{
  "uni-app-x": {
    "flex-direction": "column",
    "vapor": true,
    "styleIsolationVersion": "2",
    "vapor-render-target": "bytecode",
    "vapor-default-script-lang": "ts"
  }
}
```

- **`vapor`**：`true` 开启蒸汽模式，`false` 使用传统 VDOM 模式；各平台会生成独立的 `vapor/` 编译缓存目录。
- **`vapor-render-target`**：
  - `bytecode`（字节码）：兼顾跨端一致性、包体积与执行效率。
  - `nativecode`（原生机器码）：直通平台原生指令，极致性能。
- **`vapor-default-script-lang`**：未显式标注 `<script lang="...">` 时的默认脚本语言（`ts` / `js` / `uts`）。
- **`styleIsolationVersion`**：蒸汽模式**仅支持样式隔离策略 2.0（`"2"`）**；VDOM 模式向下兼容旧策略，也可显式配置 `"2"` 对齐行为。

---

## 3. 条件编译：区分蒸汽模式与非蒸汽模式

当插件需要同时兼容 **蒸汽模式（Vapor）** 与 **非蒸汽模式（VDOM / 小程序）** 时，使用官方条件编译宏 `VUE3-VAPOR`：

```uvue
<template>
  <!-- #ifdef VUE3-VAPOR -->
  <text>仅蒸汽模式生效</text>
  <!-- #endif -->

  <!-- #ifndef VUE3-VAPOR -->
  <text>非蒸汽模式（VDOM / 小程序）生效</text>
  <!-- #endif -->
</template>
```

> 官方同时支持 `#ifdef !VUE3-VAPOR` 取反写法；在同时兼容多种编译器的插件中，推荐优先使用标准 `#ifndef VUE3-VAPOR`。

---

## 4. 组件编写硬性规范（同时兼容 Vapor 与 VDOM）

若插件的 `.uvue` 组件需要**一份源码同时兼容蒸汽模式与传统 VDOM 模式**，必须遵循二者交集：

### 4.1 仅支持组合式 API，禁止选项式 API 与 `mixins`

- **强制 `<script setup>`**：蒸汽模式**彻底不支持**选项式 API（`export default { data(), methods }`）与 `mixins`，公共逻辑一律抽离为组合式函数（Composables）。
- **脚本语言选择**：虽然蒸汽模式页面支持 `lang="ts"` / `lang="js"`，但**若组件需同时兼容 `uni-app x` VDOM 模式与蒸汽模式**，组件脚本应遵守严格强类型子集（优先 `<script setup lang="uts">`，不依赖 `undefined`、无隐式 `any`、无声明提升）。
- **组件级选项改用 `defineOptions`**：因无法书写 `export default {}`，组件名、`inheritAttrs`、样式隔离等必须用 `defineOptions` 声明。

### 4.2 样式隔离策略 2.0（必读）

蒸汽模式**仅支持样式隔离策略 2.0**：
- 组件默认样式严格隔离（`isolated`），不受全局 `App.uvue` 或页面同名 class 影响。
- 若组件确实需要接收来自页面或应用的样式覆盖，必须在 `<script setup>` 中显式配置 `defineOptions`：
  ```ts
  defineOptions({
    styleIsolation: 'app-and-page'
  })
  ```
- 样式仍须遵循 `ucss` 规范：仅 Flex / 绝对定位、默认纵向、简单 class 选择器、文字必须包裹在 `<text>` 内、无样式继承。

### 4.3 模板指令、Props、透传与 `ref` 约束

| 特性 | 蒸汽模式表现与插件编写规范 |
| :--- | :--- |
| **`defineProps` / `defineEmits`** | 推荐使用 TypeScript/UTS 泛型强类型声明，明确消费所有对外属性与事件 |
| **`defineModel` / `defineSlots` / `defineExpose`** | 支持；确保插槽内容为合法内置/自定义组件，避免依赖复杂动态作用域插槽分发 |
| **`v-memo` 等 VDOM 指令** | **不支持**（无虚拟 DOM Diff 机制） |
| **`v-html`** | App 原生渲染管线不支持向普通标签注入动态 HTML，富文本使用内置 `<rich-text>` |
| **`$attrs` 与 `inheritAttrs`** | 单根节点默认自动合并透传 `class`/`style`/未声明属性与事件；需精细控制时用 `defineOptions({ inheritAttrs: false })` + `useAttrs()`，避免大面积隐式透传 |
| **`flatten` 拍平优化** | 开启 `flatten` 的节点**不响应透传的 `click`/`touch` 事件**，且部分 CSS（`z-index`、`background-image`、`pointer-events`、部分 `box-shadow`）受限 |
| **模板 `ref`** | App 端内置组件 `ref` 获取到的是原生元素 `UniElement`，必须显式标注类型为 `ref<UniElement | null>(null)` |
| **实例访问（无 `this`）** | 禁止使用 `this`；需要访问当前页面/组件代理时使用 `getCurrentInstance()?.proxy`（例如 `getCurrentInstance()?.proxy?.$page?.getElementById('id')`） |

---

## 5. `<native-view>` 与 `utssdk` 插件适配要点

1. **标准模式 `<native-view>` 保持主干一致**：
   - 在蒸汽模式下，原生 UI 组件仍通过 `<native-view @init="onViewInit">` 获取 `UniNativeViewElement` 并绑定各端原生视图，但去掉 VDOM 中间层后挂载与属性同步更直接，事件与接口类型须严格强类型声明，避免旧版 DOM 查找方式。
2. **主线程调度安全**：
   - UTS 插件原生代码中涉及创建、添加、移除或修改原生 UI 视图时，必须确保在平台主线程执行（例如 Android 端通过 `UTSAndroid.getDispatcher('main').async(...)` 切回主线程）。
3. **Android 原生 Gradle 适配（涉及原生工程/自定义构建脚本时）**：
   - `uni-app x` 蒸汽模式下 Android Gradle 需引入 `id 'io.dcloud.uts.auto-register'`，且 Java 编译版本要求提升至 **Java 17**（`JavaVersion.VERSION_17`）。

---

## 6. `uni_modules` `package.json` 蒸汽模式声明

为让 HBuilderX 5.x 与 DCloud 插件市场识别插件已兼容蒸汽模式，需在 `package.json` 中声明 `vapor` 兼容标识（推荐在最新版 HBuilderX 的 `package.json` 可视化界面中核对并勾选）：

```json
{
  "id": "your-plugin-id",
  "vapor": "√"
}
```

### 双模发布前自检

- [ ] 组件全部使用 `<script setup>`，零选项式 API、零 `mixins`、零 `v-memo`。
- [ ] 组件样式隔离符合策略 2.0，外部样式透传或 `defineOptions({ styleIsolation: ... })` 行为符合预期。
- [ ] 需要区分 Vapor 与 VDOM / 小程序的分支已用 `#ifdef VUE3-VAPOR` / `#ifndef VUE3-VAPOR` 隔离。
- [ ] 原生 UI 更新已确保主线程安全，并在蒸汽模式基座与非蒸汽模式（VDOM / 小程序）分别验证编译运行通过。
