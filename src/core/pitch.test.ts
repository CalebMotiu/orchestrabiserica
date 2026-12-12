import {
  format,
  fromFrequency,
  fromMidi,
  isEnharmonic,
  nameLetter,
  nameRo,
  parse,
  samePitch,
  toFrequency,
  toMidi,
  transpose,
  type Pitch,
} from './pitch'

const p = parse

describe('parse / format', () => {
  it.each([
    ['C4', { step: 'C', alter: 0, octave: 4 }],
    ['F#4', { step: 'F', alter: 1, octave: 4 }],
    ['Bb3', { step: 'B', alter: -1, octave: 3 }],
    ['C##5', { step: 'C', alter: 2, octave: 5 }],
    ['Ebb2', { step: 'E', alter: -2, octave: 2 }],
    ['g3', { step: 'G', alter: 0, octave: 3 }],
    ['F♯4', { step: 'F', alter: 1, octave: 4 }],
    ['B♭3', { step: 'B', alter: -1, octave: 3 }],
    ['A0', { step: 'A', alter: 0, octave: 0 }],
    ['C-1', { step: 'C', alter: 0, octave: -1 }],
  ])('parse(%s)', (text, expected) => {
    expect(parse(text)).toEqual(expected)
  })

  it.each(['', 'H4', 'C', 'F#', '4', 'C#b4', 'C###4', 'Do4'])('rejects "%s"', (text) => {
    expect(() => parse(text)).toThrow(SyntaxError)
  })

  it.each(['C4', 'F#4', 'Bb3', 'C##5', 'Ebb2', 'A0'])('format(parse(%s)) round-trips', (text) => {
    expect(format(parse(text))).toBe(text)
  })
})

describe('toMidi', () => {
  it.each([
    ['C4', 60],
    ['A4', 69],
    ['C-1', 0],
    ['G9', 127],
    ['E2', 40], // guitar low E
    ['G3', 55], // mandolin low G
    ['E5', 76], // mandolin high E
  ])('%s → %d', (text, midi) => {
    expect(toMidi(p(text))).toBe(midi)
  })

  it('handles octave boundaries: B#3 = C4 and Cb4 = B3', () => {
    expect(toMidi(p('B#3'))).toBe(60)
    expect(toMidi(p('Cb4'))).toBe(59)
    expect(toMidi(p('B3')) + 1).toBe(toMidi(p('C4')))
  })
})

describe('fromMidi', () => {
  it('spells with sharps by default and flats on request', () => {
    expect(fromMidi(66)).toEqual(p('F#4'))
    expect(fromMidi(66, false)).toEqual(p('Gb4'))
    expect(fromMidi(70, false)).toEqual(p('Bb4'))
  })

  it('crosses octave boundaries correctly (Si3 → Do4)', () => {
    expect(fromMidi(59)).toEqual(p('B3'))
    expect(fromMidi(60)).toEqual(p('C4'))
    expect(fromMidi(0)).toEqual(p('C-1'))
  })

  it('round-trips every MIDI number 0–127', () => {
    for (let m = 0; m <= 127; m++) {
      expect(toMidi(fromMidi(m, true))).toBe(m)
      expect(toMidi(fromMidi(m, false))).toBe(m)
    }
  })

  it('rejects non-integers', () => {
    expect(() => fromMidi(60.5)).toThrow(RangeError)
  })
})

describe('frequency', () => {
  it.each([
    ['A4', 440],
    ['A3', 220],
    ['A5', 880],
    ['C4', 261.6256],
    ['E2', 82.4069],
    ['G3', 195.9977],
  ])('toFrequency(%s) ≈ %d Hz', (text, hz) => {
    expect(toFrequency(p(text))).toBeCloseTo(hz, 3)
  })

  it('fromFrequency finds the nearest pitch and cents offset', () => {
    expect(fromFrequency(440)).toEqual({ pitch: p('A4'), cents: 0 })
    const sharp = fromFrequency(445) // ~ +19.6 cents
    expect(sharp.pitch).toEqual(p('A4'))
    expect(sharp.cents).toBeCloseTo(19.56, 1)
    const flat = fromFrequency(435)
    expect(flat.pitch).toEqual(p('A4'))
    expect(flat.cents).toBeLessThan(0)
  })

  it('fromFrequency respects flat spelling', () => {
    expect(fromFrequency(466.16, false).pitch).toEqual(p('Bb4'))
  })

  it('round-trips frequency within 1 cent for every MIDI 21–108', () => {
    for (let m = 21; m <= 108; m++) {
      const { pitch, cents } = fromFrequency(toFrequency(fromMidi(m)))
      expect(toMidi(pitch)).toBe(m)
      expect(Math.abs(cents)).toBeLessThan(1)
    }
  })

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])('fromFrequency(%s) throws', (hz) => {
    expect(() => fromFrequency(hz)).toThrow(RangeError)
  })
})

describe('enharmonics', () => {
  it.each([
    ['F#4', 'Gb4'],
    ['C#4', 'Db4'],
    ['B#3', 'C4'],
    ['E#4', 'F4'],
    ['Cb4', 'B3'],
    ['G##4', 'A4'],
    ['Bbb3', 'A3'],
  ])('%s = %s', (a, b) => {
    expect(isEnharmonic(p(a), p(b))).toBe(true)
  })

  it('Fa♯ and Sol♭ are enharmonic but spelled differently', () => {
    const fa = p('F#4')
    const sol = p('Gb4')
    expect(isEnharmonic(fa, sol)).toBe(true)
    expect(samePitch(fa, sol)).toBe(false)
    expect(nameRo(fa)).toBe('Fa♯')
    expect(nameRo(sol)).toBe('Sol♭')
  })

  it('same letter in different octaves is not enharmonic', () => {
    expect(isEnharmonic(p('C4'), p('C5'))).toBe(false)
  })
})

describe('transpose', () => {
  it.each([
    ['C4', 2, 'D4'],
    ['B3', 1, 'C4'],
    ['C4', -1, 'B3'],
    ['C4', 12, 'C5'],
    ['E4', 1, 'F4'],
    ['F4', 1, 'F#4'],
    ['Bb3', 2, 'C4'],
    ['Bb3', 1, 'B3'],
    ['Eb4', 1, 'E4'],
    ['Ab4', 1, 'A4'],
    ['Db4', 1, 'D4'],
    ['Gb4', -1, 'F4'],
    ['Eb4', 3, 'Gb4'], // flat input keeps flat spelling
  ])('%s + %d → %s', (from, n, to) => {
    expect(transpose(p(from), n)).toEqual(p(to))
  })

  it('accepts an explicit spelling preference', () => {
    expect(transpose(p('C4'), 1, false)).toEqual(p('Db4'))
    expect(transpose(p('Bb3'), 4, true)).toEqual(p('D4'))
  })
})

describe('names', () => {
  it.each<[string, string, string]>([
    ['C4', 'Do', 'C'],
    ['D4', 'Re', 'D'],
    ['E4', 'Mi', 'E'],
    ['F4', 'Fa', 'F'],
    ['G4', 'Sol', 'G'],
    ['A4', 'La', 'A'],
    ['B4', 'Si', 'B'],
    ['F#4', 'Fa♯', 'F#'],
    ['Bb3', 'Si♭', 'Bb'],
    ['C##4', 'Do𝄪', 'C##'],
    ['Ebb4', 'Mi𝄫', 'Ebb'],
  ])('%s → %s / %s', (text, solfege, letter) => {
    const pitch: Pitch = p(text)
    expect(nameRo(pitch)).toBe(solfege)
    expect(nameLetter(pitch)).toBe(letter)
  })
})
