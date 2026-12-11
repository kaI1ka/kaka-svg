# kaka-svg

`kaka-svg`（组件名 `<ka-svg>`）是一款**全端兼容（除 nvue 外）且视觉表现严格一致**的**多颜色 SVG 矢量渲染组件**，一份用法同时支持：

- **`uni-app x`**：同时兼容 **蒸汽模式（Vapor Mode）** 与 **VDOM 模式**（App-Android / App-iOS / App-HarmonyOS NEXT / Web / 小程序）
- **`uni-app`**：同时兼容 **Vue 2** 与 **Vue 3**（Web/H5 / App-Vue Android & iOS / App-Harmony / 微信、支付宝、抖音、百度、QQ、快手、鸿蒙元服务等主流小程序）

---

## 核心特性

- **多维智能着色**：支持单色（`color`）、去重调色板多色（`colors`，默认 `colorMode="unique"`，自动归一 `#333` 与 `#333333` 等价色值）、节点顺序多色（`colorMode="index"`）以及精确字典映射（`colorMap`）；通吃 XML 属性、`style="..."` 行内样式、`<style>` 样式块、`currentColor` 以及无显式 `fill` 属性的 Iconfont 纯路径图标，自动保护 `url(#gradient)` 渐变引用（渐变内的 `stop-color` 仍可独立改色）。
- **四类输入源通吃**：支持项目本地路径（如 `/static/logo.svg`）、远程网络地址（`https://...`）、原始 `<svg>...</svg>` 字符串以及 `data:image/svg+xml` Data URI。
- **全端表现拉齐**：内置 SVG 命名空间、`viewBox`、固有分辨率与 `preserveAspectRatio` 规范化引擎，确保 `aspectFit` / `aspectFill` / `scaleToFill` 三种缩放裁剪模式在 AndroidSVG、iOS SVGKit、HarmonyOS `@ohos/svg`、Web 与各家小程序 `<image>` 上完全一致。
- **丰富视觉与交互控制**：内置 `size` / `width` / `height`、`strokeWidth`（线性图标粗细调节）、`rotate`、`flip`（镜像翻转）、`spin`（加载旋转动画）、`bgColor`、`radius`、`padding`、`opacity`、`disabled`、内存缓存与并发去重。
- **零外部运行时隐患**：内置纯算法 UTF-8 <-> Base64 编解码器，不依赖支付宝/抖音等小程序环境可能缺失的 `TextEncoder` / `btoa`。

---

## 各端底层渲染机制

| 框架与运行端 | 底层渲染实现 |
| :--- | :--- |
| **`uni-app x` App-Android**（VDOM & Vapor） | `<native-view>` + `com.caverock:androidsvg:1.4`（`SVGImageView` 原生矢量绘制） |
| **`uni-app x` App-iOS**（VDOM & Vapor） | `<native-view>` + `SVGKit 3.0.0`（主线程自适应采样 + `UIImageView`） |
| **`uni-app x` App-Harmony**（VDOM & Vapor） | `<native-view>` + `@ohos/svg 2.2.2`（ArkUI `Canvas` 矢量渲染） |
| **`uni-app x` Web / 小程序** | 规范化着色后编码为标准 `data:image/svg+xml;base64,...` 由 `<image>` 隔离渲染（避免多实例渐变 `id` 冲突） |
| **`uni-app`（Vue 2 & Vue 3）全端**（Web / App-Vue / App-Harmony / 各小程序） | 规范化着色后编码为标准 `data:image/svg+xml;base64,...` 由 `<image>` 渲染（App-Plus 本地包资源走 `plus.io`，鸿蒙与小程序走 `FileSystemManager`） |

> **重要提示**
> 1. **`uni-app x` App 端真机运行**：由于引入了 Android / iOS / HarmonyOS 原生 SVG 依赖库，首次导入插件或修改 `utssdk/app-*/config.json` 后，请**重新制作自定义调试基座**或直接运行原生联编。
> 2. **小程序加载远程网络 SVG**：当 `src` 为 `https://...` 时，请确保该域名已加入对应小程序后台的 `request` 合法域名白名单。

