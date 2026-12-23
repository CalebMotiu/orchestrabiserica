import { parseEvents, TIME_SIGNATURES } from '@/core/rhythm'
import { chunks, midiToHz, pluckTrain, rng, SAMPLE_RATE, type TrainNote } from '@/test/audioSynth'
import { createMicAnalyzer } from './analysis'
import { createFrameAssembler, HOP_SIZE } from './frames'
import { noteSlots } from './micNotesModel'
import { TREMOLO_CONFIG } from './tremoloConfig'
import {
  judgeTremolo,
  regularityGauge,
  speedGauge,
  strokeGaps,
  targetSpeed,
  tremoloStats,
  type TremoloInput,
} from './tremoloModel'

const FOUR = TIME_SIGNATURES['4/4']
const E5 = 76
const A4 = 69

/**
 * Tremolo audio: strokes from `from` to `to` seconds at `perSecond`, each gap
 * varied by ± `jitter` (share), on `midi`. Returns the strokes too.
 */
function tremolo(
  parts: { midi: number; from: number; to: number }[],
  perSecond: number,
  jitter: number,
  seed = 1,
): { strokes: TrainNote[]; end: number } {
  const random = rng(seed)
  const strokes: TrainNote[] = []
  for (const part of parts) {
    let t = part.from
    while (t < part.to) {
      strokes.push({ at: t, hz: midiToHz(part.midi), amp: 0.3 + 0.1 * random() })
      t += (1 / perSecond) * (1 + (random() * 2 - 1) * jitter)
    }
  }
  return { strokes, end: (parts.at(-1)?.to ?? 0) + 0.5 }
}

/** Runs tremolo audio through the real analysis; times in beats at `bpm`, downbeat at 0.5 s. */
function analyse(strokes: TrainNote[], end: number, bpm: number): TremoloInput {
  const analyzer = createMicAnalyzer({ sampleRate: SAMPLE_RATE, gate: () => 0.003 })
  const toBeat = (t: number) => ((t - 0.5) * bpm) / 60
  const input = { onsets: [] as number[], pitches: [] as { time: number; midi: number }[] }
  const asm = createFrameAssembler(SAMPLE_RATE, (f) => {
    const a = analyzer.process(f)
    if (a.onset !== null) input.onsets.push(toBeat(a.onset))
    if (a.pitch.midi !== null) input.pitches.push({ time: toBeat(a.time), midi: a.pitch.midi })
  })
  const signal = pluckTrain(strokes, end, { decay: 0.998 })
  let t = 0
  for (const c of chunks(signal, HOP_SIZE)) {
    t += HOP_SIZE / SAMPLE_RATE
    asm.push(c, t)
  }
  return input
}

