import { getInstrumentConfig } from '@/core/instruments'
import { format, parse } from '@/core/pitch'
import { TIME_SIGNATURES } from '@/core/rhythm'
import { parseKey } from '@/core/scales'
import { seq } from '@/app/routes/dev/staffDemos'
import {
  accidentalsFor,
  beamGroup,
  noteLabel,
  planLines,
  splitMeasures,
  tieContinuations,
  toWritten,
  vexDuration,
  vexKey,
  vexKeySpec,
} from './staffModel'

const indexes = (m: { index: number }[][]) => m.map((bar) => bar.map((e) => e.index))

describe('splitMeasures', () => {
  it('splits by ticks and keeps input indexes', () => {
    expect(
      indexes(splitMeasures(seq('C4 D4 E4 F4 G4:h A4:8 B4:8 C5'), TIME_SIGNATURES['4/4'])),
    ).toEqual([
      [0, 1, 2, 3],
      [4, 5, 6, 7],
    ])
  })

  it('handles 3/4, 6/8, dots and an unfinished last bar', () => {
    expect(indexes(splitMeasures(seq('C4:h. D4:q E4:h'), TIME_SIGNATURES['3/4']))).toEqual([
      [0],
      [1, 2],
    ])
    expect(
      indexes(splitMeasures(seq('C4:q. D4:8 E4:8 F4:8 G4:q.'), TIME_SIGNATURES['6/8'])),
    ).toEqual([[0, 1, 2, 3], [4]])
    expect(indexes(splitMeasures(seq('C4 D4'), TIME_SIGNATURES['4/4']))).toEqual([[0, 1]])
  })

  it('keeps a note that crosses the bar line in its bar (authors use ties)', () => {
    expect(indexes(splitMeasures(seq('C4:h. D4:h E4:h'), TIME_SIGNATURES['4/4']))).toEqual([
      [0, 1],
      [2],
    ])
  })
})

describe('accidentalsFor', () => {
  const signs = (notes: string, key: string, ties?: boolean[]) =>
    accidentalsFor(seq(notes), parseKey(key), ties).map((e) => e[0] ?? null)

  it('omits what the key signature already says (D major: F♯, C♯)', () => {
    expect(signs('D4 F#4 C#5 F#5', 'D')).toEqual([null, null, null, null])
  })

  it('prints a natural against the key, then the sharp again', () => {
    expect(signs('C5 C#5 C5', 'D')).toEqual(['n', '#', 'n'])
  })

  it('lasts until the bar line, per octave', () => {
    expect(signs('F#4 F#4 F#5 F4', 'C')).toEqual(['#', null, '#', 'n'])
  })

  it('handles flat keys and double accidentals', () => {
    expect(signs('Bb4 B4 E4 Eb4', 'F')).toEqual([null, 'n', null, 'b'])
    expect(signs('E4 Eb4 B4', 'Bb')).toEqual(['n', 'b', 'n'])
    expect(signs('F##4 Bbb4', 'C')).toEqual(['##', 'bb'])
  })

  it('prints nothing on a tied continuation', () => {
    expect(signs('F#4 F#4', 'C', [false, true])).toEqual(['#', null])
  })

  it('returns an empty list for rests and one sign per chord tone', () => {
    const r = accidentalsFor(seq('r:q C4+Eb4+G4:h'), parseKey('C'))
    expect(r).toEqual([[], [null, 'b', null]])
  })
})

describe('helpers', () => {
  it('writes guitar an octave higher than it sounds', () => {
    expect(format(toWritten(parse('G3'), getInstrumentConfig('guitar')))).toBe('G4')
    expect(format(toWritten(parse('G3'), getInstrumentConfig('mandolin')))).toBe('G3')
    expect(format(toWritten(parse('G3')))).toBe('G3')
  })

  it('builds VexFlow keys, durations and key specs', () => {
    expect(vexKey(parse('F#4'))).toBe('f#/4')
    expect(vexKey(parse('Bb3'))).toBe('bb/3')
    expect(vexKey(parse('C5'))).toBe('c/5')
    expect(vexDuration({ value: 'q', dots: 1 }, false)).toBe('q')
    expect(vexDuration({ value: '8', dots: 0 }, true)).toBe('8r')
    expect(vexKeySpec(parseKey('Bb'))).toBe('Bb')
    expect(vexKeySpec(parseKey('F#m'))).toBe('F#m')
  })

  it('labels notes in Romanian (top note of a chord), not rests', () => {
    const [c, chord, rest, fs] = seq('C4 C4+E4+G4 r:q F#4')
    expect(noteLabel(c!)).toBe('Do')
    expect(noteLabel(chord!)).toBe('Sol')
    expect(noteLabel(rest!)).toBeUndefined()
    expect(noteLabel(fs!)).toBe('Fa♯')
  })

  it('finds tie continuations only for matching pitches', () => {
    expect(tieContinuations(seq('C4~ C4 D4~ E4 F4'))).toEqual([false, true, false, false, false])
  })

  it('beams by quarter in x/4 and by dotted quarter in 6/8', () => {
    expect(beamGroup(TIME_SIGNATURES['4/4'])).toEqual([1, 4])
    expect(beamGroup(TIME_SIGNATURES['3/4'])).toEqual([1, 4])
    expect(beamGroup(TIME_SIGNATURES['6/8'])).toEqual([3, 8])
  })
})

describe('planLines', () => {
  const lead = (line: number) => (line === 0 ? 80 : 60)

  it('keeps everything on one line when it fits, filling the width', () => {
    const [line, ...rest] = planLines([100, 100], 400, lead)
    expect(rest).toEqual([])
    expect(line?.measures).toEqual([0, 1])
    expect(line?.widths.reduce((a, b) => a + b, 0)).toBeCloseTo(400)
    expect(line?.widths[0]).toBeGreaterThan(line?.widths[1] ?? 0)
  })

  it('breaks lines when the next measure does not fit', () => {
    const lines = planLines([120, 120, 120, 120], 328, lead)
    expect(lines.map((l) => l.measures)).toEqual([
      [0, 1],
      [2, 3],
    ])
    for (const l of lines) expect(l.widths.reduce((a, b) => a + b, 0)).toBeCloseTo(328)
  })

  it('puts a measure wider than the line on its own line', () => {
    expect(planLines([500, 100], 328, lead).map((l) => l.measures)).toEqual([[0], [1]])
  })
})
