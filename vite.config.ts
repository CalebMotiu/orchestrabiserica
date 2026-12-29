/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'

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
    // `npm run analyze` writes dist/stats.html: a map of what is in every chunk (E11-03).
    !!process.env.ANALYZE && visualizer({ filename: 'dist/stats.html', gzipSize: true }),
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
          // Scores (public/scores: manifest.json and every .musicxml / .mxl) are
          // precached too, so a new score arrives with the next app update and works offline (E10-01).
          globPatterns: ['**/*.{js,css,html,woff2,svg,png,ico,json,webmanifest,mp3,musicxml,mxl}'],
          navigateFallback: '/index.html',
          // A missing score must be a 404, not the app shell.
          navigateFallbackDenylist: [/^\/scores\/.+\.(musicxml|mxl|json)$/],
          cleanupOutdatedCaches: true,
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
