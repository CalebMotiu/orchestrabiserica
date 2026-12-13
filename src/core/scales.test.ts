import { nameLetter, nameRo, parse, toMidi, type Pitch } from './pitch'
import {
  INTERVALS,
  INTERVAL_NAMES,
  SEMITONE,
  TONE,
  addInterval,
  buildScale,
  degreeOf,
  formatKey,
  intervalBetween,
  intervalNameRo,
  keyFifths,
  keyNameRo,
  keySignature,
  parseKey,
  scaleOfKey,
  stepPattern,
  type PitchClass,
} from './scales'

const p = parse
const letters = (pitches: readonly Pitch[]) => pitches.map(nameLetter).join(' ')
const sig = (pcs: readonly PitchClass[]) =>
  pcs.map((pc) => nameLetter({ ...pc, octave: 4 })).join(' ')

describe('intervals', () => {
  it('semitone and tone', () => {
    expect(INTERVALS[SEMITONE].semitones).toBe(1)
    expect(INTERVALS[TONE].semitones).toBe(2)
    expect(intervalNameRo(SEMITONE)).toBe('secundă mică')
  })

  it.each([
    ['C4', 'P1', 'C4'],
    ['C4', 'm2', 'Db4'],
    ['C4', 'M2', 'D4'],
    ['C4', 'm3', 'Eb4'],
    ['C4', 'M3', 'E4'],
    ['C4', 'P4', 'F4'],
    ['C4', 'A4', 'F#4'],
    ['C4', 'd5', 'Gb4'],
    ['C4', 'P5', 'G4'],
    ['C4', 'm6', 'Ab4'],
    ['C4', 'M6', 'A4'],
    ['C4', 'm7', 'Bb4'],
    ['C4', 'M7', 'B4'],
    ['C4', 'P8', 'C5'],
    ['E4', 'm2', 'F4'], // not E#4
    ['B3', 'm2', 'C4'], // crosses octave
    ['B4', 'M2', 'C#5'],
    ['F#4', 'M3', 'A#4'],
    ['Bb3', 'P4', 'Eb4'],
    ['A4', 'P5', 'E5'],
    ['Eb4', 'M3', 'G4'],
  ])('%s + %s = %s', (from, interval, to) => {
    expect(addInterval(p(from), interval as keyof typeof INTERVALS)).toEqual(p(to))
  })

  it('throws when the result would need a triple accidental', () => {
    expect(() => addInterval(p('Cbb4'), 'm2')).toThrow(RangeError)
  })

  it('intervalBetween is the inverse of addInterval for every named interval', () => {
    for (const base of ['C4', 'D4', 'F#3', 'Bb4', 'E5']) {
      for (const name of INTERVAL_NAMES) {
        expect(intervalBetween(p(base), addInterval(p(base), name))).toBe(name)
      }
    }
  })

  it('intervalBetween distinguishes enharmonic intervals by spelling', () => {
    expect(intervalBetween(p('C4'), p('F#4'))).toBe('A4')
    expect(intervalBetween(p('C4'), p('Gb4'))).toBe('d5')
    expect(intervalBetween(p('C4'), p('D#4'))).toBeNull() // augmented second: not named
    expect(intervalBetween(p('C4'), p('D5'))).toBeNull() // beyond the octave
  })

  it('has Romanian names', () => {
    expect(intervalNameRo('M3')).toBe('terță mare')
    expect(intervalNameRo('P5')).toBe('cvintă perfectă')
    expect(intervalNameRo('P8')).toBe('octavă perfectă')
  })
})

describe('buildScale — major', () => {
  it.each([
    ['C4', 'C D E F G A B C'],
    ['G3', 'G A B C D E F# G'],
    ['D4', 'D E F# G A B C# D'],
    ['A3', 'A B C# D E F# G# A'],
    ['E4', 'E F# G# A B C# D# E'],
    ['F4', 'F G A Bb C D E F'],
    ['Bb3', 'Bb C D Eb F G A Bb'],
    ['Eb4', 'Eb F G Ab Bb C D Eb'],
    ['Ab3', 'Ab Bb C Db Eb F G Ab'],
  ])('%s major = %s', (tonic, expected) => {
    expect(letters(buildScale(p(tonic), 'major'))).toBe(expected)
  })

  it('climbs in octave and ends on the tonic an octave up', () => {
    const scale = buildScale(p('G3'), 'major')
    expect(scale).toHaveLength(8)
    expect(toMidi(scale[7] as Pitch) - toMidi(scale[0] as Pitch)).toBe(12)
    expect(scale[3]).toEqual(p('C4'))
  })

  it('uses each letter exactly once', () => {
    for (const tonic of ['C4', 'G4', 'D4', 'A4', 'E4', 'F4', 'Bb4', 'Eb4']) {
      const steps = buildScale(p(tonic), 'major')
        .slice(0, 7)
        .map((x) => x.step)
      expect(new Set(steps).size).toBe(7)
    }
  })

  it('follows T-T-S-T-T-T-S', () => {
    for (const tonic of ['C4', 'G4', 'D4', 'A4', 'E4', 'F4', 'Bb4', 'Eb4']) {
      expect(stepPattern(buildScale(p(tonic), 'major')).join('-')).toBe('T-T-S-T-T-T-S')
    }
  })

  it('reads in solfège', () => {
    expect(buildScale(p('F4'), 'major').map(nameRo).join(' ')).toBe('Fa Sol La Si♭ Do Re Mi Fa')
  })
})

