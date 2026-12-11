# 传统 `uni-app`（Vue 2 & Vue 3 同文件兼容）与全小程序开发规范

参考来源：`https://uniapp.dcloud.net.cn/tutorial/migration-to-vue3.html`、`https://uniapp.dcloud.net.cn/tutorial/vue3-components.html`、`https://uniapp.dcloud.net.cn/tutorial/renderjs.html`

> 适用范围：`uni-app` Vue 2 与 Vue 3 共用的 `.vue` 组件，覆盖 **Web/H5**、**App-Vue（Android / iOS / HarmonyOS）** 与 **主流小程序（微信、支付宝、抖音、百度、QQ、快手、鸿蒙元服务）**，**不含 nvue**。

---

## 1. 单文件 `.vue` 同时兼容 Vue 2 与 Vue 3 的核心写法

当同一个 `<comp-name>.vue` 需要同时服务 Vue 2 与 Vue 3 项目时，必须以二者的兼容交集编写：

### 1.1 脚本规范（统一 Options API）

- **使用 Options API**（不写 `<script setup>`，不写 `lang="ts"`），保证无需额外配置即可在 Vue 2 与 Vue 3 工程中直接编译。
- **销毁生命周期双写**：Vue 2 仅识别 `beforeDestroy` / `destroyed`，Vue 3 仅识别 `beforeUnmount` / `unmounted`。在 Options API 中**同时声明两个钩子指向同一清理方法**，互不冲突：
  ```js
  export default {
    name: 'MyComponent',
    emits: ['click'], // Vue 3 消除事件告警，Vue 2 自动忽略
    props: {
      value: { type: String, default: '' }
    },
    beforeDestroy() {
      this.cleanup()
    },
    beforeUnmount() {
      this.cleanup()
    },
    methods: {
      cleanup() {
        // 释放定时器、事件监听或外部引用
      }
    }
  }
  ```

### 1.2 `v-model` 跨 Vue 2 / Vue 3 兼容

Vue 2 默认使用 `value` + `input`，Vue 3 默认使用 `modelValue` + `update:modelValue`。若组件需要支持 `v-model`，可通过条件编译同时声明：

```js
export default {
  // #ifdef VUE2
  model: {
    prop: 'value',
    event: 'input'
  },
  // #endif
  props: {
    // #ifdef VUE2
    value: { type: String, default: '' },
    // #endif
    // #ifdef VUE3
    modelValue: { type: String, default: '' },
    // #endif
  },
  emits: ['update:modelValue'],
  computed: {
    innerValue() {
      // #ifdef VUE2
      return this.value
      // #endif
      // #ifdef VUE3
      return this.modelValue
      // #endif
    }
  },
  methods: {
    emitValue(val) {
      // #ifdef VUE2
      this.$emit('input', val)
      // #endif
      // #ifdef VUE3
      this.$emit('update:modelValue', val)
      // #endif
    }
  }
}
```

### 1.3 样式深度选择器按 Vue 版本区分

```css
/* #ifdef VUE2 */
.wrapper ::v-deep .inner {
  width: 100%;
  height: 100%;
}
/* #endif */

/* #ifdef VUE3 */
.wrapper :deep(.inner) {
  width: 100%;
  height: 100%;
}
/* #endif */
```

---

## 2. 小程序自定义组件 `options` 配置规范

在微信、支付宝等小程序平台编译自定义组件时，可通过组件选项 `options` 控制宿主节点与样式隔离行为：

```js
export default {
  options: {
    virtualHost: true,       // 将自定义组件根节点虚拟化，消除额外包裹层导致的 Flex 布局失效
    multipleSlots: true,     // 启用多具名插槽支持
    styleIsolation: 'shared' // 可选：'isolated'（默认隔离）| 'apply-shared'（外部可影响内部）| 'shared'（双向共享）
  }
}
```

- **`virtualHost: true`**：小程序默认会在自定义组件外包一层宿主节点，容易导致外部传入的 `flex`、`width`、`height` 或 `class` 布局错位；开启虚拟节点后布局行为更接近标准 Vue 组件（注意测试外部 `class` / `style` 在微信、支付宝、Vue 2 与 Vue 3 中的透传表现，必要时显式接收 `customClass` / `customStyle`）。
- **`styleIsolation`**：`addGlobalClass: true` 等价于 `styleIsolation: 'apply-shared'`。

