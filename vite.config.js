import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'
import { copyFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * GitHub Pages 没有 SPA 重写规则：直接打开或刷新二级路由会拿到平台 404 页。
 * 构建后把入口复制成 404.html，让这类访问仍能启动应用。
 * （装上 Service Worker 之后，同样场景由 workbox 的 navigateFallback 接管）
 */
function spa404Fallback() {
  let outDir = 'dist'
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const index = resolve(outDir, 'index.html')
      if (existsSync(index)) copyFileSync(index, resolve(outDir, '404.html'))
    },
  }
}

/**
 * 部署子路径。
 * 本地开发/自定义域名走根路径 '/'；
 * GitHub Pages 项目站点跑在 /<repo>/ 下，构建时由 DEPLOY_BASE 传入。
 */
const base = process.env.DEPLOY_BASE || '/'

export default defineConfig({
  base,
  plugins: [
    vue(),
    spa404Fallback(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: '热力生活 · Life Dashboard',
        short_name: '热力生活',
        description: '像 GitHub 贡献图一样记录兴趣爱好的离线热力表',
        // 必须跟随 base，否则项目站点下从桌面图标启动会跳出到域名根
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b0e14',
        theme_color: '#0b0e14',
        lang: 'zh-CN',
        icons: [
          {
            src: base + 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // 预缓存全部构建产物；应用不请求网络，无运行时缓存
        globPatterns: ['**/*.{js,css,html,svg,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true, // 允许手机通过局域网访问调试
  },
  build: {
    rollupOptions: {
      output: {
        // 不强制把 motion-v 打成单 chunk：让 Reorder / 拖拽等非首屏能力
        // 随路由懒加载分出去，首屏只带实际用到的部分
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) {
            return 'motion-core'
          }
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.js', 'src/**/*.test.js'],
  },
})
