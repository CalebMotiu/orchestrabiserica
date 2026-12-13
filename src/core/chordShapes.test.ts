import { format } from './pitch'
import {
  CHORD_SHAPES,
  barreShape,
  shapeFor,
  shapesFor,
  soundingPitches,
  validateShape,
  type ChordShape,
} from './chordShapes'

const ROOTS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/** Chords the guitar curriculum names (docs/curriculum.md, E3-06). */
const REQUIRED = [
  'Em',
  'Am',
  'E',
  'A',
  'D',
  'Dm',
  'G',
  'C',
  'G7',
  'A7',
  'D7',
  'E7',
  'C7',
  'F',
  'Bm',
]

describe('library', () => {
  it.each(CHORD_SHAPES.map((s) => [`${s.symbol} (${s.variant})`, s] as const))(
    '%s is valid',
    (_label, s) => {
      expect(validateShape(s)).toEqual([])
    },
  )

  it.each(REQUIRED)('has a shape for %s', (symbol) => {
    expect(shapeFor(symbol)).toBeDefined()
  })

  it('has full and easy G, mini and full-barre F', () => {
    expect(shapeFor('G', 'open')?.frets).toEqual([3, 2, 0, 0, 0, 3])
    expect(shapeFor('G', 'easy')?.frets).toEqual(['x', 'x', 0, 0, 0, 3])
    expect(shapeFor('F', 'mini')?.barre).toEqual({ fret: 1, from: 4, to: 5 })
    expect(shapeFor('F', 'barre')?.barre).toEqual({ fret: 1, from: 0, to: 5 })
  })

  it('open chords start the diagram at the nut', () => {
    for (const s of CHORD_SHAPES) expect(s.baseFret).toBe(1)
  })

  it('sounds the right notes, low string first', () => {
    expect(soundingPitches(shapeFor('C') as ChordShape).map(format)).toEqual([
      'C3',
      'E3',
      'G3',
      'C4',
      'E4',
    ])
    expect(soundingPitches(shapeFor('Em') as ChordShape).map(format)).toEqual([
      'E2',
      'B2',
      'E3',
      'G3',
      'B3',
      'E4',
    ])
  })
})

describe('movable barre shapes', () => {
  it.each(ROOTS.flatMap((root) => [`${root}`, `${root}m`]))(
    '%s: E- and A-form are valid',
    (symbol) => {
      expect(validateShape(barreShape(symbol, 'E'))).toEqual([])
      expect(validateShape(barreShape(symbol, 'A'))).toEqual([])
    },
  )

  it('E-form G at fret 3, A-form C at fret 3', () => {
    expect(barreShape('G', 'E').frets).toEqual([3, 5, 5, 4, 3, 3])
    expect(barreShape('Cm', 'A').frets).toEqual(['x', 3, 5, 5, 4, 3])
  })

  it('a root on the open string moves up to fret 12', () => {
    expect(barreShape('E', 'E').barre?.fret).toBe(12)
    expect(barreShape('Am', 'A').barre?.fret).toBe(12)
  })

  it('sets baseFret for diagrams higher up the neck', () => {
    expect(barreShape('A', 'E').baseFret).toBe(5)
    expect(barreShape('Bm', 'A').baseFret).toBe(1) // frets 2–4 fit next to the nut
  })

  it('rejects other qualities', () => {
    expect(() => barreShape('G7', 'E')).toThrow(RangeError)
  })
})

describe('shapeFor', () => {
  it("shapeFor('C#m') returns a valid barre shape", () => {
    const s = shapeFor('C#m')
    expect(s).toBeDefined()
    expect(s?.variant).toBe('barre')
    expect(s?.frets).toEqual(['x', 4, 6, 6, 5, 4]) // A-form, lowest option
    expect(s?.baseFret).toBe(4)
    expect(validateShape(s as ChordShape)).toEqual([])
  })

  it('prefers the curriculum shape over a generated barre', () => {
    expect(shapeFor('Am')?.variant).toBe('open')
    expect(shapeFor('F')?.variant).toBe('mini')
  })

  it('accepts alias spellings', () => {
    expect(shapeFor('F♯m')?.symbol).toBe('F#m')
    expect(shapeFor('Bb')?.frets).toEqual(['x', 1, 3, 3, 3, 1])
  })

  it('lists library shapes first, then barres by fret, without duplicates', () => {
    const am = shapesFor('Am')
    expect(am.map((s) => s.barre?.fret ?? 0)).toEqual([0, 5, 12])
    const f = shapesFor('F')
    expect(f.map((s) => s.variant)).toEqual(['mini', 'barre', 'barre'])
    expect(new Set(f.map((s) => s.frets.join())).size).toBe(f.length)
  })

  it('returns undefined for chords without a shape', () => {
    expect(shapeFor('Bdim')).toBeUndefined()
    expect(shapeFor('Cmaj7')).toBeUndefined()
  })
})

describe('validateShape catches mistakes', () => {
  const base = shapeFor('C') as ChordShape

  it('a string outside the chord', () => {
    expect(
      validateShape({ ...base, frets: [x, 3, 2, 0, 1, 1], fingers: [0, 3, 2, 0, 1, 1] }),
    ).toContain('C: a string sounds a note outside the chord')
  })

  it('missing root', () => {
    const s: ChordShape = { ...base, frets: [0, x, x, 0, 0, 0], fingers: [0, 0, 0, 0, 0, 0] }
    expect(validateShape(s)).toContain('C: root missing')
  })

  it('a fretted string with no finger', () => {
    expect(validateShape({ ...base, fingers: [0, 3, 2, 0, 0, 0] })).toContain(
      'C: string 4 fretted with no finger',
    )
  })

  it('one finger on two frets', () => {
    expect(validateShape({ ...base, fingers: [0, 2, 2, 0, 1, 0] })).toContain(
      'C: finger 2 on two frets',
    )
  })

  it('a barre over a muted string', () => {
    const f = shapeFor('F', 'barre') as ChordShape
    expect(
      validateShape({ ...f, barre: { fret: 1, from: 0, to: 5 }, frets: ['x', 3, 3, 2, 1, 1] }),
    ).toContain('F: barre covers string 0 wrongly')
  })

  it('wrong number of strings', () => {
    expect(validateShape({ ...base, frets: [3, 2, 0, 1, 0] })).toEqual([
      'C: needs 6 frets and fingers',
    ])
  })
})

const x = 'x' as const
