/**
 * Guard for E2-03: UI text must come from src/i18n/ro.ts.
 * Parses every .tsx file and flags JSX text and user-facing string attributes
 * containing words. Dev-only pages and tests are exempt.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

const SRC = join(__dirname, '..')
const EXEMPT = [/\.test\.tsx?$/, /^test\//, /^app\/routes\/dev\//, /^i18n\//]

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) return tsxFiles(full)
    return full.endsWith('.tsx') ? [full] : []
  })
}

const LETTERS = /[A-Za-zĂÂÎȘȚăâîșțŞşŢţ]{2,}/
/** JSX attributes that are shown or read aloud to the user. */
const TEXT_ATTRS = new Set([
  'aria-label',
  'title',
  'alt',
  'placeholder',
  'label',
  'message',
  'valueText',
  'subtitle',
])

/** Finds JSX text nodes and user-facing string attributes that contain words. */
export function findHardcodedStrings(source: string): string[] {
  const file = ts.createSourceFile('x.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const hits: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      const text = node.getText().trim()
      if (LETTERS.test(text)) hits.push(text)
    } else if (
      ts.isJsxAttribute(node) &&
      TEXT_ATTRS.has(node.name.getText()) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      LETTERS.test(node.initializer.text)
    ) {
      hits.push(`${node.name.getText()}="${node.initializer.text}"`)
    } else if (
      ts.isJsxExpression(node) &&
      node.expression &&
      ts.isStringLiteralLike(node.expression) &&
      ts.isJsxElement(node.parent) &&
      LETTERS.test(node.expression.text)
    ) {
      hits.push(node.expression.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return hits
}

describe('no hard-coded UI strings', () => {
  it('detects offenders (self-check)', () => {
    expect(findHardcodedStrings('<p>Bună ziua</p>')).toEqual(['Bună ziua'])
    expect(findHardcodedStrings('<b aria-label="Închide" />')).toEqual(['aria-label="Închide"'])
    expect(findHardcodedStrings("<p>{'Salut'}</p>")).toEqual(['Salut'])
    expect(findHardcodedStrings('<p>{ro.app.name}</p>')).toEqual([])
    expect(
      findHardcodedStrings('const a: Array<string> = []; if (a.length < 2 && b > 1) {}'),
    ).toEqual([])
  })

  const files = tsxFiles(SRC)
    .map((f) => relative(SRC, f))
    .filter((f) => !EXEMPT.some((re) => re.test(f)))

  it.each(files)('%s uses ro.ts for all text', (file) => {
    expect(findHardcodedStrings(readFileSync(join(SRC, file), 'utf8'))).toEqual([])
  })
})
