# 全端条件编译、静态资源与跨端 API 规范

参考来源：`https://uniapp.dcloud.net.cn/tutorial/platform.html`、`https://uniapp.dcloud.net.cn/api/file/file.html`、`https://doc.dcloud.net.cn/uni-app-x/collocation/conditional-compilation.html`

---

## 1. 条件编译语法与平台标识总表

条件编译在编译阶段静态裁剪代码，不引入运行时判断开销。

### 1.1 各语言区域注释格式

| 文件 / 区块 | 写法 |
| :--- | :--- |
| `.js` / `.ts` / `.uts` / `<script>` | `// #ifdef PLATFORM` ... `// #endif` |
| `<template>`（`.vue` / `.uvue`） | `<!-- #ifdef PLATFORM -->` ... `<!-- #endif -->` |
| `<style>`（CSS / SCSS / ucss） | `/* #ifdef PLATFORM */` ... `/* #endif */` |
| `pages.json` / `manifest.json` | `// #ifdef PLATFORM` ... `// #endif` |

### 1.2 核心规则

- 支持 `#ifdef`（仅存在）、`#ifndef`（排除）、`#endif`（结束）。
- 多平台组合使用 `||`（或），如 `// #ifdef MP-WEIXIN || MP-ALIPAY`。
- **禁止跨互斥平台使用 `&&`**（同一编译目标不会同时属于两个平台）。
- 框架标识（`VUE2` / `VUE3` / `UNI-APP-X`）与平台标识组合时，**优先使用嵌套 `#ifdef`**（比 `&&` 在 Vue 2 旧版编译器中兼容性更稳）。

### 1.3 常用平台与框架标识

| 类别 | 标识符 | 说明 |
| :--- | :--- | :--- |
| **框架 / 编译器** | `VUE2` | `uni-app` Vue 2 版本 |
| | `VUE3` | `uni-app` Vue 3 版本 |
| | `UNI-APP-X` | `uni-app x` 项目（HBuilderX 3.9.0+） |
| | `VUE3-VAPOR` | `uni-app x` 蒸汽模式（Vapor Mode，HBuilderX 5.0+ 起分端支持）；非蒸汽模式（VDOM / 小程序）可用 `#ifndef VUE3-VAPOR` 或 `#ifdef !VUE3-VAPOR` |
| **Web 端** | `WEB` | Web 平台（HBuilderX 3.6.3+ 推荐，与 `H5` 等效） |
| | `H5` | Web/H5 平台（兼容旧版 Vue 2 工程时可与 `WEB` 配合或用 `H5`） |
| **App 端** | `APP` | 所有 App 平台（含 Android、iOS、App-Harmony） |
| | `APP-PLUS` | 传统 `uni-app` App 端（注意：`APP-HARMONY` 下无 `plus` 对象） |
| | `APP-VUE` | 传统 `uni-app` App-Vue 页面（不含 nvue） |
| | `APP-ANDROID` | App Android 平台 |
| | `APP-IOS` | App iOS 平台 |
| | `APP-HARMONY` | App HarmonyOS NEXT 平台（鸿蒙原生应用） |
| **小程序端** | `MP` | 所有小程序平台总称 |
| | `MP-WEIXIN` | 微信小程序 |
| | `MP-ALIPAY` | 支付宝小程序 |
| | `MP-TOUTIAO` | 抖音 / 字节跳动小程序 |
| | `MP-BAIDU` | 百度小程序 |
| | `MP-QQ` | QQ 小程序 |
| | `MP-KUAISHOU` | 快手小程序 |
| | `MP-JD` / `MP-XHS` | 京东 / 小红书小程序 |
| | `MP-HARMONY` | 鸿蒙元服务（HarmonyOS 原子化服务） |

---

## 2. 静态资源 `static/` 跨端路径规范

项目根目录的 `static/` 目录专门存放**不经打包编译转换**的静态文件，打包后会按原目录结构打入各端产物包中（属于**只读**代码包资源，严禁写入修改）：

1. **模板与 JS 引用**：推荐使用根绝对路径（`/static/...`）或别名（`@/static/...`）。
2. **Web / H5 端**：
   - 部署在二级目录时受 `manifest.json` 中 `h5.publicPath` / `h5.router.base` 影响，相对路径或硬编码根路径可能 404。
   - 小于 4KB 的图片资源在 H5 构建时可能被自动内联为 Base64，其他端不会。
3. **小程序端**：
   - 主包/分包体积受限（通常 2MB~20MB），大文件不应放入 `static/`。
   - 部分小程序的 CSS/WXSS 不允许直接引用本地路径作为 `background-image`，需改用网络地址、Base64 或 `<image>` 组件。
4. **App 端**：
   - `static/` 打包进安装包内部，属于只读资源；动态生成或需修改的文件必须写入应用沙盒目录。

