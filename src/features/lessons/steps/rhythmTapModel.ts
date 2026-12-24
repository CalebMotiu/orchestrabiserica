/**
 * E6-08 — Pure timing rules of the rhythm-tap exercise: when each note starts,
 * which tap belongs to which note, how close it was, and the score.
 *
 * Times are seconds from the downbeat (the first event), on the metronome's
 * audio clock. Each note is judged by its closest tap: within ± 50 ms = 3 stars,
 * ± 80 ms = 2, ± 120 ms = 1. A tap during a rest, or a second tap on one note,
 * is an error and costs as much as a missed note.
 */
import {
  dur,
  scheduleEvents,
  type Duration,
  type MusicEvent,
  type TimeSignature,
} from '@/core/rhythm'
import { ro } from '@/i18n/ro'
import type { StepOutcome } from '../player/session'

/** Seconds of timing error for 3, 2 and 1 stars on a note. */
export const TOLERANCE = { 3: 0.05, 2: 0.08, 1: 0.12 } as const

/** Share of a note's credit for each star level (matches the session's star thresholds). */
const CREDIT = { 3: 1, 2: 0.8, 1: 0.5 } as const

/** A tap farther than this from every note is not aimed at any of them. */
export const MATCH_WINDOW = 0.3

/** A run with at least this score is passed (every note within ± 120 ms is enough). */
export const PASS_SCORE = 0.5

export interface RhythmSlot {
  /** Index of the event in the step's events. */
  index: number
  kind: 'note' | 'rest'
  /** Seconds from the downbeat. */
  start: number
  end: number
}

/** The note value the tempo counts: the bottom number of the time signature. */
export function beatUnitOf(timeSig: TimeSignature): Duration {
  const values = { 2: 'h', 4: 'q', 8: '8', 16: '16' } as const
  return dur(values[timeSig.beatValue])
}

/**
 * Notes (one per attack; a tied continuation lengthens its note) and rests, with
 * their times at the tempo.
 */
export function rhythmSlots(
  events: readonly MusicEvent[],
  timeSig: TimeSignature,
  bpm: number,
): RhythmSlot[] {
  const slots: RhythmSlot[] = []
  for (const item of scheduleEvents(events, bpm, beatUnitOf(timeSig))) {
    const end = item.start + item.duration
    const last = slots.at(-1)
    if (item.event.kind === 'rest') {
      slots.push({ index: item.index, kind: 'rest', start: item.start, end })
    } else if (item.attack || !last) {
      slots.push({ index: item.index, kind: 'note', start: item.start, end })
    } else {
      last.end = end
    }
  }
  return slots
}

/** When the run is over: the end of the last event, or long enough after the last onset to judge it. */
export function runLength(slots: readonly RhythmSlot[]): number {
  const end = slots.at(-1)?.end ?? 0
  const lastOnset = slots.filter((s) => s.kind === 'note').at(-1)?.start ?? 0
  return Math.max(end, lastOnset + MATCH_WINDOW)
}

/** The event being played at time `t`, or null before the downbeat and after the end. */
export function slotAt(slots: readonly RhythmSlot[], t: number): RhythmSlot | null {
  return slots.find((s) => t >= s.start && t < s.end) ?? null
}

/**
 * When the child meant to tap, from when the tap reached us: minus the output
 * latency (they tap with the click they hear, which is late by that much) and
 * minus the device's calibration offset from settings.
 */
export function alignTap(transportTime: number, outputLatency: number, offsetMs: number): number {
  return transportTime - outputLatency - offsetMs / 1000
}

export type Timing = 'ok' | 'early' | 'late' | 'missed'

export interface NoteJudgement {
  /** Index of the event in the step's events. */
  index: number
  onset: number
  /** Tap time minus onset, in seconds (negative = early); undefined when missed. */
  error: number | undefined
  timing: Timing
  stars: 0 | 1 | 2 | 3
}

