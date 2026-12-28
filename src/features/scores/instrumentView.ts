/**
 * E10-05/06 — What the instrument picture under the score shows at a beat.
 */
import {
  getInstrumentConfig,
  preferredPosition,
  type FrettedInstrumentId,
} from '@/core/instruments'
import type { Pitch } from '@/core/pitch'
import type { FretboardMarker } from '@/components/instruments/Fretboard'
import type { ScorePart } from './model'
import { chordsAt, eventIndexAt, nextNoteAfter, noteAt, type ChordNow } from './timeline'

export type GuitarView = 'chords' | 'notes'

/** Guitar default: chords when the part has chord symbols, otherwise the notes. */
export function defaultGuitarView(part: ScorePart): GuitarView {
  return part.hasChords ? 'chords' : 'notes'
}

export function canToggleView(part: ScorePart): boolean {
  return part.hasChords && part.hasNotes
}

function markerFor(
  pitch: Pitch,
  instrument: FrettedInstrumentId,
  state: FretboardMarker['state'],
): FretboardMarker | undefined {
  const position = preferredPosition(pitch, getInstrumentConfig(instrument))
  return position ? { string: position.string, fret: position.fret, state } : undefined
}

export interface FretboardView {
  markers: FretboardMarker[]
  /** Highest fret needed (at least 5), so the board shows what is played. */
  lastFret: number
  /** Notes the part plays that the instrument cannot (shown as a hint). */
  unplayable: boolean
}

/** Current note (strong) and the next one (faint) on the fretboard. */
export function fretboardView(
  part: ScorePart,
  instrument: FrettedInstrumentId,
  beat: number,
): FretboardView {
  const now = noteAt(part, beat)
  const next = nextNoteAfter(part, eventIndexAt(part, beat))
  const markers: FretboardMarker[] = []
  let unplayable = false
  for (const [event, state] of [
    [now, 'target'],
    [next && next !== now ? next : undefined, 'next'],
  ] as const) {
    for (const pitch of event?.pitches ?? []) {
      const marker = markerFor(pitch, instrument, state)
      if (marker) markers.push(marker)
      else unplayable = true
    }
  }
  const lastFret = Math.max(5, ...markers.map((m) => m.fret))
  return { markers, lastFret, unplayable }
}

/** Chord diagram data: current, next, and whether to warn about the change. */
export function chordView(part: ScorePart, beat: number): ChordNow {
  return chordsAt(part, beat)
}
