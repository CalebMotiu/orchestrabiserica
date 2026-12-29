#!/usr/bin/env node
/**
 * E10-01 — Writes public/scores/manifest.json from the .musicxml and .mxl files in
 * public/scores. Runs before `vite build` (prebuild) and before `vite` (predev).
 * A malformed file fails the build and the message names the file.
 *
 * The logic lives in src/features/scores/manifestBuild.ts; it is loaded through Vite
 * like scripts/validate-content.mjs does, so it shares the app's code and aliases.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOMParser } from '@xmldom/xmldom'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const dir = join(root, 'public', 'scores')

const names = readdirSync(dir).filter((n) => /\.(musicxml|mxl)$/i.test(n))
const files = names.map((name) => ({ name, bytes: new Uint8Array(readFileSync(join(dir, name))) }))

const server = await createServer({
  root,
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  resolve: { alias: { '@': join(root, 'src') } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
})

let failed = false
try {
  const { buildManifest } = await server.ssrLoadModule('/src/features/scores/manifestBuild.ts')
  // xmldom reports a broken file by throwing; the message goes through unchanged.
  const parser = new DOMParser({
    onError: (level, message) => {
      if (level !== 'warning')
        throw new Error(
          `XML stricat: ${/caused Error: (.*)/.exec(String(message))?.[1] ?? String(message).split('\n')[0]}`,
        )
    },
  })
  const manifest = buildManifest(files, parser)
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  console.log(`✓ Score manifest: ${manifest.scores.length} scores → public/scores/manifest.json`)
} catch (error) {
  failed = true
  console.error(`✗ Score manifest failed:\n  ${error instanceof Error ? error.message : error}`)
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
