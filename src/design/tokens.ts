/**
 * Maps the Claude Design export (docs/design/tokens.json) into a Tailwind theme.
 * tokens.json stays the single source of truth; this file only renames keys.
 */
import rawTokens from '../../docs/design/tokens.json'

export interface TextStyle {
  fontSize: string
  lineHeight: string
  fontWeight: number
  letterSpacing?: string
  textTransform?: string
}

export interface DesignTokens {
  name: string
  color: Record<string, string>
  font: { family: { sans: string }; styles: Record<string, TextStyle> }
  spacing: Record<string, string>
  radius: Record<string, string>
  shadow: Record<string, string>
  size: Record<string, string>
}

export const tokens = rawTokens as DesignTokens

/** Removes a token-group prefix: ("space-4", "space-") -> "4". */
export function stripPrefix(
  record: Record<string, string>,
  prefix: string,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key.startsWith(prefix) ? key.slice(prefix.length) : key,
      value,
    ]),
  )
}

type FontSizeEntry = [string, { lineHeight: string; fontWeight: string; letterSpacing?: string }]

/** Text styles become `text-<name>` utilities carrying size, line height and weight. */
export function toFontSizes(styles: Record<string, TextStyle>): Record<string, FontSizeEntry> {
  return Object.fromEntries(
    Object.entries(styles).map(([name, s]) => {
      const extra: FontSizeEntry[1] = { lineHeight: s.lineHeight, fontWeight: String(s.fontWeight) }
      if (s.letterSpacing) extra.letterSpacing = s.letterSpacing
      return [name, [s.fontSize, extra]]
    }),
  )
}

export interface TailwindTheme {
  colors: Record<string, string>
  fontFamily: { sans: string[] }
  fontSize: Record<string, FontSizeEntry>
  spacing: Record<string, string>
  borderRadius: Record<string, string>
  boxShadow: Record<string, string>
}

export function tokensToTailwindTheme(t: DesignTokens): TailwindTheme {
  return {
    colors: { ...t.color, transparent: 'transparent', current: 'currentColor' },
    fontFamily: { sans: t.font.family.sans.split(',').map((f) => f.trim()) },
    fontSize: toFontSizes(t.font.styles),
    spacing: {
      0: '0px',
      px: '1px',
      ...stripPrefix(t.spacing, 'space-'),
      ...stripPrefix(t.size, 'size-'),
    },
    borderRadius: { none: '0px', ...stripPrefix(t.radius, 'radius-') },
    boxShadow: { none: 'none', ...stripPrefix(t.shadow, 'shadow-') },
  }
}

/** Instruments with a colour accent in the design system. */
export const INSTRUMENT_ACCENTS = ['mandolin', 'guitar', 'piano', 'mandola', 'bass'] as const
