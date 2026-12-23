import { getInstrumentConfig } from '@/core/instruments'
import { centsOff, nearestString, tunerReading } from './tuner'

const mandolin = getInstrumentConfig('mandolin')
const guitar = getInstrumentConfig('guitar')
const sharp = (hz: number, cents: number) => hz * 2 ** (cents / 1200)

describe('tuner (E7-02)', () => {
  it('measures cents between two frequencies', () => {
    expect(centsOff(440, 440)).toBe(0)
    expect(centsOff(880, 440)).toBeCloseTo(1200)
    expect(centsOff(sharp(440, -7), 440)).toBeCloseTo(-7)
  })

  it('auto-detects the nearest string', () => {
    // Mandolin La (A4 = 440 Hz), 2 cents sharp, as in the design.
    expect(nearestString(sharp(440, 2), mandolin)).toEqual({
      string: 2,
      cents: expect.closeTo(2, 5),
    })
    expect(nearestString(196, mandolin).string).toBe(0) // Sol G3
    expect(nearestString(sharp(82.41, -30), guitar).string).toBe(0) // low Mi, flat
    expect(nearestString(329.63, guitar).string).toBe(5) // high Mi
  })

  it('green within ± 5 cents, otherwise too low / too high', () => {
    expect(tunerReading(sharp(440, 4), mandolin, null).state).toBe('ok')
    expect(tunerReading(sharp(440, -6), mandolin, null).state).toBe('low')
    expect(tunerReading(sharp(440, 12), mandolin, null).state).toBe('high')
  })

  it('needle goes from −1 to 1 over ± 50 cents and stops at the ends', () => {
    expect(tunerReading(sharp(440, 25), mandolin, null).needle).toBeCloseTo(0.5)
    expect(tunerReading(sharp(440, -49), mandolin, null).needle).toBeCloseTo(-0.98)
  })

  it('a chosen string stays the target, even far away', () => {
    // Playing the Re string (D4) while tuning the La string: way too low.
    const r = tunerReading(293.66, mandolin, 2)
    expect(r.string).toBe(2)
    expect(r.cents).toBeCloseTo(-700, 0)
    expect(r.needle).toBe(-1)
    expect(r.state).toBe('low')
  })
})
