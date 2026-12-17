import { describe, expect, it } from 'vitest'
import { CLICK_SECONDS, CLICK_SOUNDS, CLICK_SOUND_IDS, renderClick } from './click'

const SR = 44100
const rms = (a: Float32Array, from: number, to: number) =>
  Math.sqrt(a.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from))
const zeroCrossings = (a: Float32Array, from: number, to: number) => {
  let n = 0
  for (let i = from + 1; i < to; i++) if ((a[i - 1] ?? 0) < 0 !== (a[i] ?? 0) < 0) n++
  return n
}

describe('renderClick', () => {
  it('is short and peaks at its level, never clipping', () => {
    for (const kind of ['accent', 'normal'] as const) {
      const c = renderClick(SR, kind)
      expect(c.length).toBe(Math.round(SR * CLICK_SECONDS))
      const peak = c.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
      expect(peak).toBeCloseTo(CLICK_SOUNDS[kind].gain, 5)
      expect(peak).toBeLessThan(1)
    }
  })

  it('starts and ends at silence (no pops)', () => {
    const c = renderClick(SR, 'accent')
    expect(Math.abs(c[0] ?? 1)).toBeLessThan(1e-6)
    expect(Math.abs(c[c.length - 1] ?? 1)).toBeLessThan(1e-3)
  })

  it('dies away quickly like wood, not a ringing beep', () => {
    const c = renderClick(SR, 'normal')
    const ms = (t: number) => Math.round((SR * t) / 1000)
    expect(rms(c, ms(60), ms(85))).toBeLessThan(rms(c, 0, ms(10)) / 10)
  })

  it('the accent is higher and louder than a normal beat', () => {
    const a = renderClick(SR, 'accent')
    const n = renderClick(SR, 'normal')
    const win = [Math.round(SR * 0.005), Math.round(SR * 0.04)] as const
    expect(zeroCrossings(a, ...win)).toBeGreaterThan(zeroCrossings(n, ...win))
    expect(CLICK_SOUNDS.accent.gain).toBeGreaterThan(CLICK_SOUNDS.normal.gain)
    expect(CLICK_SOUNDS.normal.frequency).toBeLessThan(1000)
  })

  it('is the same every time', () => {
    expect(renderClick(SR, 'accent')).toEqual(renderClick(SR, 'accent'))
  })
})

describe('metronome sounds', () => {
  it.each(CLICK_SOUND_IDS)('%s never clips, starts silent and has a louder accent', (sound) => {
    const a = renderClick(SR, 'accent', sound)
    const n = renderClick(SR, 'normal', sound)
    const peak = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    expect(peak(a)).toBeLessThan(1)
    expect(peak(a)).toBeGreaterThan(peak(n))
    expect(Math.abs(a[0] ?? 1)).toBeLessThan(1e-6)
    expect(Math.abs(a[a.length - 1] ?? 1)).toBeLessThan(1e-3)
  })

  it('wood is the default', () => {
    expect(renderClick(SR, 'accent')).toEqual(renderClick(SR, 'accent', 'wood'))
  })

  it('the three sounds differ; click is shortest, bell rings longest', () => {
    const len = (s: (typeof CLICK_SOUND_IDS)[number]) => renderClick(SR, 'normal', s).length
    expect(len('click')).toBeLessThan(len('wood'))
    expect(len('bell')).toBeGreaterThan(len('wood'))
  })
})
