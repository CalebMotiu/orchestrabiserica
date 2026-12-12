import { nameLetter } from './pitch'
import { parseKey, type PitchClass } from './scales'
import {
  chordNameRo,
  chordTones,
  diatonicChords,
  diatonicSeventhChords,
  displayChordSymbol,
  formatChordSymbol,
  parseChordSymbol,
  romanNumeral,
  transposeChord,
  transposeProgression,
} from './chords'

const c = parseChordSymbol
const k = parseKey
const tones = (pcs: readonly PitchClass[]) =>
  pcs.map((pc) => nameLetter({ ...pc, octave: 4 })).join(' ')

/** Every chord symbol used in the guitar curriculum (docs/curriculum.md) plus the diatonic vii° chords. */
const CURRICULUM_CHORDS = [
  'Em',
  'Am',
  'D',
  'G',
  'C',
  'E',
  'A',
  'Dm',
  'F',
  'Bm',
  'B',
  'Bb',
  'G7',
  'A7',
  'D7',
  'E7',
  'C7',
  'B7',
  'F#m',
  'F#m7',
  'C#m',
  'G#m',
  'Cmaj7',
  'Fmaj7',
  'Dm7',
  'Em7',
  'Am7',
  'Bdim',
  'F#dim',
  'C#dim',
  'G#dim',
  'D#dim',
  'Edim',
]

describe('parse / format chord symbols', () => {
  it.each(CURRICULUM_CHORDS)('round-trips %s', (symbol) => {
    expect(formatChordSymbol(parseChordSymbol(symbol))).toBe(symbol)
  })

  it('parses roots and qualities', () => {
    expect(c('F#m7')).toEqual({ root: { step: 'F', alter: 1 }, quality: 'm7' })
    expect(c('Bb')).toEqual({ root: { step: 'B', alter: -1 }, quality: 'maj' })
    expect(c('G7')).toEqual({ root: { step: 'G', alter: 0 }, quality: '7' })
  })

  it.each([
    ['B°', 'Bdim'],
    ['CM7', 'Cmaj7'],
    ['CΔ7', 'Cmaj7'],
    ['Amin', 'Am'],
    ['Amin7', 'Am7'],
    ['F♯m', 'F#m'],
    ['B♭', 'Bb'],
  ])('accepts alias %s → %s', (alias, canonical) => {
    expect(formatChordSymbol(c(alias))).toBe(canonical)
  })

  it.each(['', 'H', 'c', 'Csus4', 'C9', 'Xm', 'Am/E'])('rejects "%s"', (text) => {
    expect(() => c(text)).toThrow(SyntaxError)
  })

  it('displays real accidentals', () => {
    expect(displayChordSymbol(c('F#m7'))).toBe('F♯m7')
    expect(displayChordSymbol(c('Bb'))).toBe('B♭')
    expect(displayChordSymbol(c('Bdim'))).toBe('Bdim')
  })

  it('has Romanian names', () => {
    expect(chordNameRo(c('C'))).toBe('Do major')
    expect(chordNameRo(c('Am'))).toBe('La minor')
    expect(chordNameRo(c('G7'))).toBe('Sol cu septimă')
    expect(chordNameRo(c('Bdim'))).toBe('Si micșorat')
    expect(chordNameRo(c('F#m7'))).toBe('Fa♯ minor cu septimă')
  })
})

describe('chordTones', () => {
  it.each([
    ['C', 'C E G'],
    ['Am', 'A C E'],
    ['Em', 'E G B'],
    ['D', 'D F# A'],
    ['E', 'E G# B'],
    ['F', 'F A C'],
    ['Bb', 'Bb D F'],
    ['Bm', 'B D F#'],
    ['F#m', 'F# A C#'],
    ['C#m', 'C# E G#'],
    ['G7', 'G B D F'],
    ['D7', 'D F# A C'],
    ['E7', 'E G# B D'],
    ['A7', 'A C# E G'],
    ['C7', 'C E G Bb'],
    ['Cmaj7', 'C E G B'],
    ['F#m7', 'F# A C# E'],
    ['Bdim', 'B D F'],
    ['F#dim', 'F# A C'],
  ])('%s = %s', (symbol, expected) => {
    expect(tones(chordTones(c(symbol)))).toBe(expected)
  })
})

