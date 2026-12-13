import { describe, expect, it } from 'vitest'
import { shapeFor } from '@/core/chordShapes'
import { parse } from '@/core/pitch'
import {
  chordOnFretboard,
  displayLetter,
  needsVariantLabel,
  PICKER_GROUPS,
  PICKER_SHAPES,
} from './explore'

describe('explore helpers', () => {
  it('writes letter names with real accidentals and no octave', () => {
    expect(displayLetter(parse('F#4'))).toBe('F♯')
    expect(displayLetter(parse('Bb3'))).toBe('B♭')
    expect(displayLetter(parse('C5'))).toBe('C')
  })

  it('draws a chord shape on the fretboard: fingers, open and muted strings', () => {
    const c = shapeFor('C')
    if (!c) throw new Error('no C shape')
    const { markers, openMuted } = chordOnFretboard(c)
    expect(openMuted).toEqual(['muted', null, null, 'open', null, 'open'])
    expect(markers).toEqual([
      { string: 1, fret: 3, finger: 3, state: 'neutral' },
      { string: 2, fret: 2, finger: 2, state: 'neutral' },
      { string: 4, fret: 1, finger: 1, state: 'neutral' },
    ])
  })

  it('offers every library shape (E3-06) once, labelling variants only when needed', () => {
    expect(PICKER_SHAPES).toHaveLength(17)
    expect(new Set(PICKER_SHAPES.map((p) => p.id)).size).toBe(17)
    const label = (id: string) => {
      const p = PICKER_SHAPES.find((s) => s.id === id)
      return p ? needsVariantLabel(p.shape) : undefined
    }
    expect(label('G-easy')).toBe(true)
    expect(label('F-barre')).toBe(true)
    expect(label('Am-open')).toBe(false)
  })

  it('orders the picker: majors C→A, then minors, then sevenths', () => {
    const ids = (q: string) => PICKER_GROUPS.find((g) => g.quality === q)?.shapes.map((s) => s.id)
    expect(PICKER_GROUPS.map((g) => g.quality)).toEqual(['maj', 'min', '7'])
    expect(ids('maj')).toEqual([
      'C-open',
      'D-open',
      'E-open',
      'F-mini',
      'F-barre',
      'G-open',
      'G-easy',
      'A-open',
    ])
    expect(ids('min')).toEqual(['Dm-open', 'Em-open', 'Am-open', 'Bm-barre'])
    expect(ids('7')).toEqual(['C7-open', 'D7-open', 'E7-open', 'G7-open', 'A7-open'])
    expect(PICKER_SHAPES.map((s) => s.id)).toEqual(
      PICKER_GROUPS.flatMap((g) => g.shapes.map((s) => s.id)),
    )
  })
})
