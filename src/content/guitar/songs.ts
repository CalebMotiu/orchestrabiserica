/**
 * E9 — The hymns Caleb sent (docs/melodies), as lesson material. The data itself is
 * generated from the MusicXML files by scripts/extract-guitar-songs.py: the chords
 * come from the guitar part, the tune from the "Mandolin 1" file. Bars are counted
 * from 1 like in the score; a lesson takes a range of bars, never retyped notes.
 *
 * The tunes sit in the mandolin's register (G4–E5). On guitar they are read an octave
 * lower, so `octaves: -1` brings them into the first position (G3–E4).
 */
import type { StepInput } from '@/features/lessons/schema'
import { SONGS } from './songs.generated'

export interface SongData {
  id: number
  title: string
  key: string
  timeSig: '4/4' | '3/4' | '2/4' | '6/8'
  bpm: number
  measures: {
    /** Chord at the start of the bar (carried over from the bar before when the score repeats it). */
    chord: string | null
    /** Chord changes inside the bar: [beat, chord], beat 0-based in quarter notes. */
    changes: [number, string][]
    /** The tune in compact event notation; '' when the score has no tune. */
    melody: string
  }[]
}

/** "O noapte preasfințită": the guitar part only, no tune. */
export const NOAPTE = 100

const BEATS: Record<string, number> = {
  w: 4,
  'h.': 3,
  h: 2,
  'q.': 1.5,
  q: 1,
  '8.': 0.75,
  '8': 0.5,
  '16': 0.25,
}

export function song(id: number): SongData {
  const found = SONGS.find((s) => s.id === id)
  if (!found) throw new RangeError(`song ${id} is not in songs.generated.ts`)
  return found
}

/** Bars `from`–`to` (1-based, inclusive). */
function bars(s: SongData, from: number, to: number) {
  if (from < 1 || to > s.measures.length || from > to) {
    throw new RangeError(
      `${s.title}: bars ${from}–${to} are not in the song (1–${s.measures.length})`,
    )
  }
  return s.measures.slice(from - 1, to)
}

/** The chord at the start of each bar, one per bar (what the mic exercises check). */
export function chordsOf(id: number, from: number, to: number): string[] {
  return bars(song(id), from, to).map((m) => {
    if (!m.chord) throw new RangeError(`song ${id}: a bar in ${from}–${to} has no chord`)
    return m.chord
  })
}

const shift = (token: string, octaves: number) =>
  token.replace(
    /^([A-G][#b]?)(\d)/,
    (_, name: string, octave: string) => `${name}${Number(octave) + octaves}`,
  )

/** The tune of bars `from`–`to` as one event string. */
export function melodyOf(id: number, from: number, to: number, octaves = 0): string {
  const s = song(id)
  const text = bars(s, from, to)
    .map((m) => m.melody)
    .join(' ')
  if (!text.trim()) throw new RangeError(`song ${id} has no tune in bars ${from}–${to}`)
  return text
    .split(' ')
    .map((t) => shift(t, octaves))
    .join(' ')
}

/**
 * A staff with the tune of bars `from`–`to` and the chord symbol above the note
 * where it changes (E9: rhythm and picking lessons show melody + chord above).
 */
export function songStaff(id: number, from: number, to: number, octaves = 0) {
  const s = song(id)
  const chords: (string | null)[] = []
  let shown: string | null = null
  for (const m of bars(s, from, to)) {
    let beat = 0
    for (const token of m.melody.split(' ')) {
      const duration = token.replace(/~$/, '').split(':')[1] ?? 'q'
      let chord: string | null = null
      if (beat === 0 && m.chord && m.chord !== shown) chord = m.chord
      const change = m.changes.find(([at]) => at === beat)
      if (change) chord = change[1]
      if (chord) shown = chord
      chords.push(chord)
      beat += BEATS[duration] ?? 1
    }
  }
  return {
    kind: 'staff' as const,
    events: melodyOf(id, from, to, octaves),
    timeSig: s.timeSig,
    chords,
  } satisfies Extract<
    NonNullable<Extract<StepInput, { type: 'explain' }>['visual']>,
    { kind: 'staff' }
  >
}

/** Tempo of the song, capped for beginners (content rules: 60–70 BPM at the start). */
export const tempoOf = (id: number, max = 70) => Math.min(song(id).bpm, max)
