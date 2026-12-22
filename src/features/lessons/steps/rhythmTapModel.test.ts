import { describe, expect, it } from 'vitest'
import { TIME_SIGNATURES, parseEvents } from '@/core/rhythm'
import {
  MATCH_WINDOW,
  alignTap,
  beatUnitOf,
  judgeTaps,
  rhythmOutcome,
  rhythmSlots,
  runLength,
  slotAt,
} from './rhythmTapModel'

const slotsOf = (events: string, sig: keyof typeof TIME_SIGNATURES, bpm: number) =>
  rhythmSlots(parseEvents(events), TIME_SIGNATURES[sig], bpm)

/** Onsets of the notes, in seconds. */
const onsets = (slots: ReturnType<typeof slotsOf>) =>
  slots.filter((s) => s.kind === 'note').map((s) => s.start)

describe('rhythmSlots', () => {
  it('4/4 at 60: a quarter is a second, rests are their own slots', () => {
    const slots = slotsOf('B4:q B4:h r:q', '4/4', 60)
    expect(slots).toEqual([
      { index: 0, kind: 'note', start: 0, end: 1 },
      { index: 1, kind: 'note', start: 1, end: 3 },
      { index: 2, kind: 'rest', start: 3, end: 4 },
    ])
  })

  it('3/4 and 2/4 count quarters too', () => {
    expect(onsets(slotsOf('B4:h B4:q', '3/4', 120))).toEqual([0, 1])
    expect(onsets(slotsOf('B4:8 B4:8 B4:q', '2/4', 60))).toEqual([0, 0.5, 1])
  })

  it('6/8 counts eighths', () => {
    expect(beatUnitOf(TIME_SIGNATURES['6/8'])).toEqual({ value: '8', dots: 0 })
    expect(onsets(slotsOf('B4:q. B4:8 B4:q', '6/8', 120))).toEqual([0, 1.5, 2])
  })

  it('a tied note is one onset, held longer', () => {
    const slots = slotsOf('B4:h~ B4:q B4:q', '4/4', 60)
    expect(slots.map((s) => [s.start, s.end])).toEqual([
      [0, 3],
      [3, 4],
    ])
  })

  it('knows which event sounds at a time, and when the run is over', () => {
    const slots = slotsOf('B4:q r:q B4:h', '4/4', 60)
    expect(slotAt(slots, -0.5)).toBeNull()
    expect(slotAt(slots, 1.2)?.kind).toBe('rest')
    expect(slotAt(slots, 3.9)?.index).toBe(2)
    expect(slotAt(slots, 4)).toBeNull()
    expect(runLength(slots)).toBe(4)
    // A last short note still gets its full window.
    expect(runLength(slotsOf('B4:h. B4:16 r:16 r:8', '4/4', 240))).toBeCloseTo(0.75 + MATCH_WINDOW)
  })
})

