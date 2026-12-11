# `uni_modules` 目录规范、`package.json` 与发布过滤

参考来源：`https://uniapp.dcloud.net.cn/plugin/uni_modules.html`、`https://doc.dcloud.net.cn/uni-app-x/plugin/`

---

## 1. 标准 `uni_modules` 插件目录结构

`uni_modules` 是 `uni-app` 与 `uni-app x` 统一的模块化插件规范。同一个插件可通过目录约定同时适配 `uni-app`（Vue 2 / Vue 3，不含 nvue）与 `uni-app x`：

```text
uni_modules/<plugin-id>/
├── components/                     # 符合 easycom 规范的组件目录（自动按需引入，无需手动 import）
│   └── <comp-name>/                # 目录名与主组件文件名保持一致
│       ├── <comp-name>.vue         # 传统 uni-app（Vue 2 / Vue 3）编译时优先加载
│       └── <comp-name>.uvue        # uni-app x 编译时优先加载
├── utssdk/                         # UTS 原生插件目录（API 插件或 <native-view> 原生实现）
│   ├── interface.uts               # 对外契约：声明导出的 API、类型与数据结构
│   ├── unierror.uts                # 可选：自定义 UniError 错误码实现
│   ├── index.uts                   # 可选：跨平台默认实现
│   ├── app-android/                # Android 平台实现与配置
│   ├── app-ios/                    # iOS 平台实现与配置
│   ├── app-harmony/                # HarmonyOS NEXT 平台实现与配置
│   ├── web/                        # 可选：Web 平台实现
│   └── mp-weixin/                  # 可选：微信小程序平台实现（按需扩展其他 mp-*）
├── common/                         # 可选：纯 JS 工具模块（供 Vue 2 / Vue 3 的 .vue 无痛引用）
├── static/                         # 可选：插件自带的静态资源
├── pages/                          # 可选：插件自带页面
├── package.json                    # 必需：插件元数据、依赖与平台兼容性声明
├── readme.md                       # 必需：插件说明文档
├── changelog.md                    # 可选：版本更新日志
└── .npmignore                      # 推荐：HBuilderX 上传插件市场时的忽略配置
```

### 关键机制说明

1. **Easycom 自动引入、插件命名与同名双文件重载**：
   - 插件 ID（`uni_modules/<plugin-id>`）必须遵循 `<作者前缀>-<插件名>`（如 `kaka-svg`）；当插件 ID 较长时，内部组件目录与标签名可采用精简前缀（如 `components/ka-svg/ka-svg.(vue|uvue)` -> `<ka-svg />`），只要 `<comp-name>/` 目录名与主组件文件名一致即可自动满足 `easycom` 免引入规范。
   - 同一目录下同时放置 `<comp-name>.vue` 和 `<comp-name>.uvue` 时，`uni-app` 项目自动加载 `.vue`，`uni-app x` 项目自动加载 `.uvue`。
   - 若希望在**同一个开源 Git 仓库中维护多个插件并内置 `uni-app x` + `uni-app` 双演练场工程**，详见 [monorepo-playground-and-testing.md](./monorepo-playground-and-testing.md)。
2. **工具层按编译管线解耦**：
   - 传统 `uni-app` Vue 2 工程默认使用标准 JS 编译管线，无法直接解析带强类型注解的 `.uts` 源码文件（除非通过标准 UTS 插件根入口 `@/uni_modules/<plugin-id>` 按官方桥接方式导入）。
   - 若 `.vue` 与 `.uvue` 需要复用纯算法工具，建议将纯 JS 逻辑放在 `common/` 供 `.vue` 导入，UTS 强类型逻辑放在 `utssdk/` 供 `.uvue` 导入，或通过标准 UTS API 插件接口统一暴露。
3. **跨框架调用 UTS 插件的两种官方导入语法**：
   - 泛型导入：`import * as MyPlugin from '@/uni_modules/<plugin-id>'`
   - 显性导入：`import { myMethod } from '@/uni_modules/<plugin-id>'`

---

## 2. `package.json` 核心字段规范

每个 `uni_modules` 插件根目录必须包含 `package.json`，上传 DCloud 插件市场时会进行本地与云端校验。

### 2.1 `dcloudext.type` 官方分类标识

