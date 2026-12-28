#!/usr/bin/env node
/**
 * E6-11 — `npm run validate-content [dir]`: loads every lesson content file
 * (<dir>/<instrument>/unit-NN.ts, default src/content), validates it with the
 * Zod schema and the music checks, and prints one line per problem with its
 * file, lesson and step. Exits with 1 when anything is wrong, so CI fails.
 *
 * The TypeScript content is loaded through Vite (same aliases as the app).
 */
import { readdirSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const dir = resolve(root, process.argv[2] ?? 'src/content')

/** <dir>/<instrument>/unit-*.ts, as paths relative to the project. */
function contentFiles() {
  const files = []
  for (const name of readdirSync(dir)) {
    const folder = join(dir, name)
    if (!statSync(folder).isDirectory()) continue
    for (const file of readdirSync(folder)) {
      // Helpers next to the units (the hymns' data, E9) are not unit files.
      const helper = file === 'songs.ts' || file.endsWith('.generated.ts')
      if (file.endsWith('.ts') && !file.endsWith('.test.ts') && !helper) {
        files.push(relative(root, join(folder, file)).split('\\').join('/'))
      }
    }
  }
  return files.sort()
}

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
  const { validateContentFiles, formatProblem } = await server.ssrLoadModule(
    '/src/features/lessons/validateContent.ts',
  )
  const files = contentFiles().map((path) => ({
    path,
    load: () => server.ssrLoadModule(`/${path}`),
  }))
  const report = await validateContentFiles(files)
  const where = relative(root, dir) || '.'
  if (report.problems.length === 0) {
    console.log(
      `✓ Lesson content OK (${where}): ${report.units} units, ${report.lessons} lessons, ${files.length} files.`,
    )
  } else {
    failed = true
    console.error(`✗ ${report.problems.length} problem(s) in lesson content (${where}):\n`)
    for (const problem of report.problems) console.error(`  • ${formatProblem(problem)}`)
    console.error('')
  }
} catch (error) {
  failed = true
  console.error('✗ Lesson content could not be validated:', error)
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
