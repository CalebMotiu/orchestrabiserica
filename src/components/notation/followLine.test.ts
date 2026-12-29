import { FOLLOW_MARGIN, FOLLOW_TOP_RESERVE, scrollToReveal } from './followLine'

describe('scrollToReveal', () => {
  // A 800 px tall screen: free area from 72 to 600.
  it('does nothing while the row is in the free part of the screen', () => {
    expect(scrollToReveal(100, 220, 800)).toBe(0)
    expect(scrollToReveal(FOLLOW_TOP_RESERVE, 600, 800)).toBe(0)
  })

  it('scrolls down when the next row is below the bottom bar', () => {
    const delta = scrollToReveal(650, 770, 800)
    expect(delta).toBe(650 - (FOLLOW_TOP_RESERVE + FOLLOW_MARGIN))
    expect(delta).toBeGreaterThan(0)
  })

  it('scrolls up when the row is above the header', () => {
    expect(scrollToReveal(-40, 80, 800)).toBeLessThan(0)
    expect(scrollToReveal(20, 140, 800)).toBe(20 - (FOLLOW_TOP_RESERVE + FOLLOW_MARGIN))
  })

  it('puts the row just under the header after scrolling', () => {
    const top = 700
    expect(top - scrollToReveal(top, top + 120, 800)).toBe(FOLLOW_TOP_RESERVE + FOLLOW_MARGIN)
  })

  it('copes with a very small window', () => {
    expect(scrollToReveal(300, 420, 300)).toBeGreaterThan(0)
  })
})
