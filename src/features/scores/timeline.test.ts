import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseScore } from './parse'
import {
  changeComingSoon,
  chordsAt,
  effectiveBpm,
  measureAt,
  metronomeBeats,
  noteAt,
  timelineFrom,
} from './timeline'

const load = (dir: string, name: string) =>
  parseScore(readFileSync(join(process.cwd(), dir, name), 'utf8'))
const repeats = load('src/features/scores/fixtures', 'repeats.musicxml').parts[0]!
const single = load('src/features/scores/fixtures', 'single.musicxml').parts[0]!

describe('score timeline helpers (E10-04…09)', () => {
  it('scales the written tempo by the slider, inside the metronome range', () => {
    expect(effectiveBpm(80, 100)).toBe(80)
    expect(effectiveBpm(80, 50)).toBe(40)
    expect(effectiveBpm(80, 25)).toBe(40) // metronome minimum
    expect(effectiveBpm(100, 150)).toBe(150)
    expect(effectiveBpm(160, 150)).toBe(200) // metronome maximum
    expect(effectiveBpm(80, 500)).toBe(120) // slider is clamped to 150 %
  })

  it('counts quarter-note beats per measure', () => {
    expect(metronomeBeats('4/4')).toBe(4)
    expect(metronomeBeats('3/4')).toBe(3)
    expect(metronomeBeats('6/8')).toBe(3)
    expect(metronomeBeats('2/2')).toBe(4)
  })

  it('finds the measure and note at a beat in the expanded play order', () => {
    expect(measureAt(repeats, 0)).toBe(0)
    expect(measureAt(repeats, 7.9)).toBe(1)
    expect(measureAt(repeats, 8)).toBe(2) // second pass of measure 1
    expect(measureAt(repeats, 999)).toBe(4)
    expect(noteAt(single, 0.5)?.pitches[0]?.step).toBe('A')
    expect(noteAt(single, 1.5)?.pitches[0]?.step).toBe('B')
    expect(noteAt(single, 3.5)).toBeUndefined() // the rest
  })

  it('knows the current and next chord, and warns one beat before a change', () => {
    const at = (beat: number) => chordsAt(repeats, beat)
    expect(at(0).current?.symbol).toBe('G')
    expect(at(0).next?.symbol).toBe('D7')
    expect(at(0).beatsToNext).toBe(4)
    expect(changeComingSoon(at(2))).toBe(false)
    expect(changeComingSoon(at(3.2))).toBe(true)
    expect(changeComingSoon(at(4))).toBe(false)
  })

  it('builds the sound timeline from a beat on, seconds from the start point', () => {
    const items = timelineFrom(single, 0.5, 0)
    expect(items.map((i) => [i.start, i.duration])).toEqual([
      [0, 0.5],
      [0.5, 1],
    ])
    const later = timelineFrom(single, 0.5, 1)
    expect(later.map((i) => i.start)).toEqual([0]) // B4 starts exactly at the start point
    expect(timelineFrom(single, 0.5, 1.5)).toEqual([]) // B4 already ringing: not re-struck
  })

  it('a part with chords only strums each chord for its length', () => {
    const items = timelineFrom(repeats, 0.5, 0).filter((i) => i.pitches.length > 0)
    expect(items.length).toBeGreaterThan(0)
    // hasNotes is true for this part, so it plays notes: one per non-rest event
    expect(items.map((i) => i.start).slice(0, 3)).toEqual([0, 2, 4])
    const chordsOnly = { ...repeats, hasNotes: false }
    const strums = timelineFrom(chordsOnly, 1, 0)
    expect(strums[0]?.duration).toBe(4)
    expect(strums[0]?.pitches.length).toBeGreaterThanOrEqual(5)
  })
})
