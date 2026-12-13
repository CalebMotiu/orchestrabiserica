import { format, fromMidi, parse, toMidi } from './pitch'
import {
  firstPositionRange,
  INSTRUMENT_CONFIGS,
  isPlayable,
  pitchAt,
  positionsOf,
  preferredPosition,
  range,
  soundingToWritten,
  stringLabelRo,
  stringNameRo,
  stringNumber,
  writtenToSounding,
  type InstrumentConfig,
} from './instruments'

const { mandolin, guitar, mandola, bass } = INSTRUMENT_CONFIGS
const p = parse

describe('configs', () => {
  it.each([
    [mandolin, 'G3 D4 A4 E5', 2, 17, 0, 'Mandolină'],
    [guitar, 'E2 A2 D3 G3 B3 E4', 1, 19, 1, 'Chitară'],
    [mandola, 'C3 G3 D4 A4', 2, 17, 0, 'Mandolă'],
    [bass, 'E1 A1 D2 G2', 1, 20, 1, 'Chitară bas'],
  ])('%#: %s', (config, tuning, courses, frets, shift, name) => {
    expect(config.strings.map(format).join(' ')).toBe(tuning)
    expect(config.courses).toBe(courses)
    expect(config.frets).toBe(frets)
    expect(config.notationOctaveShift).toBe(shift)
    expect(config.nameRo).toBe(name)
  })

  it('mandolin and mandola are tuned in fifths, guitar in fourths with a major third G–B', () => {
    const gaps = (c: typeof guitar) =>
      c.strings.slice(1).map((s, i) => toMidi(s) - toMidi(c.strings[i] ?? s))
    expect(gaps(mandolin)).toEqual([7, 7, 7])
    expect(gaps(mandola)).toEqual([7, 7, 7])
    expect(gaps(guitar)).toEqual([5, 5, 5, 4, 5])
    expect(gaps(bass)).toEqual([5, 5, 5])
  })

  it('names strings in Romanian and numbers them from the top', () => {
    expect(mandolin.strings.map((_, i) => stringNameRo(i, mandolin))).toEqual([
      'Sol',
      'Re',
      'La',
      'Mi',
    ])
    expect(guitar.strings.map((_, i) => stringNameRo(i, guitar))).toEqual([
      'Mi',
      'La',
      'Re',
      'Sol',
      'Si',
      'Mi',
    ])
    expect(stringNumber(0, guitar)).toBe(6)
    expect(stringNumber(5, guitar)).toBe(1)
    expect(stringNumber(3, mandolin)).toBe(1)
  })
})

describe('pitchAt', () => {
  it.each([
    [mandolin, 0, 0, 'G3'],
    [mandolin, 0, 7, 'D4'],
    [mandolin, 1, 2, 'E4'],
    [mandolin, 2, 3, 'C5'],
    [mandolin, 3, 17, 'A6'],
    [guitar, 0, 0, 'E2'],
    [guitar, 0, 5, 'A2'],
    [guitar, 3, 4, 'B3'],
    [guitar, 4, 1, 'C4'],
    [guitar, 5, 12, 'E5'],
    [guitar, 1, 1, 'A#2'],
    [bass, 0, 3, 'G1'],
    [mandola, 0, 2, 'D3'],
  ])('%#: string %d fret %d', (config, string, fret, expected) => {
    expect(format(pitchAt(string, fret, config))).toBe(expected)
  })

  it('can spell with flats', () => {
    expect(format(pitchAt(1, 1, guitar, false))).toBe('Bb2')
  })

  it.each([
    [-1, 0],
    [6, 0],
    [0, -1],
    [0, 20],
    [0, 1.5],
  ])('rejects string %d fret %d on guitar', (string, fret) => {
    expect(() => pitchAt(string, fret, guitar)).toThrow(RangeError)
  })
})

describe('positionsOf', () => {
  it('mandolin Re4 → open Re string, or Sol string fret 7', () => {
    expect(positionsOf(p('D4'), mandolin)).toEqual([
      { string: 1, fret: 0 },
      { string: 0, fret: 7 },
    ])
    expect(stringNameRo(1, mandolin)).toBe('Re')
    expect(stringNameRo(0, mandolin)).toBe('Sol')
  })

  it('guitar E4 appears on five strings (A string fret 19 included)', () => {
    expect(positionsOf(p('E4'), guitar)).toEqual([
      { string: 5, fret: 0 },
      { string: 4, fret: 5 },
      { string: 3, fret: 9 },
      { string: 2, fret: 14 },
      { string: 1, fret: 19 },
    ])
  })

  it('respects maxFret', () => {
    expect(positionsOf(p('E4'), guitar, 5)).toEqual([
      { string: 5, fret: 0 },
      { string: 4, fret: 5 },
    ])
    expect(positionsOf(p('D4'), mandolin, 4)).toEqual([{ string: 1, fret: 0 }])
  })

  it('treats enharmonic spellings the same', () => {
    expect(positionsOf(p('Gb4'), mandolin)).toEqual(positionsOf(p('F#4'), mandolin))
  })

  it('every position maps back to the same pitch', () => {
    for (const config of [mandolin, guitar, mandola, bass]) {
      for (let midi = 20; midi <= 100; midi++) {
        for (const pos of positionsOf(fromMidi(midi), config)) {
          expect(toMidi(pitchAt(pos.string, pos.fret, config))).toBe(midi)
        }
      }
    }
  })

  it('out-of-range notes have no positions', () => {
    expect(positionsOf(p('F3'), mandolin)).toEqual([])
    expect(positionsOf(p('D2'), guitar)).toEqual([])
    expect(isPlayable(p('F3'), mandolin)).toBe(false)
    expect(isPlayable(p('G3'), mandolin)).toBe(true)
  })
})

