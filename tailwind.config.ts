import type { Config } from 'tailwindcss'
import { tokens, tokensToTailwindTheme } from './src/design/tokens.ts'

const theme = tokensToTailwindTheme(tokens)

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Design tokens replace Tailwind's palette/scale so only on-brand values exist.
    colors: theme.colors,
    fontFamily: theme.fontFamily,
    fontSize: theme.fontSize,
    borderRadius: theme.borderRadius,
    boxShadow: theme.boxShadow,
    extend: { spacing: theme.spacing },
  },
} satisfies Config
