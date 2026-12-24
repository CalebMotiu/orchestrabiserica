/**
 * E6-04 — Pure helpers for the explanation step: which notes the animation plays,
 * which pitches "Ascultă" sounds for a chord, which fret range the board shows.
 */
import { formatChordSymbol, chordTones, type Chord } from '@/core/chords'
import { shapeFor, soundingPitches, type ChordShape, type ShapeVariant } from '@/core/chordShapes'
import {
  INSTRUMENT_CONFIGS,
  pitchAt,
  type FrettedInstrumentId,
  type InstrumentConfig,
} from '@/core/instruments'
import { toMidi, type Pitch } from '@/core/pitch'
import { dur, type MusicEvent } from '@/core/rhythm'
import type { InstrumentId } from '@/i18n/ro'

export interface Position {
  string: number
  fret: number
}

export function isFretted(id: InstrumentId): id is FrettedInstrumentId {
  return id in INSTRUMENT_CONFIGS
}

/** Sounding pitch at each position. */
export function positionPitches(positions: readonly Position[], config: InstrumentConfig): Pitch[] {
  return positions.map((p) => pitchAt(p.string, p.fret, config))
}

/** One quarter note per pitch: the animation (and its staff) as a melody. */
export function noteRun(pitches: readonly Pitch[]): MusicEvent[] {
  return pitches.map((pitch) => ({ kind: 'note', pitches: [pitch], duration: dur('q') }))
}

/** The diagram for a chord: guitar shapes from E3-06; other instruments have none yet. */
export function chordShapeOf(
  chord: Chord,
  instrument: InstrumentId,
  variant?: ShapeVariant,
): ChordShape | undefined {
  return instrument === 'guitar' ? shapeFor(formatChordSymbol(chord), variant) : undefined
}

/**
 * Pitches to play for a chord: the guitar shape as strummed, otherwise the
 * chord tones stacked upwards from the root in octave 4 (a close voicing).
 */
export function chordSound(chord: Chord, instrument: InstrumentId): Pitch[] {
  const shape = chordShapeOf(chord, instrument)
  if (shape) return soundingPitches(shape)
  const out: Pitch[] = []
  for (const pc of chordTones(chord)) {
    const previous = out.at(-1)
    let pitch: Pitch = { ...pc, octave: 4 }
    while (previous && toMidi(pitch) <= toMidi(previous))
      pitch = { ...pitch, octave: pitch.octave + 1 }
    out.push(pitch)
  }
  return out
}

/** Frets the board shows: as written, else first position widened to fit every dot. */
export function boardRange(
  config: InstrumentConfig,
  positions: readonly Position[],
  explicit?: readonly [number, number],
): [number, number] {
  if (explicit) return [explicit[0], explicit[1]]
  const highest = Math.max(config.firstPositionFrets, ...positions.map((p) => p.fret))
  return [0, highest]
}