describe('preferredPosition (first position)', () => {
  it.each([
    [mandolin, 'D4', 1, 0], // open D, not G string fret 7
    [mandolin, 'A4', 2, 0],
    [mandolin, 'E5', 3, 0],
    [mandolin, 'B3', 0, 4],
    [mandolin, 'C5', 2, 3],
    [mandolin, 'G5', 3, 3],
    [guitar, 'B3', 4, 0], // open B, not G string fret 4
    [guitar, 'C4', 4, 1],
    [guitar, 'A2', 1, 0],
    [guitar, 'G#3', 3, 1],
  ])('%#: %s → string %d fret %d', (config, pitch, string, fret) => {
    expect(preferredPosition(p(pitch), config)).toEqual({ string, fret })
  })

  it('is undefined when the note cannot be played', () => {
    expect(preferredPosition(p('C2'), mandolin)).toBeUndefined()
  })
})

describe('written vs sounding', () => {
  it('guitar written Do5 sounds C4 → Si string fret 1', () => {
    const sounding = writtenToSounding(p('C5'), guitar)
    expect(sounding).toEqual(p('C4'))
    expect(preferredPosition(sounding, guitar)).toEqual({ string: 4, fret: 1 })
    expect(stringNameRo(4, guitar)).toBe('Si')
  })

  it('guitar low E sounds E2 but is written E3', () => {
    expect(soundingToWritten(pitchAt(0, 0, guitar), guitar)).toEqual(p('E3'))
  })

  it('mandolin is written as it sounds', () => {
    expect(writtenToSounding(p('A4'), mandolin)).toEqual(p('A4'))
    expect(soundingToWritten(p('A4'), mandolin)).toEqual(p('A4'))
  })

  it('bass is written an octave higher', () => {
    expect(writtenToSounding(p('E2'), bass)).toEqual(p('E1'))
  })

  it('written and sounding conversions are inverses', () => {
    for (const config of [mandolin, guitar, mandola, bass]) {
      expect(writtenToSounding(soundingToWritten(p('F#3'), config), config)).toEqual(p('F#3'))
    }
  })

  it('keeps the spelling', () => {
    expect(writtenToSounding(p('Bb4'), guitar)).toEqual(p('Bb3'))
  })
})

describe('range', () => {
  it.each([
    [mandolin, 'G3', 'A6'],
    [guitar, 'E2', 'B5'],
    [mandola, 'C3', 'D6'],
    [bass, 'E1', 'D#4'],
  ])('%#: %s – %s', (config, low, high) => {
    const r = range(config)
    expect(format(r.lowest)).toBe(low)
    expect(format(r.highest)).toBe(high)
  })
})

describe('first position', () => {
  const chromaticRun = (config: InstrumentConfig) => {
    const [from, to] = firstPositionRange(config)
    const midis = config.strings.flatMap((_, s) =>
      Array.from({ length: to - from + 1 }, (_, f) => toMidi(pitchAt(s, from + f, config))),
    )
    return [...new Set(midis)].sort((a, b) => a - b)
  }

  it('is frets 0–6 on mandolin and 0–5 on guitar', () => {
    expect(firstPositionRange(INSTRUMENT_CONFIGS.mandolin)).toEqual([0, 6])
    expect(firstPositionRange(INSTRUMENT_CONFIGS.guitar)).toEqual([0, 5])
  })

  it('includes Sol♯ on the mandolin Re string and Re♯ on the La string (fret 6)', () => {
    const mandolin = INSTRUMENT_CONFIGS.mandolin
    expect(format(pitchAt(1, 6, mandolin))).toBe('G#4')
    expect(format(pitchAt(2, 6, mandolin))).toBe('D#5')
    expect(format(pitchAt(0, 6, mandolin))).toBe('C#4')
  })

  it.each(Object.values(INSTRUMENT_CONFIGS))(
    'covers every semitone without gaps from the lowest open string ($id)',
    (config) => {
      const run = chromaticRun(config)
      const first = run[0] ?? 0
      expect(run).toEqual(run.map((_, i) => first + i))
      // Every string reaches the fret just below the next string's open note.
      config.strings.slice(1).forEach((open, i) => {
        const below = config.strings[i]
        if (below)
          expect(config.firstPositionFrets).toBeGreaterThanOrEqual(toMidi(open) - toMidi(below) - 1)
      })
    },
  )
})

describe('stringLabelRo', () => {
  it('tells the two guitar Mi strings apart', () => {
    const g = INSTRUMENT_CONFIGS.guitar
    expect(g.strings.map((_, i) => stringLabelRo(i, g))).toEqual([
      'Mi grav',
      'La',
      'Re',
      'Sol',
      'Si',
      'Mi acut',
    ])
  })

  it('keeps plain names when they are unique (mandolin)', () => {
    const m = INSTRUMENT_CONFIGS.mandolin
    expect(m.strings.map((_, i) => stringLabelRo(i, m))).toEqual(['Sol', 'Re', 'La', 'Mi'])
  })
})