describe('diatonicChords (major keys)', () => {
  it.each([
    ['C', 'C Dm Em F G Am Bdim'],
    ['G', 'G Am Bm C D Em F#dim'],
    ['D', 'D Em F#m G A Bm C#dim'],
    ['A', 'A Bm C#m D E F#m G#dim'],
    ['E', 'E F#m G#m A B C#m D#dim'],
    ['F', 'F Gm Am Bb C Dm Edim'],
  ])('%s major: %s', (key, expected) => {
    expect(
      diatonicChords(k(key))
        .map((d) => d.symbol)
        .join(' '),
    ).toBe(expected)
  })

  it('numbers them I ii iii IV V vi vii°', () => {
    for (const key of ['C', 'G', 'D', 'A', 'E', 'F']) {
      expect(diatonicChords(k(key)).map((d) => d.roman)).toEqual([
        'I',
        'ii',
        'iii',
        'IV',
        'V',
        'vi',
        'vii°',
      ])
    }
  })

  it('works in natural minor: i ii° III iv v VI VII', () => {
    const am = diatonicChords(k('Am'))
    expect(am.map((d) => d.symbol).join(' ')).toBe('Am Bdim C Dm Em F G')
    expect(am.map((d) => d.roman).join(' ')).toBe('i ii° III iv v VI VII')
  })

  it('seventh chords in C', () => {
    const sevenths = diatonicSeventhChords(k('C'))
    expect(sevenths.map((d) => d.symbol).join(' ')).toBe('Cmaj7 Dm7 Em7 Fmaj7 G7 Am7')
    expect(sevenths.map((d) => d.roman).join(' ')).toBe('Imaj7 ii7 iii7 IVmaj7 V7 vi7')
  })
})

describe('romanNumeral', () => {
  it.each([
    ['C', 'C', 'I'],
    ['F', 'C', 'IV'],
    ['G7', 'C', 'V7'],
    ['Am', 'C', 'vi'],
    ['Bdim', 'C', 'vii°'],
    ['Dm7', 'C', 'ii7'],
    ['D', 'G', 'V'],
    ['Em', 'G', 'vi'],
    ['F#m', 'D', 'iii'],
    ['Bb', 'F', 'IV'],
    ['A7', 'D', 'V7'],
    ['D7', 'C', 'II7'], // secondary dominant: root is in the key, quality is not
    ['E', 'Am', 'V'],
  ])('%s in %s = %s', (chord, key, roman) => {
    expect(romanNumeral(c(chord), k(key))).toBe(roman)
  })

  it('returns null when the root is not in the key', () => {
    expect(romanNumeral(c('Bb'), k('C'))).toBeNull()
    expect(romanNumeral(c('F'), k('D'))).toBeNull()
  })
})

describe('transposition', () => {
  it('I–IV–V–I in C becomes G–C–D–G in G', () => {
    expect(transposeProgression(['C', 'F', 'G', 'C'], k('C'), k('G'))).toEqual(['G', 'C', 'D', 'G'])
  })

  it.each([
    [['C', 'Am', 'F', 'G7'], 'C', 'D', ['D', 'Bm', 'G', 'A7']],
    [['G', 'Em', 'C', 'D'], 'G', 'F', ['F', 'Dm', 'Bb', 'C']],
    [['D', 'G', 'A7', 'D'], 'D', 'E', ['E', 'A', 'B7', 'E']],
    [['C', 'E7', 'Am'], 'C', 'G', ['G', 'B7', 'Em']], // chromatic chord keeps its role
    [['Am', 'Dm', 'E7', 'Am'], 'Am', 'Em', ['Em', 'Am', 'B7', 'Em']],
    [['G', 'C', 'D'], 'G', 'C', ['C', 'F', 'G']], // downwards works the same
    [['F', 'Bb', 'C7'], 'F', 'Eb', ['Eb', 'Ab', 'Bb7']],
  ])('%j in %s → %s = %j', (chords, from, to, expected) => {
    expect(transposeProgression(chords, k(from), k(to))).toEqual(expected)
  })

  it('keeps the Roman numeral of every diatonic chord', () => {
    const from = k('C')
    for (const toName of ['G', 'D', 'A', 'E', 'F', 'Bb', 'Eb']) {
      const to = k(toName)
      for (const d of diatonicChords(from)) {
        expect(romanNumeral(transposeChord(d.chord, from, to), to)).toBe(d.roman)
      }
    }
  })

  it('transposing to the same key changes nothing', () => {
    expect(transposeProgression(['C', 'F#m7', 'Bb'], k('C'), k('C'))).toEqual(['C', 'F#m7', 'Bb'])
  })
})
