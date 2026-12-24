/**
 * E6-04 — The small text format of lesson explanations: **bold** and a few
 * inline music symbols written as tokens, so content files stay plain ASCII:
 * {#} ♯ · {b} ♭ · {n} ♮ · {q} ♩ · {8} ♪ · {88} ♫. Only symbols from the
 * Basic Multilingual Plane, which every phone font has. Unknown tokens stay as typed.
 */
export const INLINE_SYMBOLS: Readonly<Record<string, string>> = {
  '#': '♯',
  b: '♭',
  n: '♮',
  q: '♩',
  '8': '♪',
  '88': '♫',
}

export type RichSegment =
  { kind: 'text'; text: string; bold: boolean } | { kind: 'symbol'; symbol: string; bold: boolean }

const TOKEN_RE = /\{([^{}\s]{1,3})\}/g

function inline(text: string, bold: boolean): RichSegment[] {
  const out: RichSegment[] = []
  let last = 0
  for (const match of text.matchAll(TOKEN_RE)) {
    const symbol = INLINE_SYMBOLS[match[1] ?? '']
    if (!symbol) continue
    if (match.index > last) out.push({ kind: 'text', text: text.slice(last, match.index), bold })
    out.push({ kind: 'symbol', symbol, bold })
    last = match.index + match[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last), bold })
  return out
}

/** Splits explanation text into plain, bold and symbol segments. */
export function parseRichText(text: string): RichSegment[] {
  return text.split(/\*\*(.+?)\*\*/g).flatMap((part, i) => inline(part, i % 2 === 1))
}

/** The text as read aloud / in plain contexts: tokens replaced, ** removed. */
export function plainText(text: string): string {
  return parseRichText(text)
    .map((s) => (s.kind === 'text' ? s.text : s.symbol))
    .join('')
}
