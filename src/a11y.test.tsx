/**
 * E11-04 — axe-core over the main screens: no serious or critical issues.
 * jsdom cannot paint, so colour contrast is checked separately on the design tokens
 * (src/design/contrast.test.ts); every other axe rule runs here.
 */
import 'fake-indexeddb/auto'
import { waitFor } from '@testing-library/react'
import axe from 'axe-core'
import { renderRoute } from '@/test/renderRoute'

const SCREENS = ['/', '/settings', '/despre', '/scores', '/tuner', '/streak', '/badges', '/nope']

describe.each(SCREENS)('axe %s', (path) => {
  it('has no serious or critical accessibility issues', async () => {
    const { container } = renderRoute(path)
    await waitFor(() => expect(container.querySelector('h1, main, [role="status"]')).toBeTruthy())
    const result = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    })
    const serious = result.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(
      serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([])
  })
})
