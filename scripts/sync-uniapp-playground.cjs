/**
 * 通用零依赖同步器：将仓库根目录的 uni_modules/* 与 static/* 增量同步至 playground-uniapp/
 * - 在 HBuilderX 运行 playground-uniapp 时由 vite.config.js（Vue 3）或 vue.config.js（Vue 2）自动触发
 * - 支持全插件自动遍历，后续新增任意 uni_modules/<plugin-id> 无需修改此脚本
 * - 采用增量比对（大小 + 修改时间）避免无关写入导致无限热重载，watcher.unref() 确保单次发行打包正常退出
 */
const fs = require('fs')
const path = require('path')

const REPO_ROOT = path.resolve(__dirname, '..')
const PLAYGROUND_ROOT = path.join(REPO_ROOT, 'playground-uniapp')

const IGNORE_NAMES = new Set([
  '.git',
  '.svn',
  '.agents',
  '.agent',
  '.hbuilderx',
  '.DS_Store',
  'Thumbs.db',
  'node_modules',
  'unpackage'
])

const SYNC_PAIRS = [
  {
    label: 'uni_modules',
    src: path.join(REPO_ROOT, 'uni_modules'),
    dest: path.join(PLAYGROUND_ROOT, 'uni_modules')
  },
  {
    label: 'static',
    src: path.join(REPO_ROOT, 'static'),
    dest: path.join(PLAYGROUND_ROOT, 'static')
  }
]

function shouldIgnore(name) {
  return IGNORE_NAMES.has(name)
}

function filesNeedSync(srcFile, destFile) {
  if (!fs.existsSync(destFile)) {
    return true
  }
  try {
    const srcStat = fs.statSync(srcFile)
    const destStat = fs.statSync(destFile)
    if (srcStat.size !== destStat.size) {
      return true
    }
    return Math.abs(srcStat.mtimeMs - destStat.mtimeMs) > 1
  } catch (_e) {
    return true
  }
}

function syncDirIncremental(srcDir, destDir) {
  let changedCount = 0
  if (!fs.existsSync(srcDir)) {
    return changedCount
  }
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true })
  }

  const srcEntries = fs.readdirSync(srcDir, { withFileTypes: true })
  const validNames = new Set()

  for (const entry of srcEntries) {
    if (shouldIgnore(entry.name)) {
      continue
    }
    validNames.add(entry.name)
    const srcPath = path.join(srcDir, entry.name)
    const destPath = path.join(destDir, entry.name)

    if (entry.isDirectory()) {
      changedCount += syncDirIncremental(srcPath, destPath)
    } else if (entry.isFile()) {
      if (filesNeedSync(srcPath, destPath)) {
        fs.copyFileSync(srcPath, destPath)
        const stat = fs.statSync(srcPath)
        try {
          fs.utimesSync(destPath, stat.atime, stat.mtime)
        } catch (_e) {}
        changedCount += 1
      }
    }
  }

  if (fs.existsSync(destDir)) {
    const destEntries = fs.readdirSync(destDir, { withFileTypes: true })
    for (const dEntry of destEntries) {
      if (!validNames.has(dEntry.name)) {
        const obsoletePath = path.join(destDir, dEntry.name)
        fs.rmSync(obsoletePath, { recursive: true, force: true })
        changedCount += 1
      }
    }
  }

  return changedCount
}

function syncAllOnce(silent) {
  let totalChanged = 0
  for (const pair of SYNC_PAIRS) {
    totalChanged += syncDirIncremental(pair.src, pair.dest)
  }
  if (!silent && totalChanged > 0) {
    console.log(`[kaka-playground-sync] 已增量同步 ${totalChanged} 个变更项 -> playground-uniapp`)
  }
  return totalChanged
}

function attachWatcher(targetDir, onChange) {
  if (!fs.existsSync(targetDir)) {
    return []
  }
  const watchers = []
  try {
    const w = fs.watch(targetDir, { recursive: true }, onChange)
    if (typeof w.unref === 'function') {
      w.unref()
    }
    watchers.push(w)
  } catch (_err) {
    // 兼容不支持 recursive fs.watch 的旧版 Linux Node 环境
    const stack = [targetDir]
    while (stack.length > 0) {
      const current = stack.pop()
      try {
        const w = fs.watch(current, onChange)
        if (typeof w.unref === 'function') {
          w.unref()
        }
        watchers.push(w)
        const entries = fs.readdirSync(current, { withFileTypes: true })
        for (const e of entries) {
          if (e.isDirectory() && !shouldIgnore(e.name)) {
            stack.push(path.join(current, e.name))
          }
        }
      } catch (_e2) {}
    }
  }
  return watchers
}

function setupSync(options) {
  const opts = options || {}
  syncAllOnce(Boolean(opts.silent))

  const isProdBuild = process.env.NODE_ENV === 'production' && opts.watch !== true
  if (isProdBuild || opts.watch === false) {
    return
  }

  if (global.__KAKA_PLAYGROUND_SYNC_WATCHING__) {
    return
  }
  global.__KAKA_PLAYGROUND_SYNC_WATCHING__ = true

  let timer = null
  const triggerDebouncedSync = () => {
    if (timer) {
      clearTimeout(timer)
    }
    timer = setTimeout(() => {
      timer = null
      try {
        syncAllOnce(false)
      } catch (err) {
        console.error('[kaka-playground-sync] 增量同步异常:', err)
      }
    }, 60)
    if (timer && typeof timer.unref === 'function') {
      timer.unref()
    }
  }

  for (const pair of SYNC_PAIRS) {
    attachWatcher(pair.src, triggerDebouncedSync)
  }
}

if (require.main === module) {
  const watchMode = process.argv.includes('--watch')
  setupSync({ watch: watchMode, silent: false })
  if (!watchMode) {
    console.log('[kaka-playground-sync] 全量校验同步完成')
  }
}

module.exports = {
  syncAllOnce,
  setupSync
}