| 一级分类 | 二级分类 | `dcloudext.type` 取值 | 适用场景 |
| :--- | :--- | :--- | :--- |
| 前端组件 | 通用组件 | `component-vue` | 通用前端 Vue/uvue 组件（可同时声明兼容 `uni-app` 与 `uni-app x`） |
| 前端组件 | 小程序组件 | `component-mp` | 小程序专用组件 |
| JS SDK | 通用 SDK | `sdk-js` | 纯 JS/TS 工具库 |
| uts 插件 | API 插件 | `uts` | 跨平台 UTS 原生 API 插件（同时支持 `uni-app` 与 `uni-app x` 调用） |
| uts 插件 | 标准模式组件 | `uts-vue-component` | `uni-app x` 标准模式 `<native-view>` UTS 组件 |
| uts 插件 | uni-app 兼容模式组件 | `component-uts` | 旧版 `uni-app` nvue 专用（**不支持鸿蒙，不含 nvue 的插件不选用**） |

### 2.2 双端 `engines` 与 `uni_modules.platforms.client` 结构

在 `uni_modules.platforms` 中，状态值约定：`"√"`（或 `"y"`）表示支持，`"x"`（或 `"n"`）表示不支持，`"-"` 表示未涉及。

```json
{
  "id": "your-plugin-id",
  "displayName": "插件显示名称",
  "version": "1.0.0",
  "description": "同时兼容 uni-app（Vue 2/3）与 uni-app x 全端的插件",
  "keywords": ["uni-app", "uni-app-x"],
  "engines": {
    "HBuilderX": "^4.61",
    "uni-app": "^4.0.0",
    "uni-app-x": "^5.07"
  },
  "vapor": "√",
  "dcloudext": {
    "type": "component-vue",
    "sale": {
      "regular": { "price": "0.00" },
      "sourcecode": { "price": "0.00" }
    },
    "contact": { "qq": "" },
    "declaration": {
      "ads": "无",
      "data": "插件不采集任何数据",
      "permissions": "无"
    },
    "npmurl": ""
  },
  "uni_modules": {
    "dependencies": [],
    "encrypt": [],
    "platforms": {
      "cloud": {
        "tcb": "x",
        "aliyun": "x",
        "alipay": "x"
      },
      "client": {
        "uni-app": {
          "vue": {
            "vue2": "√",
            "vue3": "√"
          },
          "web": {
            "safari": "√",
            "chrome": "√"
          },
          "app": {
            "vue": "√",
            "nvue": "x",
            "android": "√",
            "ios": "√",
            "harmony": "√"
          },
          "mp": {
            "weixin": "√",
            "alipay": "√",
            "toutiao": "√",
            "baidu": "√",
            "qq": "√",
            "kuaishou": "√",
            "harmony": "√"
          }
        },
        "uni-app-x": {
          "web": {
            "safari": "√",
            "chrome": "√"
          },
          "app": {
            "android": "√",
            "ios": "√",
            "harmony": "√"
          },
          "mp": {
            "weixin": "√",
            "alipay": "√"
          }
        }
      }
    }
  }
}
```

> **提示**
> - `dcloudext.type` 与 `dcloudext.declaration`（`ads`、`data`、`permissions`）为插件市场上传必填项。
> - 若插件已适配 `uni-app x` 蒸汽模式（Vapor Mode），需声明 `"vapor": "√"` 并在代码中遵守 [vapor-mode.md](./vapor-mode.md) 规范（仅组合式 API、样式隔离 2.0、无 `mixins`）。
> - 若在 HBuilderX 中发布插件，建议用 HBuilderX 可视化编辑器最终核对 `package.json` 的平台与蒸汽模式勾选字段，以确保与当前版本插件市场校验 Schema 完全一致。

---

## 3. Git 版本控制与插件市场发布过滤（`.gitignore` vs `.npmignore`）

- **`.gitignore`**：仅控制 **Git 仓库**不追踪哪些文件（如 `node_modules/`、`unpackage/`、本地编译缓存）。开发规范与 Skill（如 `.agents/`）可保留在 Git 中供协作与复用。
- **`.npmignore`**：放在 `uni_modules/<plugin-id>/.npmignore`，专门控制 **HBuilderX 发布插件到 DCloud 插件市场**时的打包忽略规则。

官方明确要求上传的通用插件包内**不应包含**：
- 版本控制与本地工具目录（`.git`、`.svn`、`.hbuilderx`、`.DS_Store`、`.agents` 等）
- 编译产物与本地依赖（`unpackage/`、`node_modules/`、lockfile）
- 宿主项目级配置文件（`manifest.json`、`pages.json`、`App.vue` 等，仅模板类插件允许包含）
