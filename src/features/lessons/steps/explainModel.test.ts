import { parseChordSymbol } from '@/core/chords'
import { getInstrumentConfig } from '@/core/instruments'
import { format } from '@/core/pitch'
import {
  boardRange,
  chordShapeOf,
  chordSound,
  isFretted,
  noteRun,
  positionPitches,
} from './explainModel'

const mandolin = getInstrumentConfig('mandolin')
const names = (pitches: { step: string; alter: number; octave: number }[]) =>
  pitches.map((p) => format(p as Parameters<typeof format>[0]))

describe('explanation helpers', () => {
  it('M11: frets 0, 2, 3, 5 on the La string are La, Si, Do, Re', () => {
    const run = [0, 2, 3, 5].map((fret) => ({ string: 2, fret }))
    expect(names(positionPitches(run, mandolin))).toEqual(['A4', 'B4', 'C5', 'D5'])
  })

  it('turns pitches into a run of quarter notes', () => {
    const events = noteRun(positionPitches([{ string: 3, fret: 0 }], mandolin))
    expect(events).toEqual([
      {
        kind: 'note',
        pitches: [{ step: 'E', alter: 0, octave: 5 }],
        duration: { value: 'q', dots: 0 },
      },
    ])
  })

  it('uses the guitar shape for guitar chords', () => {
    const g = parseChordSymbol('G')
    expect(chordShapeOf(g, 'guitar')?.symbol).toBe('G')
    expect(names(chordSound(g, 'guitar'))).toEqual(['G2', 'B2', 'D3', 'G3', 'B3', 'G4'])
  })

  it('E9: a variant picks the easy G or the barre F', () => {
    const g = parseChordSymbol('G')
    expect(chordShapeOf(g, 'guitar')?.variant).toBe('open')
    expect(chordShapeOf(g, 'guitar', 'easy')?.variant).toBe('easy')
    expect(chordShapeOf(parseChordSymbol('F'), 'guitar', 'barre')?.variant).toBe('barre')
  })

  it('stacks chord tones upwards when there is no shape', () => {
    expect(chordShapeOf(parseChordSymbol('G'), 'mandolin')).toBeUndefined()
    expect(names(chordSound(parseChordSymbol('G'), 'mandolin'))).toEqual(['G4', 'B4', 'D5'])
    expect(names(chordSound(parseChordSymbol('D7'), 'mandolin'))).toEqual(['D4', 'F#4', 'A4', 'C5'])
  })

  it('shows first position, widened to fit the dots', () => {
    expect(boardRange(mandolin, [{ string: 2, fret: 5 }])).toEqual([0, 6])
    expect(boardRange(mandolin, [{ string: 2, fret: 9 }])).toEqual([0, 9])
    expect(boardRange(mandolin, [], [3, 8])).toEqual([3, 8])
  })

  it('knows which instruments have a fretboard', () => {
    expect(isFretted('mandolin')).toBe(true)
    expect(isFretted('piano')).toBe(false)
  })
})
