const { setupSync } = require('../scripts/sync-uniapp-playground.cjs')

// Vue 2 模式下在 Webpack 解析 easycom 与 uni_modules 前同步完成并挂载热监听
setupSync()

module.exports = {}
