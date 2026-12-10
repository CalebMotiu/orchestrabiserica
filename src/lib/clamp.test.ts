import { clampProgress, clampStars } from './clamp'

describe('clamp helpers', () => {
  it('clampProgress keeps values within 0–1', () => {
    expect(clampProgress(-0.5)).toBe(0)
    expect(clampProgress(0.42)).toBe(0.42)
    expect(clampProgress(3)).toBe(1)
    expect(clampProgress(Number.NaN)).toBe(0)
  })

  it('clampStars rounds into 0–3', () => {
    expect(clampStars(-1)).toBe(0)
    expect(clampStars(1.6)).toBe(2)
    expect(clampStars(7)).toBe(3)
    expect(clampStars(Number.NaN)).toBe(0)
  })
})