export interface RhythmJudgement {
  notes: NoteJudgement[]
  /** Event indexes of the rests that were tapped (one entry per tap). */
  restTaps: number[]
  /** Taps aimed at no note: before, after, or a second tap on the same note. */
  extraTaps: number
  /** Notes within ± 120 ms. */
  onTime: number
  /** 0–1. */
  score: number
}

function starsFor(error: number): 0 | 1 | 2 | 3 {
  const size = Math.abs(error)
  if (size <= TOLERANCE[3] + 1e-9) return 3
  if (size <= TOLERANCE[2] + 1e-9) return 2
  if (size <= TOLERANCE[1] + 1e-9) return 1
  return 0
}

/** Compares tap times with the scheduled onsets. */
export function judgeTaps(slots: readonly RhythmSlot[], taps: readonly number[]): RhythmJudgement {
  const notes = slots.filter((s) => s.kind === 'note')
  // Every tap goes to its nearest note, if one is close enough.
  const best = new Map<RhythmSlot, number>()
  const stray: number[] = []
  for (const tap of [...taps].sort((a, b) => a - b)) {
    let nearest: RhythmSlot | undefined
    for (const note of notes) {
      if (!nearest || Math.abs(tap - note.start) < Math.abs(tap - nearest.start)) nearest = note
    }
    if (!nearest || Math.abs(tap - nearest.start) > MATCH_WINDOW) {
      stray.push(tap)
      continue
    }
    const previous = best.get(nearest)
    if (previous === undefined) {
      best.set(nearest, tap)
    } else if (Math.abs(tap - nearest.start) < Math.abs(previous - nearest.start)) {
      stray.push(previous)
      best.set(nearest, tap)
    } else {
      stray.push(tap)
    }
  }

  const restTaps: number[] = []
  let extraTaps = 0
  for (const tap of stray) {
    const rest = slots.find((s) => s.kind === 'rest' && tap >= s.start && tap < s.end)
    if (rest) restTaps.push(rest.index)
    else extraTaps++
  }

  const judged = notes.map((note): NoteJudgement => {
    const tap = best.get(note)
    if (tap === undefined) {
      return { index: note.index, onset: note.start, error: undefined, timing: 'missed', stars: 0 }
    }
    const error = tap - note.start
    const stars = starsFor(error)
    const timing: Timing = stars === 3 ? 'ok' : error < 0 ? 'early' : 'late'
    return { index: note.index, onset: note.start, error, timing, stars }
  })

  const credit = judged.reduce((sum, n) => sum + (n.stars ? CREDIT[n.stars] : 0), 0)
  const errors = restTaps.length + extraTaps
  const score = judged.length ? Math.max(0, (credit - errors) / judged.length) : 0
  return {
    notes: judged,
    restTaps: restTaps.sort((a, b) => a - b),
    extraTaps,
    onTime: judged.filter((n) => n.stars > 0).length,
    score,
  }
}

/** The step's outcome: the score, and a message with what went wrong. */
export function rhythmOutcome(judgement: RhythmJudgement): StepOutcome {
  const { notes, onTime, restTaps, extraTaps, score } = judgement
  const parts: string[] = [ro.rhythmTap.summary(onTime, notes.length)]
  if (restTaps.length) parts.push(ro.rhythmTap.restTaps(restTaps.length))
  if (extraTaps) parts.push(ro.rhythmTap.extraTaps(extraTaps))
  const early = notes.filter((n) => n.timing === 'early').length
  const late = notes.filter((n) => n.timing === 'late').length
  // Mostly off the beat one way (even within tolerance): say which way.
  if (early !== late && early + late >= notes.length / 2) {
    parts.push(early > late ? ro.rhythmTap.mostlyEarly : ro.rhythmTap.mostlyLate)
  }
  return {
    correct: score >= PASS_SCORE,
    score,
    accuracy: notes.length ? onTime / notes.length : 0,
    message: parts.join(' '),
  }
}
