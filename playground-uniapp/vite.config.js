import syncHelper from '../scripts/sync-uniapp-playground.cjs'
import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'

// 在 uni() 扫描 easycom 与 uni_modules 前同步完成并挂载热监听
syncHelper.setupSync()

export default defineConfig({
  plugins: [uni()]
})
