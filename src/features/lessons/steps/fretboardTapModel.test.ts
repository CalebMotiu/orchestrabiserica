import { getInstrumentConfig } from '@/core/instruments'
import { parse } from '@/core/pitch'
import { parseChordSymbol } from '@/core/chords'
import {
  checkChordTaps,
  checkNoteTap,
  chordTargetPositions,
  compareChordTaps,
  isNoteTapCorrect,
  revealPosition,
  toggleTap,
  type ChordTarget,
  type NoteTarget,
} from './fretboardTapModel'

const MANDOLIN = getInstrumentConfig('mandolin')
const GUITAR = getInstrumentConfig('guitar')
const note = (n: string, position?: { string: number; fret: number }): NoteTarget => ({
  kind: 'note',
  note: parse(n),
  ...(position ? { position } : {}),
})
const chord = (symbol: string, positions?: { string: number; fret: number }[]): ChordTarget => ({
  kind: 'chord',
  chord: parseChordSymbol(symbol),
  ...(positions ? { positions } : {}),
})

// Mandolin strings, low to high: Sol 0, Re 1, La 2, Mi 3.
describe('note targets', () => {
  it('mandolin Re accepts the open Re string and Sol string fret 7', () => {
    const re = note('D4')
    expect(isNoteTapCorrect(re, { string: 1, fret: 0 }, MANDOLIN)).toBe(true)
    expect(isNoteTapCorrect(re, { string: 0, fret: 7 }, MANDOLIN)).toBe(true)
    expect(isNoteTapCorrect(re, { string: 0, fret: 5 }, MANDOLIN)).toBe(false)
    // Same name, other octave: La string fret 5 is D5.
    expect(isNoteTapCorrect(re, { string: 2, fret: 5 }, MANDOLIN)).toBe(false)
  })

  it('accepts only the required position when there is one', () => {
    const re = note('D4', { string: 0, fret: 7 })
    expect(isNoteTapCorrect(re, { string: 0, fret: 7 }, MANDOLIN)).toBe(true)
    expect(isNoteTapCorrect(re, { string: 1, fret: 0 }, MANDOLIN)).toBe(false)
  })

  it('accepts enharmonic spellings', () => {
    expect(isNoteTapCorrect(note('Bb4'), { string: 2, fret: 1 }, MANDOLIN)).toBe(true)
  })

  it('reveals the required spot, else one on the tapped string, else the lowest on the board', () => {
    expect(revealPosition(note('D4', { string: 0, fret: 7 }), undefined, MANDOLIN, [0, 7])).toEqual(
      { string: 0, fret: 7 },
    )
    expect(revealPosition(note('D4'), { string: 0, fret: 5 }, MANDOLIN, [0, 7])).toEqual({
      string: 0,
      fret: 7,
    })
    expect(revealPosition(note('D4'), { string: 3, fret: 2 }, MANDOLIN, [0, 7])).toEqual({
      string: 1,
      fret: 0,
    })
    // Fret 7 is off a [0, 6] board: the open string it is.
    expect(revealPosition(note('D4'), { string: 0, fret: 5 }, MANDOLIN, [0, 6])).toEqual({
      string: 1,
      fret: 0,
    })
  })

  it('explains a wrong tap', () => {
    expect(checkNoteTap(note('B4'), { string: 2, fret: 2 }, MANDOLIN, [0, 6])).toEqual({
      correct: true,
    })
    // The design's example: Sol on the Mi string, tapped fret 2.
    expect(
      checkNoteTap(note('G5', { string: 3, fret: 3 }), { string: 3, fret: 2 }, MANDOLIN, [0, 6]),
    ).toEqual({
      correct: false,
      message: 'Sol e la căsuța 3 pe coarda Mi. Ai atins Fa♯, la căsuța 2 pe coarda Mi.',
    })
    expect(
      checkNoteTap(note('D4', { string: 0, fret: 7 }), { string: 1, fret: 0 }, MANDOLIN, [0, 7]),
    ).toEqual({
      correct: false,
      message: 'Ai atins tot Re, dar aici îl cânți la căsuța 7 pe coarda Sol.',
    })
    expect(checkNoteTap(note('D4'), { string: 3, fret: 1 }, MANDOLIN, [0, 6]).message).toBe(
      'Re e pe coarda Re liberă. Ai atins Fa, la căsuța 1 pe coarda Mi.',
    )
  })

  it('names the two guitar Mi strings apart', () => {
    expect(checkNoteTap(note('F2'), { string: 5, fret: 1 }, GUITAR, [0, 5]).message).toBe(
      'Fa e la căsuța 1 pe coarda Mi grav. Ai atins Fa, la căsuța 1 pe coarda Mi acut.',
    )
  })
})

describe('chord targets', () => {
  it('guitar G needs its 3 fretted dots; open strings are not tapped', () => {
    const g = chordTargetPositions(chord('G'), 'guitar')
    expect(g).toEqual([
      { string: 0, fret: 3 },
      { string: 1, fret: 2 },
      { string: 5, fret: 3 },
    ])
    const target = chord('G')
    expect(checkChordTaps(target, g, g.slice(0, 2))).toMatchObject({ correct: false })
    expect(checkChordTaps(target, g, [...g].reverse())).toEqual({ correct: true })
  })

  it('uses the positions given, which a 4-dot G may need', () => {
    const fourDots = [
      { string: 0, fret: 3 },
      { string: 1, fret: 2 },
      { string: 4, fret: 3 },
      { string: 5, fret: 3 },
    ]
    expect(chordTargetPositions(chord('G', fourDots), 'guitar')).toEqual(fourDots)
    expect(checkChordTaps(chord('G'), fourDots, fourDots.slice(0, 3)).correct).toBe(false)
  })

  it('has no dots without a shape (mandolin) unless they are given', () => {
    expect(chordTargetPositions(chord('G'), 'mandolin')).toEqual([])
  })

  it('compares taps: hits, extra dots and missed ones', () => {
    const expected = [
      { string: 0, fret: 3 },
      { string: 1, fret: 2 },
    ]
    expect(
      compareChordTaps(expected, [
        { string: 1, fret: 2 },
        { string: 2, fret: 2 },
      ]),
    ).toEqual({
      hits: [{ string: 1, fret: 2 }],
      extra: [{ string: 2, fret: 2 }],
      missed: [{ string: 0, fret: 3 }],
    })
  })

  it('gives partial credit and a message', () => {
    const g = chordTargetPositions(chord('G'), 'guitar')
    expect(checkChordTaps(chord('G'), g, g.slice(0, 2))).toEqual({
      correct: false,
      score: 2 / 3,
      message: 'La G pui 3 degete: ai nimerit 2.',
    })
    expect(checkChordTaps(chord('G'), g, [...g, { string: 2, fret: 1 }])).toEqual({
      correct: false,
      score: 2 / 3,
      message: 'La G pui 3 degete: ai nimerit 3. Punctele roșii nu fac parte din acord.',
    })
  })

  it('toggles a dot', () => {
    const one = toggleTap([], { string: 1, fret: 2 })
    expect(one).toEqual([{ string: 1, fret: 2 }])
    expect(toggleTap(one, { string: 1, fret: 2 })).toEqual([])
  })
})
