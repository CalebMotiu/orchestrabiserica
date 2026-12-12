import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Run `npm run icons` after changing public/icon.svg.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#ffc233' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#ffc233' } },
  },
  images: ['public/icon.svg'],
})
