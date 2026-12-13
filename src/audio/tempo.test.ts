import { describe, expect, it } from 'vitest'
import {
  BPM_MAX,
  BPM_MIN,
  beatAtTime,
  bpmAtBeat,
  changeTempo,
  clampBpm,
  createTempoMap,
  timeOfBeat,
} from './tempo'

describe('clampBpm', () => {
  it('keeps the range 40–200 in whole BPM', () => {
    expect(clampBpm(20)).toBe(BPM_MIN)
    expect(clampBpm(260)).toBe(BPM_MAX)
    expect(clampBpm(92.6)).toBe(93)
    expect(clampBpm(Number.NaN)).toBe(80)
  })
})

describe('tempo map', () => {
  it('places beats at start + beat × 60/bpm', () => {
    const map = createTempoMap(10, 120)
    expect(timeOfBeat(map, 0)).toBe(10)
    expect(timeOfBeat(map, 3)).toBe(11.5)
    expect(timeOfBeat(map, 0.5)).toBe(10.25)
  })

  it('supports negative (count-in) beats', () => {
    const map = createTempoMap(5, 60, -4)
    expect(timeOfBeat(map, -4)).toBe(5)
    expect(timeOfBeat(map, 0)).toBe(9)
  })

  it('has no drift: beat 234 at 117 BPM is exactly 2 minutes in', () => {
    const map = createTempoMap(1.234, 117)
    expect(timeOfBeat(map, 234) - 1.234).toBeCloseTo(120, 9)
  })

  it('a tempo change keeps its beat in place and spaces later beats anew', () => {
    const map = changeTempo(createTempoMap(0, 60), 120, 4)
    expect(timeOfBeat(map, 4)).toBe(4)
    expect(timeOfBeat(map, 5)).toBe(4.5)
    expect(timeOfBeat(map, 3)).toBe(3)
    expect(bpmAtBeat(map, 3)).toBe(60)
    expect(bpmAtBeat(map, 6)).toBe(120)
  })

  it('a later change replaces changes planned after it', () => {
    let map = changeTempo(createTempoMap(0, 60), 120, 8)
    map = changeTempo(map, 90, 4)
    expect(map).toHaveLength(2)
    expect(bpmAtBeat(map, 10)).toBe(90)
  })

  it('beatAtTime is the inverse of timeOfBeat across tempo changes', () => {
    const map = changeTempo(changeTempo(createTempoMap(2, 80, -4), 140, 3), 50, 9)
    for (const beat of [-4, -1.5, 0, 2.25, 3, 7.5, 9, 12.75]) {
      expect(beatAtTime(map, timeOfBeat(map, beat))).toBeCloseTo(beat, 9)
    }
  })
})
