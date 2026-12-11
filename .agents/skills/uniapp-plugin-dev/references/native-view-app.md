# UTS 插件架构、`<native-view>` 标准模式与三端原生混编

参考来源：`https://doc.dcloud.net.cn/uni-app-x/plugin/uts-plugin.html`、`https://doc.dcloud.net.cn/uni-app-x/plugin/uts-component.html`、`https://doc.dcloud.net.cn/uni-app-x/component/native-view.html`

---

## 1. UTS 插件标准目录结构

UTS 插件以 `uni_modules` 形式组织，支持 API 插件和组件插件两大类；按平台拆分目录后，编译器在构建各端时会自动择优加载对应平台目录：

```text
uni_modules/<plugin-id>/
├── components/
│   └── <comp-name>/
│       └── <comp-name>.uvue        # 标准模式组件入口（内部使用 <native-view>）
├── utssdk/
│   ├── interface.uts               # 必需：声明插件对外暴露的 API、参数与返回类型契约
│   ├── unierror.uts                # 可选：自定义错误码及 UniError 实现
│   ├── index.uts                   # 可选：默认/通用实现入口
│   ├── app-android/                # Android 平台实现（编译为 Kotlin，支持 .kt/.java 混编）
│   │   ├── index.uts
│   │   ├── config.json             # 依赖与构建配置（严禁注释）
│   │   ├── AndroidManifest.xml     # 可选：权限/组件清单（自动合并到主工程）
│   │   ├── libs/                   # 可选：本地 .aar / .jar
│   │   └── res/                    # 可选：原生资源
│   ├── app-ios/                    # iOS 平台实现（编译为 Swift，支持 .swift 混编）
│   │   ├── index.uts
│   │   ├── config.json             # Pod/系统库与最低版本配置（严禁注释）
│   │   ├── Info.plist              # 可选：权限描述/白名单（自动合并）
│   │   ├── PrivacyInfo.xcprivacy   # 可选：iOS 17+ 隐私清单
│   │   ├── UTS.entitlements        # 可选：能力配置
│   │   ├── Frameworks/             # 可选：本地 .framework / .xcframework
│   │   ├── Libs/                   # 可选：本地 .a 静态库与 .h 头文件
│   │   └── Resources/              # 可选：bundle 资源
│   ├── app-harmony/                # HarmonyOS NEXT 平台实现（ArkTS，支持 .ets 混编）
│   │   ├── index.uts
│   │   ├── config.json             # ohpm / .har 依赖配置（严禁注释）
│   │   ├── module.json5            # 可选：鸿蒙权限与 ability 声明
│   │   ├── libs/                   # 可选：本地 .har 依赖包
│   │   └── resources/              # 可选：鸿蒙原生资源
│   ├── web/                        # 可选：Web 端实现
│   └── mp-weixin/                  # 可选：微信小程序端实现
└── package.json
```

---

## 2. `<native-view>` 标准模式组件（HBuilderX 4.31+，鸿蒙 4.61+）

官方推荐在 `uni-app x` 中使用**标准模式**开发原生 UI 组件（替代仅支持旧版 `uni-app` nvue 且不支持鸿蒙的兼容模式）：

### 2.1 工作原理与布局

- `<native-view>` 是内置的原生视图占位容器，自身不渲染内容，完全参与标准 Flexbox 布局；容器尺寸/位置变化会自动同步给绑定的原生 View。
- **平台限制**：`<native-view>` 仅在 `uni-app x` 的 App 端（Android / iOS / HarmonyOS）生效；Web、小程序（如支付宝小程序等）及传统 `uni-app` 均不支持，**必须用 `<!-- #ifdef APP -->` 隔离**。

### 2.2 初始化、原生绑定、事件分发与销毁

```uvue
<template>
  <!-- #ifdef APP -->
  <native-view class="native-box" @init="onNativeViewInit" />
  <!-- #endif -->
</template>

<script setup lang="uts">
// #ifdef APP
import { NativeController } from '@/uni_modules/<plugin-id>'

let controller: NativeController | null = null

function onNativeViewInit(event: UniNativeViewInitEvent) {
  const element: UniNativeViewElement = event.detail.element
  controller = new NativeController(element)
}

onUnmounted(() => {
  controller?.destroy()
  controller = null
})
// #endif
</script>
```

- **原生向前端派发自定义事件**：通过 `UniNativeViewElement.dispatchEvent(new UniNativeViewEvent('customEvent', detail))` 派发，前端组件在 `<native-view @customEvent="handler">` 上监听。
- **资源释放**：页面关闭或组件被 `v-if` 移除时，框架会解除顶层视图挂载，但开发者自行持有的原生对象、监听器、定时器、第三方 SDK 句柄必须在 `onUnmounted` 触发的 `destroy()` 中显式清理，防止内存泄漏或崩溃。

---

## 3. App 三端原生绑定 API 与 `config.json` 规范

### 3.1 Android（`utssdk/app-android/`）

