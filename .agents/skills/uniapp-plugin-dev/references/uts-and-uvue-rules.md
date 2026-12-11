# UTS 语言强类型规范、`.uvue` 组件与 `ucss` 样式指南

参考来源：`https://doc.dcloud.net.cn/uni-app-x/uts/`、`https://doc.dcloud.net.cn/uni-app-x/vue/`、`https://doc.dcloud.net.cn/uni-app-x/css/`、DCloud 官方 `dcloudio/uni-app-x-ai-rules`

---

## 1. UTS 与 TypeScript 的核心语言差异

UTS（uni type script）在语法上贴近 TypeScript，但在 App 端编译为原生强类型语言（Android → **Kotlin**、iOS → **Swift**、HarmonyOS NEXT → **ArkTS**），在 Web/小程序端编译为 **JavaScript**。编写 `.uts` 与 `.uvue` 时必须严格遵守跨端最小公分母：

### 1.1 类型系统硬约束

- **名义类型系统（Nominal Typing）**：不同于 TS 的结构化类型，两个结构相同但类型名不同的 `type` / `class` 不能隐式互换赋值；对象字面量（尤其在鸿蒙 ArkTS 下）需有明确的目标类型。
- **不支持 `undefined`**：UTS 中彻底没有 `undefined` 概念。所有变量声明时必须初始化，空值统一使用 `null`。
- **严格空安全**：可空类型（如 `T | null`）在访问属性或调用方法前，必须判空或使用可选链 `?.`（确认非空后可使用 `!`）。
- **`any` 表示任意非空类型**：不能直接访问 `any` 的未知属性或隐式当具体类型使用，必须通过 `as` 显式类型断言（如 `res.data as string`）。
- **禁止隐式布尔转换与变量提升**：条件判断写明完整比较式（如 `str.length > 0`、`obj != null`），变量与函数必须先声明后使用。

### 1.2 `UTSJSONObject`（匿名 JSON 对象）

`UTSJSONObject` 是 UTS 处理动态 JSON 结构的内置类型：
- **不支持 Vue 响应式**（需要响应式状态时应定义具名 `type` / `class` 或 `ref`）。
- 创建方式：
  ```uts
  const obj: UTSJSONObject = { name: 'example', count: 1 }
  const parsed = JSON.parseObject('{"name":"example"}')!
  // 或泛型解析
  const parsed2 = JSON.parse<UTSJSONObject>('{"name":"example"}')!
  ```
- 访问与修改：使用下标 `obj['name'] as string`、`obj['name'] = 'next'`，或类型化方法 `getString(key)`、`getNumber(key)`、`getJSON(key)`、`getArray(key)`、`get(key)`、`set(key, val)`。
- **嵌套字面量注意**：初始化 `UTSJSONObject` 时，深层嵌套的对象字面量不一定自动递归转换为 `UTSJSONObject`，需按目标平台行为显式构造或解析。

### 1.3 泛型、异步、正则与数组

- **泛型（Generics）**：支持函数/类/接口泛型及 `JSON.parse<T>()` 等内置 API，但部分内置 API（如 `JSON.parse`）**不支持传入动态类型参数**（不可把外层泛型 `T` 直接透传给 `JSON.parse<T>`）。
- **异步（`Promise` / `async` / `await`）**：支持标准 ES6 `Promise`（`then` / `catch`）与 `async`/`await`；异步 API 的 `complete` 回调参数类型较宽泛，建议在 `success` 与 `fail` 回调中分别处理强类型结果。
- **正则表达式（`RegExp`）**：遵循标准 **ECMAScript 正则子集**，确保转译到 Kotlin / Swift / ArkTS 行为一致；调用 `string.replace(pattern, replacer)` 时，回调函数的所有参数（匹配串、分组 `string | null`、偏移 `number`、原串 `string`）及返回值 `: string` 必须显式标注类型。
- **数组（`Array<T>` / `T[]`）**：与原生 Kotlin/Swift 集合混编互操作时，原生数值/集合类型不能直接等同于 UTS 的 `Array<number>`，需通过 `.map()`、`Number.from()` 等显式转换。

---

## 2. `.uvue` 组件编写规范（Vue 3 组合式 API）

### 2.1 强制组合式 API（`<script setup>`，兼顾 VDOM 与蒸汽模式）

