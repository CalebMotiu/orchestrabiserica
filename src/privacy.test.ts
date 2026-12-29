/**
 * E11-05 — the privacy page promises "no third-party requests". This guard keeps the
 * promise: no source file may name an external web address that the app could load
 * (scripts, styles, fonts, images, fetch, sockets). Namespaces and licence links are ignored.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(__dirname, '..')
const IGNORED_HOSTS = /^(www\.)?(w3\.org|github\.com|scripts\.sil\.org|schema\.org)$/

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return files(full)
    return /\.(tsx?|css|html|svg)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : []
  })
}

describe('no third-party requests', () => {
  it('names no external web address in the app code, styles or index.html', () => {
    const offenders: string[] = []
    for (const file of [...files(join(ROOT, 'src')), join(ROOT, 'index.html')]) {
      if (file.includes('/routes/dev/')) continue
      const text = readFileSync(file, 'utf8')
      for (const match of text.matchAll(/(?:https?:)?\/\/([a-z0-9.-]+\.[a-z]{2,})[/"'`)\s]/gi)) {
        const host = (match[1] ?? '').toLowerCase()
        if (!IGNORED_HOSTS.test(host)) offenders.push(`${file}: ${host}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('uses no tracking or analytics SDK', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>
    }
    const names = Object.keys(pkg.dependencies).join(' ')
    expect(names).not.toMatch(/analytics|sentry|gtag|segment|mixpanel|posthog|firebase|amplitude/i)
  })
})
