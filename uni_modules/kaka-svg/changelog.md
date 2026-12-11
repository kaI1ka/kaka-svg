## 2.0.0（2026-12-11）
- refactor!: 全新架构彻底重构（不向下兼容 1.0.0），同时支持 `uni-app`（Vue 2 / Vue 3，不含 nvue）与 `uni-app x`（VDOM 模式 & 蒸汽模式 Vapor Mode）全端
- feat: 多色数组 `colors` 默认采用 `unique` 去重调色板模式（自动合并 `#rgb` / `#rrggbb` 等价原色），同时支持切换 `colorMode="index"` 按节点出现顺序逐个改色，支持 `colorMap` 精确字典映射及空字符串 `''` 跳过颜色槽位
- feat: 支持四种 SVG 输入源（本地路径 `/static/...` 或沙盒文件、网络地址 `http(s)://...`、原始 `<svg>` 字符串、`data:image/svg+xml` Data URI）
- feat: 支持 XML 属性、行内 `style="..."`、`<style>` 样式块、`currentColor` 及无显式颜色属性的 Iconfont 纯路径 SVG，自动保护 `url(#gradient)` 渐变引用并跳过注释节点
- feat: 新增 `size`、`width`、`height`、`mode`（`aspectFit` / `aspectFill` / `scaleToFill` 三态全端对齐）、`strokeWidth`、`rotate`、`flip`、`spin`、`spinDuration`、`opacity`、`bgColor`、`radius`、`padding`、`disabled`、`cache`、`debug` 等属性
- feat: 新增 `@load`、`@error` 事件、`#loading` / `#error` 插槽与组件实例方法（`reload` / `getColors` / `getUniqueColors` / `getSvgHtml`）