- 官方明确说明：`uni-app x` 新架构与**蒸汽模式（Vapor Mode）**全面采用 Vue 3 **组合式 API（`<script setup>`）**，**不再支持选项式 API（Options API）与 `mixins`**（蒸汽模式完整规范另见 [vapor-mode.md](./vapor-mode.md)）。
- 常用编译宏：
  - `defineProps` / `withDefaults`：明确声明 Props 类型与默认值。
  - `defineEmits`：明确声明事件名与载荷类型（例如 `UniPointerEvent`）。
  - `defineExpose`：`<script setup>` 默认封闭，对外暴露方法或状态必须通过 `defineExpose({ ... })`。
  - `defineOptions`：声明组件名、`inheritAttrs` 及样式隔离策略 2.0 配置（如 `defineOptions({ styleIsolation: 'app-and-page' })`）。
  - `defineModel` / `defineSlots`：Vue 3 组合式双向绑定与插槽声明宏。
- **模板 `ref` 与组件实例**：
  - App 端内置组件的模板 `ref` 指向底层原生元素 `UniElement`，应显式标注 `ref<UniElement | null>(null)`。
  - `<script setup>` 内无 `this`，需要访问当前实例或页面对象时使用 `getCurrentInstance()?.proxy`（例如 `getCurrentInstance()?.proxy?.$page?.getElementById('id')`）。
- **`watch` 与 `computed`**：监听 getter 源或复杂计算属性时，显式标注函数返回类型（如 `(): string | null => props.value`），避免 Kotlin/Swift 编译期类型推导失败。

### 2.2 三类生命周期严格区分

| 生命周期层级 | 常用钩子 | 允许使用位置 |
| :--- | :--- | :--- |
| **应用生命周期** | `onLaunch`、`onShow`、`onHide` | 仅 `App.uvue` |
| **页面生命周期** | `onLoad`、`onShow`、`onReady`、`onHide`、`onUnload` | 仅 `pages/*` 页面组件（普通自定义子组件监听不到） |
| **组件生命周期** | `onMounted`、`onUpdated`、`onBeforeUnmount`、`onUnmounted` | 自定义组件与页面均可 |

> **生命周期避坑**：在 `<script setup>` 中必须以**函数调用**形式注册生命周期，例如 `onUnmounted(() => { ... })`；严禁写成 `function onUnmounted() { ... }`（那只是声明一个永不触发的局部函数，且会遮蔽同名生命周期钩子）。

### 2.3 生态限制

- `uni-app x` 不支持依赖动态 JS 代理的 Vue 插件（如 Pinia、Vuex、vue-i18n），通用插件应保持零第三方 Vue 插件依赖。
- 跨页面通信优先使用 `uni.$emit` / `uni.$on`（EventBus），并记得在卸载时 `uni.$off`。

---

## 3. `ucss` 样式规范（App 原生渲染约束）

`uni-app x` 在 App 端基于原生排版引擎渲染，仅实现 Web CSS 的跨端高性能子集 **`ucss`**，并在 Web/小程序端通过 CSS 重置拉齐表现：

1. **布局模型**：仅支持 **Flex 布局**与绝对定位（`position: absolute`），且全平台 Flex 默认主轴方向统一为**纵向（`flex-direction: column`）**（与浏览器默认 `row` 不同）。
2. **选择器限制**：App 原生端**仅支持 class 选择器**（名称仅允许字母、数字、`_`、`-`）；不支持标签选择器（如 `view`、`text`）、`#id` 选择器、属性选择器及复杂后代/兄弟选择器。
3. **无样式继承**：父元素的 `color`、`font-size` 等字体样式**不会**自动继承给子元素，必须直接写在 `<text>` 的 class 上。
4. **文本约束**：所有可见文本必须包裹在 `<text>` 标签内，不可直接裸放在 `<view>` 中。
5. **滚动容器**：需要滚动的区域必须包裹在 `<scroll-view>`、`<list-view>` 或 `<waterflow>` 内，且通常需设置 `flex: 1`。
6. **样式隔离策略 2.0**：蒸汽模式仅支持样式隔离 2.0（默认 `isolated`），页面/全局同名 class 默认不穿透组件；需要透入样式时通过 `defineOptions({ styleIsolation: 'app-and-page' })` 显式声明。
7. **Web 专有样式隔离**：若某组件在 Web 端使用了 App 原生不支持的选择器（如 `:deep(...)`），必须使用 `<!-- #ifdef WEB -->` 包裹整个 `<style>` 块，避免影响 App 端编译。