---

## 快速上手（Easycom 免引入，直接使用 `<ka-svg>`）

### 1. 基础用法与尺寸控制

可通过 `size` / `width` / `height` 属性控制尺寸（纯数字默认 `px`，支持 `rpx`、`%` 等单位），也可直接通过 `class` 或 `style` 控制：

```html
<!-- 单色着色 + size 快捷尺寸 -->
<ka-svg src="/static/icons/home.svg" color="#3B87F6" :size="32" />

<!-- 支持 rpx 与外部 class 控制宽高 -->
<ka-svg src="/static/icons/logo.svg" size="64rpx" />
<ka-svg src="/static/icons/logo.svg" class="custom-logo" />
```

### 2. 多颜色设置（三种灵活方案）

```html
<!-- 方案 A（默认 unique 调色板模式）：按去重后的原色出现顺序批量替换所有同色路径；空字符串 '' 可跳过保留原色 -->
<ka-svg
  src="https://cdn.example.com/illustration.svg"
  :colors="['#1E293B', '', '#3B87F6', '#10B981']"
  width="200px"
  height="140px"
/>

<!-- 方案 B（index 节点顺序模式）：按节点在 SVG 中的出现顺序逐一改色（适合将原本同色的多条路径改为不同颜色） -->
<ka-svg
  src="/static/icons/signal-bars.svg"
  :colors="['#10B981', '#10B981', '#F59E0B', '#E5E7EB']"
  color-mode="index"
  :size="32"
/>

<!-- 方案 C（colorMap 字典映射模式）：按原色值精确映射（自动兼容 #333 / #333333 与大小写，优先级最高） -->
<ka-svg
  :src="rawSvgXml"
  :color-map="{ '#333': '#FFFFFF', 'currentColor': '#07C160' }"
  :size="36"
  bg-color="#1E293B"
  :radius="8"
  :padding="6"
/>
```

### 3. 线性粗细、旋转翻转与加载动画

```html
<!-- 调整线性图标描边粗细 + 镜像翻转 -->
<ka-svg
  src="/static/icons/arrow-right.svg"
  color="#333333"
  :stroke-width="2.2"
  flip="horizontal"
  :size="28"
/>

<!-- 持续旋转动画（Loading 图标） -->
<ka-svg
  src="/static/icons/loading.svg"
  color="#1989FA"
  spin
  :spin-duration="800"
  :size="24"
/>
```

### 4. 调试查看 SVG 可替换颜色槽位

开启 `debug` 或监听 `@load` 事件，即可直接查看当前 SVG 内的去重调色板 `uniqueColors` 与全部颜色节点 `colors`：

```html
<ka-svg src="/static/icons/complex.svg" debug @load="onSvgLoad" />
```

---

## API 文档

### Props

