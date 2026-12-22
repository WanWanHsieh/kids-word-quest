import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // 相對路徑：打包後放在任何子目錄（例如 GitHub Pages）都能開
  base: './',
  plugins: [
    vue(),
    // 離線版：可加到主畫面、斷網也能玩（只在 HTTPS 或 localhost 生效）
    VitePWA({
      registerType: 'autoUpdate',
      // 由 src/pwa.ts 自己註冊，才能在有新版時自動重新整理
      injectRegister: false,
      includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        name: '單字冒險島',
        short_name: '單字冒險島',
        description: '跟啵啵一起背英文單字',
        lang: 'zh-Hant',
        start_url: './',
        scope: './',
        display: 'fullscreen',
        orientation: 'any',
        background_color: '#C8A8F8',
        theme_color: '#C8A8F8',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 每一關的遊戲都是分開載入的，全部先存起來，斷網才進得去；字型也要存，離線中文才不會變成系統字
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest,woff2}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