describe('tremolo (E7-05)', () => {
  const held = noteSlots(parseEvents('E5:w'), FOUR)

  it('targets: 16ths at the tempo (measured), 8 strokes/s by default (free)', () => {
    expect(targetSpeed('measured', 120, undefined)).toBeCloseTo(8 * TREMOLO_CONFIG.measuredMinRatio)
    expect(targetSpeed('free', 60)).toBe(8)
    expect(targetSpeed('free', 60, 10)).toBe(10)
  })

  it('even tremolo at 10 strokes/s on the right note: 3 stars', () => {
    // 60 BPM: the whole note lasts 4 s, from 0.5 s.
    const { strokes, end } = tremolo([{ midi: E5, from: 0.5, to: 4.5 }], 10, 0.03)
    const stats = tremoloStats(held, analyse(strokes, end, 60), 60)
    expect(stats.speed).toBeGreaterThan(9.3)
    expect(stats.speed).toBeLessThan(10.7)
    expect(stats.cv).toBeLessThan(0.1)
    expect(stats.heldShare).toBeGreaterThan(0.9)
    expect(judgeTremolo(stats, targetSpeed('free', 60)).stars).toBe(3)
  })

  it('uneven tremolo: fast enough but irregular, 2 stars', () => {
    const { strokes, end } = tremolo([{ midi: E5, from: 0.5, to: 4.5 }], 10, 0.4, 3)
    const stats = tremoloStats(held, analyse(strokes, end, 60), 60)
    expect(stats.cv).toBeGreaterThan(TREMOLO_CONFIG.maxCv)
    const r = judgeTremolo(stats, targetSpeed('free', 60))
    expect(r).toMatchObject({ held: true, fastEnough: true, even: false, stars: 2 })
  })

  it('too slow: 1 star', () => {
    const { strokes, end } = tremolo([{ midi: E5, from: 0.5, to: 4.5 }], 5, 0.03)
    const r = judgeTremolo(
      tremoloStats(held, analyse(strokes, end, 60), 60),
      targetSpeed('free', 60),
    )
    expect(r.stars).toBe(1)
    expect(r.speed).toBeCloseTo(5, 0)
  })

  it('wrong note: no stars', () => {
    const { strokes, end } = tremolo([{ midi: E5 + 2, from: 0.5, to: 4.5 }], 10, 0.03)
    const r = judgeTremolo(
      tremoloStats(held, analyse(strokes, end, 60), 60),
      targetSpeed('free', 60),
    )
    expect(r.held).toBe(false)
    expect(r.stars).toBe(0)
  })

  it('measured tremolo: 16ths at 90 BPM (6 strokes/s) is enough, 8ths are not', () => {
    const target = targetSpeed('measured', 90)
    const sixteenths = tremolo([{ midi: E5, from: 0.5, to: 3.17 }], 6, 0.03)
    const eighths = tremolo([{ midi: E5, from: 0.5, to: 3.17 }], 3, 0.03)
    const fast = tremoloStats(held, analyse(sixteenths.strokes, sixteenths.end, 90), 90)
    const slow = tremoloStats(held, analyse(eighths.strokes, eighths.end, 90), 90)
    expect(judgeTremolo(fast, target).fastEnough).toBe(true)
    expect(judgeTremolo(slow, target).fastEnough).toBe(false)
  })

  it('across string changes (M32): each note judged on its own, no gap across the change', () => {
    // Mi (E5) for 2 beats, then La (A4) for 2 beats, at 60 BPM.
    const slots = noteSlots(parseEvents('E5:h A4:h'), FOUR)
    const { strokes, end } = tremolo(
      [
        { midi: E5, from: 0.5, to: 2.5 },
        { midi: A4, from: 2.62, to: 4.5 },
      ],
      10,
      0.03,
    )
    const input = analyse(strokes, end, 60)
    const stats = tremoloStats(slots, input, 60)
    expect(stats.heldShare).toBeGreaterThan(0.9)
    expect(stats.cv).toBeLessThan(0.1)
    expect(judgeTremolo(stats, targetSpeed('free', 60)).stars).toBe(3)
    // No gap spans the change (the 120 ms pause would be one).
    expect(Math.max(...strokeGaps(slots, input.onsets, 60))).toBeLessThan(0.13)
  })

  it('a missed stroke does not count as a slow one', () => {
    const onsets = [0.5, 0.6, 0.7, 0.8, 1.0, 1.1, 1.2, 1.3, 1.4].map((t) => t + 0.5)
    const gaps = strokeGaps(held, onsets, 60)
    expect(Math.max(...gaps)).toBeCloseTo(0.1)
  })

  it('gauges: speed reached = good; regularity levels', () => {
    expect(speedGauge(8, 8).level).toBe('good')
    expect(speedGauge(6.5, 8).level).toBe('close')
    expect(speedGauge(null, 8)).toEqual({ value: 0, level: 'low' })
    expect(regularityGauge(0.9).level).toBe('good')
    expect(regularityGauge(0.66).level).toBe('close')
    expect(regularityGauge(0.3).level).toBe('low')
  })
})
