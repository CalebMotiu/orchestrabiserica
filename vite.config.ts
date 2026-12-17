/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const isTest = process.env.VITEST === 'true'
const src = fileURLToPath(new URL('./src', import.meta.url))

const { version } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string }

export default defineConfig({
  define: {
    // Shown on the settings screen (E5-06).
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [
    react(),
    tailwindcss(),
    !isTest &&
      VitePWA({
        registerType: 'prompt',
        strategies: 'generateSW',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
        manifest: {
          id: '/',
          name: 'OrchestraBiserica',
          short_name: 'Orchestra',
          description:
            'Învață mandolina și chitara acasă, pas cu pas, cu lecții, exerciții la microfon și partituri pentru orchestră.',
          lang: 'ro',
          dir: 'ltr',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          orientation: 'portrait',
          theme_color: '#3b5bdb',
          background_color: '#f6f7fb',
          categories: ['education', 'music'],
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // App shell, fonts, icons, lesson content (bundled JS/JSON) and the piano
          // samples (public/audio/piano, ~1.4 MB) are precached, so sound works offline.
          globPatterns: ['**/*.{js,css,html,woff2,svg,png,ico,json,webmanifest,mp3}'],
          // Scores can be large; they are cached on first use instead.
          globIgnores: ['scores/**'],
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/scores\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/scores/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'scores',
                expiration: { maxEntries: 300 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: { enabled: false },
      }),
  ],
  resolve: {
    alias: { '@': src },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    alias: {
      'virtual:pwa-register/react': fileURLToPath(
        new URL('./src/test/pwa-register-stub.ts', import.meta.url),
      ),
    },
  },
})