---

## 3. 跨端网络请求与文件系统读取规范

### 3.1 网络资源（`http://` / `https://`）

- 全端统一通过 `uni.request` 获取文本或二进制内容：
  - 读取纯文本响应时显式设置 `dataType: 'text'`（避免框架默认尝试 `JSON.parse` 导致解析异常或破坏字符串）。
  - 小程序端要求请求的域名必须在各小程序后台配置合法 `request` 域名白名单。

### 3.2 本地只读文件与沙盒文件系统

| 平台环境 | 读取包内 `static/` | 读写应用沙盒文件 | 关键避坑 |
| :--- | :--- | :--- | :--- |
| **Web / H5** | `uni.request({ url, dataType: 'text' })` | 浏览器存储/内存 | 无本地文件系统管理器 |
| **`uni-app x` App**（Android / iOS / Harmony） | `uni.getFileSystemManager().readFile` | `uni.getFileSystemManager()` + `uni.env.USER_DATA_PATH` / `CACHE_PATH` | 单次读取建议 ≤ 16MB；`res.data` 为 `string \| ArrayBuffer`，UTS 中需按 `encoding` 显式 `as string` |
| **`uni-app` App-Harmony**（Vue 3 鸿蒙） | `uni.getFileSystemManager().readFile` | `uni.getFileSystemManager()` + `uni.env.USER_DATA_PATH` | **鸿蒙无 `plus` 对象**，严禁调用 `plus.io`！ |
| **`uni-app` App-Plus**（Android / iOS） | `plus.io.resolveLocalFileSystemURL('_www' + path, ...)` | `plus.io`（`PRIVATE_DOC` 可读写、`PRIVATE_WWW` 只读） | 传统 App-Plus 下 `uni.getFileSystemManager()` 读包内 `_www/static` 兼容性不完整，用 `plus.io` + `plus.io.FileReader` 最稳妥；必须用 `#ifdef APP-PLUS` 且排除 `#ifdef APP-HARMONY` |
| **主流小程序**（微信/支付宝/抖音/百度/QQ/快手/元服务） | `uni.getFileSystemManager().readFile` | `uni.getFileSystemManager()` + `uni.env.USER_DATA_PATH` | 包内文件只读；不同小程序路径协议各异（微信 `wxfile://`、支付宝 `apfile://`、抖音 `ttfile://`），**严禁硬编码协议头** |

### 3.3 沙盒目录命名保留规则（官方文档硬约束）

- 自定义沙盒目录/文件名严禁使用系统保留前缀：`DCloud-`、`DCloud_`、`uni-`、`uni_`。

### 3.4 App-Plus（非鸿蒙）使用 `plus.io` 读取只读资源示例

```js
// #ifdef APP-PLUS
// #ifndef APP-HARMONY
const normalizedPath = filePath.startsWith('/') ? filePath : '/' + filePath
plus.io.resolveLocalFileSystemURL(
  '_www' + normalizedPath,
  (entry) => {
    entry.file(
      (file) => {
        const reader = new plus.io.FileReader()
        reader.onloadend = (e) => {
          const text = e.target && e.target.result ? String(e.target.result) : ''
          resolve(text)
        }
        reader.onerror = (err) => reject(err)
        reader.readAsText(file, 'utf-8')
      },
      (err) => reject(err)
    )
  },
  (err) => reject(err)
)
// #endif
// #endif
```

---

## 4. 二进制与 Base64 跨端 API 规范

uni-app 官方提供跨端统一转换 API：
- `uni.arrayBufferToBase64(arrayBuffer)`：将 `ArrayBuffer` 转为 Base64 字符串（App、H5、微信/支付宝/抖音/快手小程序、鸿蒙元服务支持）。
- `uni.base64ToArrayBuffer(base64)`：将 Base64 字符串转为 `ArrayBuffer`。

### 跨端编码避坑

1. **`TextEncoder` / `TextDecoder` 不可假设全局存在**：
   - 浏览器（H5）和较新微信小程序基础库通常提供全局 `TextEncoder` / `TextDecoder`，但**支付宝小程序、抖音小程序、部分低版本基础库及旧版 JS 引擎中可能不存在**，直接调用会报 `TextEncoder is not defined`。
   - 跨端将 UTF-8 字符串与字节数组 / Base64 互转时，应使用纯算法 UTF-8 编解码实现或经过全端验证的轻量兼容方案，避免直接依赖全局 `TextEncoder` / `TextDecoder` 或仅支持 Latin1 的 `btoa` / `atob`。
2. **Data URI 格式规范**：
   - 用于 `<image>` 或背景图展示 Base64 数据时，必须包含完整 MIME 前缀（如 `data:image/png;base64,...`、`data:image/svg+xml;base64,...`）。