describe('judgeTaps', () => {
  const slots = slotsOf('B4:q B4:q B4:q B4:q', '4/4', 60)

  it('± 50 ms = 3 stars, ± 80 ms = 2, ± 120 ms = 1, beyond = 0', () => {
    const { notes } = judgeTaps(slots, [0.05, 1 - 0.08, 2.12, 3.13])
    expect(notes.map((n) => n.stars)).toEqual([3, 2, 1, 0])
    expect(notes.map((n) => n.timing)).toEqual(['ok', 'early', 'late', 'late'])
    expect(notes[1]?.error).toBeCloseTo(-0.08)
  })

  it('a perfect run scores 1 and passes', () => {
    const j = judgeTaps(slots, [0, 1.01, 1.98, 3.02])
    expect(j.score).toBe(1)
    expect(j.onTime).toBe(4)
    expect(rhythmOutcome(j)).toMatchObject({ correct: true, score: 1, accuracy: 1 })
    expect(rhythmOutcome(j).message).toBe('Toate cele 4 note la timp.')
  })

  it('scores match the star thresholds: all at 2★ → 0.8, all at 1★ → 0.5', () => {
    expect(judgeTaps(slots, [0.07, 1.07, 2.07, 3.07]).score).toBeCloseTo(0.8)
    expect(judgeTaps(slots, [0.1, 1.1, 2.1, 3.1]).score).toBeCloseTo(0.5)
  })

  it('a note without a tap is missed', () => {
    const j = judgeTaps(slots, [0, 2])
    expect(j.notes.map((n) => n.timing)).toEqual(['ok', 'missed', 'ok', 'missed'])
    expect(j.score).toBe(0.5)
    expect(rhythmOutcome(j).message).toBe('2 din 4 note la timp.')
  })

  it('a tap during a rest is an error', () => {
    const withRest = slotsOf('B4:q r:q B4:h', '4/4', 60)
    const j = judgeTaps(withRest, [0, 1.5, 2])
    expect(j.restTaps).toEqual([1])
    expect(j.onTime).toBe(2)
    expect(j.score).toBeCloseTo(0.5) // (2 notes − 1 error) / 2
    expect(rhythmOutcome(j).message).toBe('Toate cele 2 note la timp. Ai atins în pauză o dată.')
  })

  it('a second tap on one note is extra; the closer tap is kept', () => {
    const j = judgeTaps(slots, [0.11, 0.01, 1, 2, 3])
    expect(j.notes[0]).toMatchObject({ stars: 3 })
    expect(j.extraTaps).toBe(1)
    expect(j.score).toBeCloseTo(0.75)
    expect(rhythmOutcome(j).message).toContain('Ai atins o dată în plus.')
  })

  it('taps far from every note are extra, not hits', () => {
    const j = judgeTaps(slots, [-0.5, 0, 1, 2, 3, 4.5])
    expect(j.onTime).toBe(4)
    expect(j.extraTaps).toBe(2)
  })

  it('says whether the child rushed or dragged', () => {
    expect(rhythmOutcome(judgeTaps(slots, [-0.1, 0.9, 1.9, 3])).message).toContain('Ai grăbit')
    expect(rhythmOutcome(judgeTaps(slots, [0.2, 1.2, 2, 3])).message).toContain('Ai întârziat')
  })

  it('fails below half the credit', () => {
    expect(rhythmOutcome(judgeTaps(slots, [0])).correct).toBe(false)
    expect(rhythmOutcome(judgeTaps(slots, [])).score).toBe(0)
  })

  it('works the same in 3/4 and 2/4', () => {
    const waltz = slotsOf('B4:h B4:q B4:q. B4:8 B4:q', '3/4', 90)
    expect(onsets(waltz)).toEqual([0, 4 / 3, 2, 3, 3 + 1 / 3])
    expect(
      judgeTaps(
        waltz,
        onsets(waltz).map((t) => t + 0.03),
      ).score,
    ).toBe(1)
    const march = slotsOf('B4:8 B4:8 B4:q r:q B4:q', '2/4', 100)
    expect(judgeTaps(march, onsets(march)).score).toBe(1)
  })
})

describe('alignTap (latency calibration)', () => {
  it('removes the output latency and the device offset from settings', () => {
    // Heard the click 0.1 s late, and the screen registers taps 40 ms late.
    expect(alignTap(1.14, 0.1, 40)).toBeCloseTo(1)
    expect(alignTap(1, 0, -20)).toBeCloseTo(1.02)
  })

  it('turns a late-looking run into a perfect one on a calibrated device', () => {
    const slots = slotsOf('B4:q B4:q B4:q B4:q', '4/4', 60)
    const raw = [0.15, 1.15, 2.15, 3.15]
    expect(judgeTaps(slots, raw).onTime).toBe(0)
    expect(
      judgeTaps(
        slots,
        raw.map((t) => alignTap(t, 0.05, 100)),
      ).score,
    ).toBe(1)
  })
})
