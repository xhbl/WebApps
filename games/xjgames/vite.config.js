import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'node:fs'
import path from 'node:path'
import pkg from './package.json' with { type: 'json' }

const isPwaBuild = process.env.VITE_BUILD_PWA === 'true'
// Capacitor Android 壳使用独立输出目录，并禁用 PWA/Service Worker：
// APK 内的资源本身就离线，SW 缓存旧 index.html 会导致升级后白屏。
const isNativeBuild = process.env.VITE_BUILD_NATIVE === 'true'
const GAMES = ['xjswpr', 'xjfcel', 'xjsoli', 'xjspid']

// 把四款游戏已构建好的 dist 聚合进本入口的 dist/games/ 下。
// 源码不复制：只读取各游戏自己的构建产物。
// 必须保留各游戏自己的构建流程（尤其 xjspid 的牌面 SVG 替换）。
// 原生壳的安全区由 Capacitor SystemBars 的 insetsHandling: "native" 在原生层处理，
// WebView 视口不覆盖系统栏，因此这里无需向页面注入 safe-area CSS 或 viewport-fit。
function aggregateGamesPlugin() {
  return {
    name: 'xjgames-aggregate-games',
    apply: 'build',
    writeBundle(options) {
      const root = process.cwd()
      const outDir = path.resolve(root, options.dir || 'dist')
      const targetRoot = path.join(outDir, 'games')

      fs.mkdirSync(targetRoot, { recursive: true })

      for (const game of GAMES) {
        const src = path.resolve(root, '..', game, 'dist')
        if (!fs.existsSync(path.join(src, 'index.html'))) {
          throw new Error(
            `[xjgames] Missing build output: ${src}/index.html\n` +
            `Please build the game first (npm run build:pwa in ${game}, or use xjgames_build.ps1 -BuildGames).`
          )
        }

        const dest = path.join(targetRoot, game)
        fs.rmSync(dest, { recursive: true, force: true })
        fs.cpSync(src, dest, { recursive: true })

        // 避免嵌套 PWA：移除游戏页自身的 SW 注册脚本和 manifest 注入脚本
        const htmlPath = path.join(dest, 'index.html')
        let html = fs.readFileSync(htmlPath, 'utf8')
        html = html.replace(
          /<script\s+id="vite-plugin-pwa:register-sw"[^>]*>\s*<\/script>/g,
          ''
        )
        html = html.replace(
          /<script>(?:(?!<\/script>)[\s\S])*manifestLink(?:(?!<\/script>)[\s\S])*<\/script>/g,
          ''
        )
        html = html.replace(/<link[^>]+rel="manifest"[^>]*>/g, '')

        fs.writeFileSync(htmlPath, html)

        // 删除聚合副本中无用的独立 SW 文件
        for (const file of ['sw.js', 'registerSW.js']) {
          const f = path.join(dest, file)
          if (fs.existsSync(f)) fs.rmSync(f, { force: true })
        }
        for (const file of fs.readdirSync(dest)) {
          if (/^workbox-.*\.js$/.test(file)) {
            fs.rmSync(path.join(dest, file), { force: true })
          }
        }
      }
    }
  }
}

export default defineConfig({
  base: './',
  build: isNativeBuild ? { outDir: 'dist-app' } : undefined,
  plugins: [
    aggregateGamesPlugin(),
    isPwaBuild && !isNativeBuild && VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      strategies: 'generateSW',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,mp3,webmanifest}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // 不要对所有导航回退到入口 index.html，否则进入游戏页会被 SW 拦截
        navigateFallback: null
      }
    })
  ].filter(Boolean)
})
