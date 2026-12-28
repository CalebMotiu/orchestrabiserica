/**
 * E10-04/05/06/09 — Pure helpers over a ScorePart: what is playing at a beat, what
 * comes next, and the sound timeline for the audio engine. No React, no audio clock.
 */
import { chordTones, parseChordSymbol } from '@/core/chords'
import { shapeFor, soundingPitches } from '@/core/chordShapes'
import { toMidi, type Pitch } from '@/core/pitch'
import { BPM_MAX, BPM_MIN } from '@/audio/tempo'
import type { TimelineItem } from '@/audio/engine'
import type { ScoreChord, ScoreEvent, ScorePart } from './model'

export const TEMPO_MIN_PCT = 25
export const TEMPO_MAX_PCT = 150

/** Tempo the metronome and sound run at: the written one × the slider, inside the metronome's range. */
export function effectiveBpm(writtenBpm: number, percent: number): number {
  const pct = Math.min(TEMPO_MAX_PCT, Math.max(TEMPO_MIN_PCT, percent))
  return Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round((writtenBpm * pct) / 100)))
}

/** Beats the metronome counts in one measure: quarter notes of the time signature (6/8 → 3). */
export function metronomeBeats(timeSig: string): number {
  const [n, d] = timeSig.split('/').map(Number)
  const quarters = ((n ?? 4) * 4) / (d ?? 4)
  return Math.min(12, Math.max(1, Math.round(quarters)))
}

/** Index in part.measures of the measure that contains the beat (clamped). */
export function measureAt(part: ScorePart, beat: number): number {
  const { measures } = part
  let lo = 0
  let hi = measures.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if ((measures[mid]?.startBeat ?? 0) <= beat) lo = mid
    else hi = mid - 1
  }
  return Math.max(0, lo)
}

/** Index of the last event that started at or before the beat, or -1 before the first. */
export function eventIndexAt(part: ScorePart, beat: number): number {
  const { events } = part
  let lo = 0
  let hi = events.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if ((events[mid]?.startBeat ?? 0) <= beat + 1e-9) {
      found = mid
      lo = mid + 1
    } else hi = mid - 1
  }
  return found
}

/** The next event with pitches after index i (rests are skipped). */
export function nextNoteAfter(part: ScorePart, index: number): ScoreEvent | undefined {
  for (let k = index + 1; k < part.events.length; k++) {
    const e = part.events[k]
    if (e && e.pitches.length > 0) return e
  }
  return undefined
}

/** The note sounding at a beat (a rest or nothing → undefined). */
export function noteAt(part: ScorePart, beat: number): ScoreEvent | undefined {
  const e = part.events[eventIndexAt(part, beat)]
  return e && e.pitches.length > 0 && beat < e.startBeat + e.beats - 1e-9 ? e : undefined
}

export function chordIndexAt(part: ScorePart, beat: number): number {
  let found = -1
  for (let i = 0; i < part.chords.length; i++) {
    if ((part.chords[i]?.startBeat ?? Infinity) <= beat + 1e-9) found = i
    else break
  }
  return found
}

export interface ChordNow {
  current: ScoreChord | undefined
  /** The next chord that differs from the current one. */
  next: ScoreChord | undefined
  /** Beats until `next` begins. */
  beatsToNext: number | null
}

export function chordsAt(part: ScorePart, beat: number): ChordNow {
  const i = chordIndexAt(part, beat)
  const current = part.chords[i]
  const next = part.chords.slice(i + 1).find((c) => c.symbol !== current?.symbol)
  return { current, next, beatsToNext: next ? next.startBeat - beat : null }
}

/** Warning one beat before a chord change (E10-06). */
export function changeComingSoon(now: ChordNow, beats = 1): boolean {
  return now.beatsToNext !== null && now.beatsToNext <= beats && now.beatsToNext > 0
}

/** Pitches to strum for a chord symbol when the part has chords but no notes. */
export function chordPitches(symbol: string): Pitch[] {
  const shape = shapeFor(symbol)
  if (shape) return soundingPitches(shape)
  try {
    return chordTones(parseChordSymbol(symbol)).map((pc) => ({ ...pc, octave: 3 }))
  } catch {
    return []
  }
}

/**
 * Sound timeline from a beat on, for the audio engine. Parts with notes play their
 * notes; a chords-only part strums each chord. Index = event index (or chord index
 * for chords-only parts), so a highlight can follow.
 */
export function timelineFrom(
  part: ScorePart,
  secondsPerBeat: number,
  fromBeat: number,
): TimelineItem[] {
  const out: TimelineItem[] = []
  if (part.hasNotes) {
    part.events.forEach((e, index) => {
      const end = e.startBeat + e.beats
      if (e.pitches.length === 0 || end <= fromBeat + 1e-9) return
      // A note already ringing at the start point is not re-struck.
      if (e.startBeat < fromBeat - 1e-9) return
      const duration = e.beats * secondsPerBeat
      out.push({
        index,
        start: (e.startBeat - fromBeat) * secondsPerBeat,
        duration,
        attack: true,
        sounding: duration * 0.98,
        pitches: [...e.pitches].sort((a, b) => toMidi(a) - toMidi(b)),
      })
    })
    return out
  }
  part.chords.forEach((c, index) => {
    const nextStart = part.chords[index + 1]?.startBeat ?? part.totalBeats
    if (nextStart <= fromBeat + 1e-9 || c.startBeat < fromBeat - 1e-9) return
    const duration = (nextStart - c.startBeat) * secondsPerBeat
    out.push({
      index,
      start: (c.startBeat - fromBeat) * secondsPerBeat,
      duration,
      attack: true,
      sounding: duration,
      pitches: c.known ? chordPitches(c.symbol) : [],
    })
  })
  return out
}
