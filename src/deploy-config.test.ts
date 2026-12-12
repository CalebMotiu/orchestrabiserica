import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const publicDir = join(__dirname, '..', 'public')

/** Parses a Netlify _headers file into { path: [header lines] }. */
function parseHeaders(text: string): Record<string, string[]> {
  const rules: Record<string, string[]> = {}
  let current: string | null = null
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    if (!line.startsWith(' ')) {
      current = line.trim()
      rules[current] = []
    } else if (current) {
      rules[current]!.push(line.trim())
    }
  }
  return rules
}

describe('Netlify deploy config', () => {
  const headers = parseHeaders(readFileSync(join(publicDir, '_headers'), 'utf8'))

  it('has an SPA fallback so deep links work on refresh', () => {
    expect(readFileSync(join(publicDir, '_redirects'), 'utf8').trim()).toBe('/* /index.html 200')
  })

  it('allows the microphone only for this origin', () => {
    expect(headers['/*']).toContainEqual(
      expect.stringMatching(/^Permissions-Policy: microphone=\(self\)/),
    )
  })

  it.each(['/', '/index.html', '/sw.js', '/manifest.webmanifest'])(
    'never long-caches %s',
    (path) => {
      expect(headers[path]).toContain('Cache-Control: no-cache')
    },
  )

  it('does not set Cache-Control on the catch-all rule (headers would merge)', () => {
    expect(headers['/*']!.some((h) => h.startsWith('Cache-Control'))).toBe(false)
  })
})