---

## 3. App-Vue（Android / iOS / HarmonyOS）能力与差异

### 3.1 App-Vue（Android / iOS）

- **视图层与逻辑层分离**：运行在 WebView 架构下，模板编译器不支持任意非内置原生 HTML/SVG 标签直接书写；`v-html` 在 App 端缺乏完整浏览器 DOM 行为，富文本片段推荐使用 `<rich-text>`。
- **`renderjs`（视图层脚本）**：当组件需要在 App-Vue（Android / iOS）与 H5 中直接操作真实浏览器 DOM、`window`、`document`、`<canvas>` 或重交互矢量图形时，可使用 `<script module="xxx" lang="renderjs">` 在视图层运行，并通过属性监听（`:prop` + `:change:prop`）与逻辑层通信。
- **`<image>` 渲染注意**：`<image>` 默认宽高为 `320px × 240px`，通常需要显式设置宽高与 `mode`（如 `aspectFit`）；使用 Data URI（如 `data:image/svg+xml;base64,...`）时需保证矢量源码包含明确尺寸信息避免解码尺寸为 0。

### 3.2 App-Harmony（传统 `uni-app` Vue 3 鸿蒙端）

- **无 `plus` 对象**：`plus.io`、`plus.webview`、`$getAppWebview()` 等 HTML5+ API 在鸿蒙端全部不可用，必须用条件编译隔离。
- **WebView 通信**：控制 `<web-view>` 需使用标准 `uni.createWebviewContext(id, this).evalJs(...)`，H5 侧通过 `uni.webView.postMessage` 配合 `@message` 双向通信。
- **本地静态资源**：`<web-view src="/static/...">` 内部引用同目录静态资源优先用相对路径，避免触发 ArkWeb 跨域拦截；读取包内文件走 `uni.getFileSystemManager()`。
- **原生能力扩展**：需要调用鸿蒙系统 Kit 时通过 `utssdk/app-harmony/` 的 UTS/ArkTS 插件桥接。

---

## 4. 主流小程序端共性与平台差异

覆盖：`MP-WEIXIN`（微信）、`MP-ALIPAY`（支付宝）、`MP-TOUTIAO`（抖音）、`MP-BAIDU`（百度）、`MP-QQ`（QQ）、`MP-KUAISHOU`（快手）、`MP-HARMONY`（鸿蒙元服务）。

1. **优先用 `MP` 统一条件编译**：各家小程序通用逻辑优先使用 `<!-- #ifdef MP -->` / `// #ifdef MP`，仅在存在平台特异行为时再细化 `MP-WEIXIN`、`MP-ALIPAY`、`MP-TOUTIAO` 等分支。
2. **文件系统与路径协议**：
   - 微信 `wxfile://`、支付宝 `apfile://`、抖音 `ttfile://` 互不兼容，**禁止硬编码路径协议**，动态读写统一基于 `uni.env.USER_DATA_PATH`。
   - `static/` 打包在代码包内且只读；部分小程序在 `fs.readFile` 时对路径是否带前导 `/` 存在差异，做好路径规范化或容错。
3. **媒体 / `<image>` 与 Data URI 差异**：
   - 微信小程序 `<image>` 不支持直接加载 `.svg` 文件路径，需通过 Base64 Data URI（`data:image/svg+xml;base64,...`）或位图呈现；支付宝原生支持部分 SVG 路径，抖音对原生 SVG 兼容较弱。统一走带完整 MIME 头的 Base64 Data URI 是跨小程序最稳妥的矢量显示路径。
   - 支付宝、抖音等小程序沙盒环境可能不存在全局 `TextEncoder` / `TextDecoder`，须避免直接依赖。
4. **`uni-app x` 小程序现状与蒸汽模式说明**：
   - `uni-app x` 现阶段核心已全面支持微信小程序（`MP-WEIXIN`）与支付宝小程序（`MP-ALIPAY`），其余小程序平台陆续适配中；所有小程序端均不支持 `<native-view>`，务必通过条件编译隔离。
   - **小程序端无蒸汽模式（Vapor Mode）概念**：即使宿主项目开启蒸汽模式，小程序端仍走非蒸汽编译路径（处于 `#ifndef VUE3-VAPOR` 分支），跨端插件须做好降级兼容。
