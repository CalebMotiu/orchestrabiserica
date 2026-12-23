import { rng } from '@/test/audioSynth'
import { CALIBRATION_CLICKS, measureLatency, micCompensation } from './timing'

const clicks = Array.from({ length: CALIBRATION_CLICKS }, (_, i) => 2 + i * 0.75)

describe('latency calibration (E7-04)', () => {
  it('compensation = output latency + measured offset', () => {
    expect(micCompensation(0.03, 45)).toBeCloseTo(0.075)
  })

  it('measures a steady offset from plucks on the clicks', () => {
    const random = rng(1)
    // 60 ms late on average, ± 15 ms human spread, output latency 20 ms.
    const onsets = clicks.map((c) => c + 0.02 + 0.06 + (random() - 0.5) * 0.03)
    const r = measureLatency(clicks, onsets, 0.02)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.offsetMs).toBeGreaterThanOrEqual(50)
      expect(r.offsetMs).toBeLessThanOrEqual(70)
      expect(r.agreeing).toBe(CALIBRATION_CLICKS)
    }
  })

  it('ignores stray sounds and a missed click', () => {
    const onsets = [
      ...clicks.slice(1).map((c) => c + 0.04),
      // A cough between clicks, a double pluck.
      3.1,
      clicks[3]! + 0.25,
    ]
    const r = measureLatency(clicks, onsets, 0)
    expect(r).toEqual({ ok: true, offsetMs: 40, agreeing: CALIBRATION_CLICKS - 1 })
  })

  it('works when the mic hears the speaker itself and the kid plays too', () => {
    // Speaker heard at +30 ms on every click; the kid only on a few, later.
    const onsets = [...clicks.map((c) => c + 0.03), clicks[0]! + 0.12, clicks[4]! + 0.15]
    const r = measureLatency(clicks, onsets, 0)
    expect(r.ok && r.offsetMs).toBe(30)
  })

  it('fails without enough onsets', () => {
    expect(measureLatency(clicks, [clicks[0]! + 0.05], 0)).toEqual({ ok: false, reason: 'tooFew' })
  })

  it('fails when the onsets do not agree', () => {
    const random = rng(4)
    const onsets = clicks.map((c) => c + (random() - 0.3) * 0.5)
    expect(measureLatency(clicks, onsets, 0)).toEqual({ ok: false, reason: 'scattered' })
  })
})
