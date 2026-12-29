import { stripPrefix, toFontSizes, tokens, tokensToTailwindTheme } from './tokens'

describe('design tokens → Tailwind theme', () => {
  const theme = tokensToTailwindTheme(tokens)

  it('keeps every colour from tokens.json, including instrument accents', () => {
    for (const [name, hex] of Object.entries(tokens.color)) {
      expect(theme.colors).toHaveProperty(name, hex)
    }
    for (const accent of ['mandolin', 'guitar', 'piano', 'mandola', 'bass']) {
      expect(theme.colors).toHaveProperty(accent)
      expect(theme.colors).toHaveProperty(`${accent}-soft`)
    }
  })

  it('strips group prefixes from spacing, radius and shadow keys', () => {
    expect(theme.spacing['4']).toBe('16px')
    expect(theme.spacing['tap']).toBe('48px')
    expect(theme.borderRadius['pill']).toBe('999px')
    expect(theme.boxShadow['card']).toBe('0 4px 0 #dde1ec')
  })

  it('stripPrefix leaves keys without the prefix untouched', () => {
    expect(stripPrefix({ 'space-1': 'a', other: 'b' }, 'space-')).toEqual({ 1: 'a', other: 'b' })
  })

  it('turns text styles into font sizes with line height and weight', () => {
    const sizes = toFontSizes(tokens.font.styles)
    expect(sizes['title']).toEqual(['30px', { lineHeight: '36px', fontWeight: '900' }])
    expect(sizes['caption']?.[1].letterSpacing).toBe('0.04em')
  })

  it('uses Nunito first in the font stack', () => {
    expect(theme.fontFamily.sans[0]).toBe('"Nunito"')
  })

  it('keeps every text style at 16 px or more (E11-04)', () => {
    for (const [name, style] of Object.entries(tokens.font.styles)) {
      expect(parseFloat(style.fontSize), name).toBeGreaterThanOrEqual(16)
    }
  })
})
