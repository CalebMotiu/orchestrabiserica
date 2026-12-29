// E11-03 — how much JavaScript the first screen downloads, gzipped.
// Reads dist/index.html: the entry script plus every <link rel="modulepreload">.
// Lazy chunks (Tone.js, VexFlow, OpenSheetMusicDisplay, pitchy, lessons) are not counted:
// they load only where used. Fails above the budget (250 KB gzip, E11-03).
import { readFileSync, existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

export const BUDGET_KB = 250
const dist = process.argv[2] ?? 'dist'
const htmlPath = join(dist, 'index.html')
if (!existsSync(htmlPath)) {
  console.error(`No ${htmlPath}: run "npm run build" first.`)
  process.exit(2)
}

const html = readFileSync(htmlPath, 'utf8')
const urls = new Set()
for (const m of html.matchAll(/<script[^>]+src="([^"]+\.js)"/g)) urls.add(m[1])
for (const m of html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/g))
  urls.add(m[1])

let total = 0
for (const url of urls) {
  const size = gzipSync(readFileSync(join(dist, url))).length
  total += size
  console.log(`${(size / 1024).toFixed(1).padStart(7)} KB  ${url}`)
}
const kb = total / 1024
console.log(`${kb.toFixed(1).padStart(7)} KB  initial JS, gzip (budget ${BUDGET_KB} KB)`)
if (kb > BUDGET_KB) {
  console.error('Over budget. Run "npm run analyze" to see what is in the entry chunk.')
  process.exit(1)
}
