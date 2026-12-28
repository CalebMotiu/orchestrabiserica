/**
 * E10-02 — The internal model of a score: one shape for the library, the scrolling
 * player, the instrument visuals and the sound. Times are in quarter-note beats
 * from the start of the linear play order (repeats already expanded).
 */
import type { FrettedInstrumentId } from '@/core/instruments'
import type { Pitch } from '@/core/pitch'

export type ScoreInstrument = FrettedInstrumentId

/** A note, a chord of notes (several pitches) or a rest (no pitch). Ties are merged. */
export interface ScoreEvent {
  startBeat: number
  beats: number
  pitches: Pitch[]
  /** Index in `ScorePart.measures` of the play order. */
  measure: number
}

export interface ScoreChord {
  startBeat: number
  /** Canonical symbol ('G', 'Am', 'D7'); the raw text when `known` is false. */
  symbol: string
  /** False when the app cannot read the chord (it is shown as text only). */
  known: boolean
}

export interface ScoreTempo {
  startBeat: number
  bpm: number
}

/** One measure in play order (a repeated measure appears once per pass). */
export interface PlayMeasure {
  /** Number printed in the score. */
  number: string
  /** Index in the written measures. */
  source: number
  startBeat: number
  beats: number
  /** Rehearsal mark or direction words ("Verse 1-3"), when the score has one. */
  label?: string
}

export interface ScorePart {
  id: string
  name: string
  /** Mapped from the part name; null when it could not be (the user picks). */
  instrument: ScoreInstrument | null
  measures: PlayMeasure[]
  events: ScoreEvent[]
  chords: ScoreChord[]
  totalBeats: number
  hasNotes: boolean
  hasChords: boolean
}

export interface ScoreModel {
  title: string
  subtitle?: string
  composer?: string
  /** Key as letters ('G', 'Am'), or null when the file has none. */
  key: string | null
  /** '4/4', '3/4' … of the first measure. */
  timeSig: string
  /** Written tempo (quarter notes per minute). */
  bpm: number
  tempos: ScoreTempo[]
  parts: ScorePart[]
  /** Things the file does that the app cannot follow (shown in the preview, E10-07). */
  warnings: string[]
}
