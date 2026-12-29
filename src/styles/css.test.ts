/** E11-04 — rules that live in CSS and cannot be seen in jsdom. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const css = readFileSync(join(__dirname, 'index.css'), 'utf8')

describe('index.css', () => {
  it('switches animations and transitions off for reduced motion', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(block).toMatch(/animation:\s*none\s*!important/)
    expect(block).toMatch(/transition:\s*none\s*!important/)
  })

  it('shows a visible focus ring to keyboard users', () => {
    expect(css).toMatch(/:focus-visible\s*\{\s*outline:\s*3px solid/)
  })
})