| 属性名 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `src` | `string` | `''` | SVG 资源：本地路径（`/static/...`）、网络地址（`http(s)://...`）、`<svg>` XML 字符串或 `data:image/svg+xml` Data URI |
| `color` | `string` | `''` | 单色整体着色（不传 `colors` 且未命中 `colorMap` 时生效；无显式颜色属性的纯路径 SVG 也会自动填充） |
| `colors` | `string[]` | `[]` | 多色替换数组，优先级高于 `color`；数组中某项传 `''` 可跳过并保留该槽位原色 |
| `colorMode` | `'unique' \| 'index'` | `'unique'` | `colors` 匹配模式：`'unique'` 按去重后的原色调色板批量替换所有同色节点；`'index'` 按文档出现顺序逐个节点替换 |
| `colorMap` | `object / UTSJSONObject` | `null` | 精确颜色映射表（自动合并 `#rgb`/`#rrggbb` 并忽略大小写，优先级最高），如 `{ '#333': '#3B87F6', 'currentColor': '#07c160' }` |
| `size` | `number \| string` | `''` | 同时设置宽高（纯数字自动补 `px`，支持 `'48rpx'`、`'100%'` 等；未传任何尺寸且无外部样式时默认 `24px`） |
| `width` | `number \| string` | `''` | 容器宽度（优先级高于 `size`） |
| `height` | `number \| string` | `''` | 容器高度（优先级高于 `size`） |
| `mode` | `'aspectFit' \| 'aspectFill' \| 'scaleToFill'` | `'aspectFit'` | 矢量缩放裁剪模式：`aspectFit` 等比完整显示 / `aspectFill` 等比填满裁剪 / `scaleToFill` 拉伸填满 |
| `strokeWidth` | `number \| string` | `''` | 统一覆盖 SVG 内的 `stroke-width` 线条粗细（为空则保持原样） |
| `rotate` | `number` | `0` | 旋转角度（单位：`deg`，如 `90`、`-45`、`180`） |
| `flip` | `'none' \| 'horizontal' \| 'vertical' \| 'both'` | `'none'` | 镜像翻转方向 |
| `spin` | `boolean` | `false` | 是否开启 360° 持续旋转动画 |
| `spinDuration` | `number` | `1000` | 持续旋转单圈时长（单位：`ms`） |
| `opacity` | `number` | `1` | 整体不透明度（`0` ~ `1`） |
| `bgColor` | `string` | `''` | 容器背景颜色 |
| `radius` | `number \| string` | `''` | 容器圆角（纯数字自动补 `px`，支持 `'50%'`、`'12rpx'` 等） |
| `padding` | `number \| string` | `''` | 容器内边距（纯数字自动补 `px`） |
| `disabled` | `boolean` | `false` | 是否禁用（禁用时不触发 `click`，且未显式指定 `opacity` 时默认半透明 `0.4`） |
| `stopPropagation` | `boolean` | `false` | 点击时是否阻止事件冒泡 |
| `cache` | `boolean` | `true` | 是否开启内存缓存与同路径并发请求合并 |
| `placeholderColor` | `string` | `''` | 异步加载完成前的占位背景色 |
| `debug` | `boolean` | `false` | 是否在控制台打印提取到的颜色列表与去重调色板 |
| `customClass` | `string` | `''` | 自定义根节点附加类名 |
| `customStyle` | `string \| object` | `''` | 自定义根节点附加内联样式 |

### Events

| 事件名 | 回调参数 | 说明 |
| :--- | :--- | :--- |
| `@click` | `event`（`uni-app x` 为 `UniPointerEvent`） | 点击组件时触发（`disabled` 为 `true` 时不触发） |
| `@load` | `{ colors: string[], uniqueColors: string[], svg: string }` | SVG 加载、解析与着色完成后触发 |
| `@error` | `{ message: string, src: string }` | SVG 读取或解析失败时触发 |

### Slots

| 插槽名 | 说明 |
| :--- | :--- |
| `loading` | 远程或本地文件异步读取期间显示的自定义占位插槽 |
| `error` | 资源加载或解析失败时显示的自定义兜底插槽 |

### 组件实例方法（通过 `ref` 调用）

| 方法名 | 返回值 | 说明 |
| :--- | :--- | :--- |
| `reload()` | `void` | 忽略缓存，强制重新加载并渲染当前 `src` |
| `getColors()` | `string[]` | 获取当前 SVG 按出现顺序提取的所有可替换颜色 |
| `getUniqueColors()` | `string[]` | 获取当前 SVG 去重后的可替换颜色调色板 |
| `getSvgHtml()` | `string` | 获取当前已完成规范化与着色的 SVG XML 字符串 |

### 工具函数按需调用（进阶）

插件同时对外暴露了底层 SVG 处理工具函数：

- 在 `uni-app x` 中：`import { extractSvgColors, extractUniqueSvgColors, processSvg, colorizeSvg, normalizeSvg, svgToDataUri, loadSvgSource, clearSvgCache } from '@/uni_modules/kaka-svg'`
- 在传统 `uni-app`（Vue 2 / Vue 3）中：`import { extractSvgColors, extractUniqueSvgColors, processSvg, colorizeSvg, normalizeSvg, svgToDataUri, loadSvgSource, clearSvgCache } from '@/uni_modules/kaka-svg/common/svg-core.js'`
