/** E11-04 — WCAG AA (4.5:1) for the text/background pairs the app actually uses. */
import { tokens } from './tokens'

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

const c = tokens.color as Record<string, string>
const PAIRS: [text: string, background: string][] = [
  ['ink', 'surface'],
  ['ink', 'surface-raised'],
  ['ink-muted', 'surface'],
  ['ink-muted', 'surface-raised'],
  ['ink-muted', 'surface-sunken'],
  ['on-color', 'primary'],
  ['on-color', 'primary-strong'],
  ['primary', 'surface'],
  ['primary', 'surface-raised'],
  ['primary', 'primary-soft'],
  ['primary-strong', 'primary-soft'],
  ['on-color', 'success'],
  ['on-color', 'error'],
  ['on-color', 'mandolin'],
  ['on-color', 'guitar'],
  ['ink', 'secondary'],
  ['success-strong', 'success-soft'],
  ['error-strong', 'error-soft'],
  ['warning-ink', 'warning-soft'],
  ['mandolin', 'mandolin-soft'],
  ['guitar', 'guitar-soft'],
  ['piano', 'piano-soft'],
  ['mandola', 'mandola-soft'],
  ['bass', 'bass-soft'],
]

describe('colour contrast', () => {
  it.each(PAIRS)('%s on %s is at least 4.5:1', (text, background) => {
    expect(contrast(c[text]!, c[background]!)).toBeGreaterThanOrEqual(4.5)
  })

  it('the focus ring colour is visible on the page background (3:1)', () => {
    expect(contrast('#2f49b8', c['surface']!)).toBeGreaterThanOrEqual(3)
  })
})