describe('buildScale — natural minor', () => {
  it.each([
    ['A3', 'A B C D E F G A'],
    ['E4', 'E F# G A B C D E'],
    ['D4', 'D E F G A Bb C D'],
    ['B3', 'B C# D E F# G A B'],
    ['G3', 'G A Bb C D Eb F G'],
  ])('%s minor = %s', (tonic, expected) => {
    expect(letters(buildScale(p(tonic), 'minor'))).toBe(expected)
  })

  it('follows T-S-T-T-S-T-T', () => {
    expect(stepPattern(buildScale(p('A4'), 'minor')).join('-')).toBe('T-S-T-T-S-T-T')
  })
})

describe('stepPattern', () => {
  it('rejects steps that are not tones or semitones', () => {
    expect(() => stepPattern([p('C4'), p('E4')])).toThrow(RangeError)
  })
})

describe('keys', () => {
  it.each(['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'Am', 'F#m', 'C#m'])(
    'parse/format round-trips %s',
    (text) => {
      expect(formatKey(parseKey(text))).toBe(text)
    },
  )

  it.each(['', 'H', 'c', 'Cmaj', 'C##', 'Bbb'])('rejects "%s"', (text) => {
    expect(() => parseKey(text)).toThrow(SyntaxError)
  })

  it('Romanian key names', () => {
    expect(keyNameRo(parseKey('C'))).toBe('Do major')
    expect(keyNameRo(parseKey('Bb'))).toBe('Si♭ major')
    expect(keyNameRo(parseKey('Am'))).toBe('La minor')
    expect(keyNameRo(parseKey('F#m'))).toBe('Fa♯ minor')
  })
})

describe('key signatures (4 sharps to 4 flats)', () => {
  it.each([
    ['E', 4, 'F# C# G# D#'],
    ['A', 3, 'F# C# G#'],
    ['D', 2, 'F# C#'],
    ['G', 1, 'F#'],
    ['C', 0, ''],
    ['F', -1, 'Bb'],
    ['Bb', -2, 'Bb Eb'],
    ['Eb', -3, 'Bb Eb Ab'],
    ['Ab', -4, 'Bb Eb Ab Db'],
    ['C#m', 4, 'F# C# G# D#'],
    ['F#m', 3, 'F# C# G#'],
    ['Bm', 2, 'F# C#'],
    ['Em', 1, 'F#'],
    ['Am', 0, ''],
    ['Dm', -1, 'Bb'],
    ['Gm', -2, 'Bb Eb'],
    ['Cm', -3, 'Bb Eb Ab'],
    ['Fm', -4, 'Bb Eb Ab Db'],
  ])('%s: %d → %s', (key, fifths, expected) => {
    expect(keyFifths(parseKey(key))).toBe(fifths)
    expect(sig(keySignature(parseKey(key)))).toBe(expected)
  })

  it('every key signature lists exactly the altered notes of its scale', () => {
    for (const key of ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'Am', 'Em', 'Dm', 'Gm']) {
      const k = parseKey(key)
      const altered = scaleOfKey(k)
        .slice(0, 7)
        .filter((x) => x.alter !== 0)
        .map((x) => nameLetter(x))
        .sort()
      const signature = keySignature(k)
        .map((pc) => nameLetter({ ...pc, octave: 4 }))
        .sort()
      expect(altered).toEqual(signature)
    }
  })

  it('extends to 7 and rejects keys beyond', () => {
    expect(keyFifths(parseKey('C#'))).toBe(7)
    expect(keyFifths(parseKey('Cb'))).toBe(-7)
    expect(() => keyFifths(parseKey('G#'))).toThrow(RangeError)
  })
})

describe('degreeOf', () => {
  it.each([
    ['C4', 'C', 1],
    ['G5', 'C', 5],
    ['B3', 'C', 7],
    ['F#4', 'D', 3],
    ['C#5', 'D', 7],
    ['Bb4', 'F', 4],
    ['Eb4', 'Bb', 4],
    ['D4', 'G', 5],
    ['C4', 'Am', 3],
    ['G4', 'Em', 3],
  ])('%s in %s = %d', (pitch, key, degree) => {
    expect(degreeOf(p(pitch), parseKey(key))).toBe(degree)
  })

  it('returns null for notes outside the key, by spelling', () => {
    expect(degreeOf(p('F4'), parseKey('D'))).toBeNull()
    expect(degreeOf(p('Gb4'), parseKey('D'))).toBeNull() // enharmonic of F#, but misspelled
    expect(degreeOf(p('A#4'), parseKey('F'))).toBeNull() // F major has Bb, not A#
  })
})
