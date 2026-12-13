/**
 * E4-06 — Helpers for the Explore screen: chord shapes drawn on the fretboard,
 * readable letter names, and the chord list for the picker.
 */
import { CHORD_SHAPES, type ChordShape } from '@/core/chordShapes'
import { parseChordSymbol, type ChordQuality } from '@/core/chords'
import { STEPS, type Alter, type Pitch } from '@/core/pitch'
import type { FretboardMarker, OpenMuted } from '@/components/instruments/Fretboard'

const ACCIDENTAL: Record<Alter, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' }

/** Letter name with real accidentals, no octave: F♯, B♭, C. */
export function displayLetter(pitch: Pitch): string {
  return `${pitch.step}${ACCIDENTAL[pitch.alter]}`
}

/** A chord shape as fretboard markers (finger numbers) plus open/muted marks. */
export function chordOnFretboard(shape: ChordShape): {
  markers: FretboardMarker[]
  openMuted: OpenMuted[]
} {
  const markers: FretboardMarker[] = []
  const openMuted: OpenMuted[] = shape.frets.map((fret, string) => {
    if (fret === 'x') return 'muted'
    if (fret === 0) return 'open'
    const finger = shape.fingers[string]
    markers.push({
      string,
      fret,
      state: 'neutral',
      ...(finger ? { finger } : {}),
    })
    return null
  })
  return { markers, openMuted }
}

export interface PickerShape {
  id: string
  shape: ChordShape
}

/** Picker rows, in this order: majors, then minors, then sevenths. */
export const PICKER_QUALITIES = ['maj', 'min', '7'] as const satisfies readonly ChordQuality[]
export type PickerQuality = (typeof PICKER_QUALITIES)[number]

export interface PickerGroup {
  quality: PickerQuality
  shapes: PickerShape[]
}

/**
 * Every library shape (E3-06) grouped by quality, each group ordered by root
 * C D E F G A B (C, D, E, F, G, A, then Dm, Em, Am, Bm, then C7, D7…). Several
 * shapes of one chord stay together, easiest first, as in the library.
 */
export const PICKER_GROUPS: readonly PickerGroup[] = PICKER_QUALITIES.map((quality) => ({
  quality,
  shapes: CHORD_SHAPES.map((shape, order) => ({
    shape,
    order,
    chord: parseChordSymbol(shape.symbol),
  }))
    .filter((s) => s.chord.quality === quality)
    .sort(
      (a, b) =>
        STEPS.indexOf(a.chord.root.step) - STEPS.indexOf(b.chord.root.step) ||
        a.chord.root.alter - b.chord.root.alter ||
        a.order - b.order,
    )
    .map(({ shape }) => ({ id: `${shape.symbol}-${shape.variant}`, shape })),
}))

/** All picker shapes in display order. */
export const PICKER_SHAPES: readonly PickerShape[] = PICKER_GROUPS.flatMap((g) => g.shapes)

/** Variant shown only when a symbol has more than one shape (G vs G · ușor). */
export function needsVariantLabel(shape: ChordShape): boolean {
  return CHORD_SHAPES.filter((s) => s.symbol === shape.symbol).length > 1
}
