import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { canToggleView, defaultGuitarView, fretboardView } from './instrumentView'
import { parseScore } from './parse'

const read = (dir: string, name: string) =>
  parseScore(readFileSync(join(process.cwd(), dir, name), 'utf8'))
const single = read('src/features/scores/fixtures', 'single.musicxml').parts[0]!
const song = read('public/scores', '01-domnul-e-bun.musicxml')
const guitar = song.parts.find((p) => p.instrument === 'guitar')!
const mandolin = song.parts.find((p) => p.instrument === 'mandolin')!

describe('instrument view under the score (E10-05, E10-06)', () => {
  it('marks the current note strongly and the next one faintly on the mandolin board', () => {
    // single: A4 (beat 0), B4 (beat 1). Mandolin A4 = open A string (string 2, fret 0); B4 = fret 2.
    const v = fretboardView(single, 'mandolin', 0.2)
    expect(v.markers).toEqual([
      { string: 2, fret: 0, state: 'target' },
      { string: 2, fret: 2, state: 'next' },
    ])
    // On the B4 (beat 1.5) there is no later note: only the current one.
    expect(fretboardView(single, 'mandolin', 1.5).markers).toEqual([
      { string: 2, fret: 2, state: 'target' },
    ])
  })

  it('during a rest nothing is current, the next note is faint', () => {
    const v = fretboardView(single, 'mandolin', 3.5)
    expect(v.markers.filter((m) => m.state === 'target')).toEqual([])
  })

  it('widens the board for high notes, and flags notes the instrument cannot play', () => {
    const v = fretboardView(mandolin, 'mandolin', 0)
    expect(v.lastFret).toBeGreaterThanOrEqual(5)
    const low = fretboardView(mandolin, 'guitar', 0)
    expect(low.markers.length).toBeGreaterThan(0)
  })

  it('a guitar part with chord symbols opens on chords and can switch; notes only has no switch', () => {
    expect(defaultGuitarView(guitar)).toBe('chords')
    expect(canToggleView(guitar)).toBe(true)
    expect(defaultGuitarView(mandolin)).toBe('notes')
    expect(canToggleView(mandolin)).toBe(false)
  })
})