- **视图绑定**：`element.bindAndroidView(androidView)`；通过 `element.getAndroidActivity()` 获取当前 Activity 上下文。
- **原生混编**：同目录可直接放置 `.kt` / `.java` 文件并在 `index.uts` 中导入，HBuilderX 支持真机直接联编。
- **`config.json`**（严禁注释）：
  ```json
  {
    "dependencies": [
      "groupId:artifactId:version"
    ],
    "minSdkVersion": "21"
  }
  ```
  - 优先使用远程 Maven 依赖避免冲突；需要 Gradle 插件（如 `classpath`）时通过 `project` 字段配置。
  - `AndroidManifest.xml` 中需携带 `xmlns:android="http://schemas.android.com/apk/res/android"`，构建时自动合并。

### 3.2 iOS（`utssdk/app-ios/`）

- **视图绑定**：`element.bindIOSView(uiView)`。
- **生命周期与内存管理**：
  - 按 UTS iOS 类规范构造时注意 `super.init()`（继承桥接对象时）。
  - 销毁时务必调用 `UTSiOS.destroyInstance(this)` 释放宿主侧强引用，防止内存泄漏。
  - 调用 Swift 命名参数方法时使用 `=` 语法（如 `method(paramName = value)`）。
- **原生混编**：同目录可放 `.swift` 文件与 `index.uts` 联编。
- **`config.json`**（严禁注释）：
  ```json
  {
    "deploymentTarget": "12.0",
    "frameworks": [
      "UIKit.framework"
    ],
    "dependencies-pods": [
      {
        "name": "PodName",
        "version": "1.0.0"
      }
    ]
  }
  ```
  - `deploymentTarget` 应不低于所有依赖三方库要求的最低 iOS 版本。
  - 涉及 iOS 17+ 隐私敏感 API 时需提供 `PrivacyInfo.xcprivacy`；权限描述与白名单写入 `Info.plist`。

### 3.3 HarmonyOS NEXT（`utssdk/app-harmony/`）

- **视图绑定（二选一）**：
  - `element.bindHarmonyWrappedBuilder(wrapBuilder<[Params]>(builderFn), params)`：绑定 ArkUI `@Builder` 构建函数；可通过 `getHarmonyComponentContent()`（旧版兼容 `getHarmonyBuilderNode()`）获取 `ComponentContent`，配合 `bindHarmonyController(this)`，更新时调用 `componentContent?.update(params)`，销毁时调用 `componentContent?.dispose()`。
  - `element.bindHarmonyFrameNode(frameNode)`：直接绑定底层 `FrameNode`。
- **ETS 原生混编**：
  - 仅在 `utssdk/app-harmony/` 的 `.ets` 文件中可完整调用鸿蒙 `@kit` 底层能力与 ArkUI `@Builder` / `@Component`。
  - ArkTS 对类型要求极严：禁止无类型对象字面量、禁止隐式 `any`。
- **`config.json`**（严禁注释）：
  ```json
  {
    "dependencies": {
      "@scope/ohpm-pkg": "1.0.0",
      "local-har": "./libs/local.har"
    }
  }
  ```
  - 权限与能力声明写在同目录 `module.json5`。

---

## 4. 与传统 `uni-app` 共存时的编译隔离规范

1. **隔离 `uni-app x` 专有类型**：`UniNativeViewElement`、`UniNativeViewInitEvent` 及 `bindAndroidView` / `bindIOSView` / `bindHarmony*` 仅存在于 `uni-app x`。当插件同时支持传统 `uni-app` 与 `uni-app x` 时，涉及这些类型的 UTS 代码块必须用 `// #ifdef UNI-APP-X` 包裹，或在目录层面与传统 `uni-app` 实现（如 `app-plus/`）分离，避免在传统 `uni-app` 项目构建时报错。
2. **UTS API 插件可直接被两端调用**：不依赖 `UniNativeViewElement` 的纯能力 UTS API 插件，在传统 `uni-app`（Vue 2 / Vue 3）与 `uni-app x` 中均可通过 `import { ... } from '@/uni_modules/<plugin-id>'` 正常调用。
3. **原生配置生效条件**：新增或修改任何平台的 `config.json`、`AndroidManifest.xml`、`Info.plist`、`module.json5` 或新增本地原生库后，必须重新制作自定义调试基座或触发原生打包方可生效。
4. **蒸汽模式（Vapor Mode）原生适配要点**（详见 [vapor-mode.md](./vapor-mode.md)）：
   - **主线程 UI 调度**：UTS 原生代码中执行创建/更新/移除原生 View 等 UI 操作时，务必切回主线程（例如 Android 使用 `UTSAndroid.getDispatcher('main').async(...)`）。
   - **Android Gradle 要求**：在蒸汽模式下涉及自定义 Android Gradle 配置时，官方要求引入 `id 'io.dcloud.uts.auto-register'` 并将 Java 编译版本设为 `JavaVersion.VERSION_17`。
   - **避免旧版 DOM 查找**：通过 `UniNativeViewElement` 直接持有并操作原生节点，配合强类型事件接口进行通信。
