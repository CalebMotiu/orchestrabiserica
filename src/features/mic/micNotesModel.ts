/**
 * E7-03 — Rules of the "play the notes" mic exercise, pure.
 *
 * 1. The analysis stream (pitch + onsets, E7-02/E7-04) becomes *played notes*
 *    (createNoteSegmenter): a note starts when a stable pitch appears, at the
 *    onset just before it when there is one, so a re-plucked repeated note
 *    counts again.
 * 2. Each expected note accepts the first played note inside its window: ± half
 *    a beat around its start, narrowed to half the distance to its neighbours
 *    (eighth notes). Pitch must match exactly: an octave off is wrong.
 * 3. A note is on time within ± TIMING_OK_BEATS. A note started inside a rest is
 *    a rest error ("silence during rests", M5–M9) and counts against timing.
 * 4. Stars: ★ notes ≥ 70 %; ★★ + timing ≥ 70 %; ★★★ notes and timing ≥ 90 %.
 *
 * Practice mode (no metronome) waits for the right note before moving on.
 */
import { toMidi } from '@/core/pitch'
import {
  dur,
  scheduleEvents,
  type Duration,
  type MusicEvent,
  type TimeSignature,
} from '@/core/rhythm'
import type { Stars } from '@/db/db'

/** Half-width of a note's window, in beats (before narrowing). */
export const WINDOW_BEATS = 0.5
/** A note this close to its start (in beats) is on time. */
export const TIMING_OK_BEATS = 0.25
/** Frames the pitch must stay the same before a note counts (~35 ms). */
export const STABLE_FRAMES = 3
/** An onset up to this long before a stable pitch is that note's start (s). */
export const ONSET_LOOKBACK = 0.15
/**
 * After an onset the old pitch lingers a few frames (the tracker's median): the
 * pitch is only counted from this long after the onset (s).
 */
export const SETTLE_AFTER_ONSET = 0.05
/** Silence this long ends a note, so the same pitch played again counts again (s). */
export const SILENCE_ENDS_NOTE = 0.08

export const STAR_RULES = { one: 0.7, twoTiming: 0.7, three: 0.9 } as const

// ---------------------------------------------------------------------------
// Expected notes.

export interface NoteSlot {
  /** Index of the event in the step's events. */
  index: number
  kind: 'note' | 'rest'
  /** Beats from the downbeat. */
  start: number
  end: number
  /** Sounding MIDI numbers accepted (one note; a chord's notes). */
  midi: number[]
  /** Window in which a played note belongs to this slot (beats). */
  window: [number, number]
}

/** The beat unit of a time signature (the bottom number). */
export function beatUnit(timeSig: TimeSignature): Duration {
  const values = { 2: 'h', 4: 'q', 8: '8', 16: '16' } as const
  return dur(values[timeSig.beatValue])
}

/** Notes (one per attack; ties lengthen) and rests, in beats, with their windows. */
export function noteSlots(events: readonly MusicEvent[], timeSig: TimeSignature): NoteSlot[] {
  const slots: NoteSlot[] = []
  // At 60 BPM, seconds are beats.
  for (const item of scheduleEvents(events, 60, beatUnit(timeSig))) {
    const end = item.start + item.duration
    const last = slots.at(-1)
    if (item.event.kind === 'rest') {
      slots.push({
        index: item.index,
        kind: 'rest',
        start: item.start,
        end,
        midi: [],
        window: [0, 0],
      })
    } else if (item.attack || !last || last.kind === 'rest') {
      slots.push({
        index: item.index,
        kind: 'note',
        start: item.start,
        end,
        midi: item.event.pitches.map(toMidi),
        window: [0, 0],
      })
    } else {
      last.end = end
    }
  }
  const notes = slots.filter((s) => s.kind === 'note')
  notes.forEach((slot, i) => {
    const prev = notes[i - 1]
    const next = notes[i + 1]
    const before = prev ? Math.min(WINDOW_BEATS, (slot.start - prev.start) / 2) : WINDOW_BEATS
    const after = next ? Math.min(WINDOW_BEATS, (next.start - slot.start) / 2) : WINDOW_BEATS
    slot.window = [slot.start - before, slot.start + after]
  })
  return slots
}

/** When the run can end: the last note's window closed and the last event over. */
export function runEnd(slots: readonly NoteSlot[]): number {
  return slots.reduce((end, s) => Math.max(end, s.end, s.kind === 'note' ? s.window[1] : 0), 0)
}

// ---------------------------------------------------------------------------
// Played notes from the analysis stream.

export interface PlayedNote {
  /** When it started: seconds, on the caller's clock (beats after conversion). */
  time: number
  midi: number
}

export interface SegmenterInput {
  time: number
  /** Smoothed pitch (MIDI) of the frame, or null. */
  midi: number | null
  /** Time of an onset found at this frame, or null. */
  onset: number | null
}

export interface NoteSegmenter {
  /** Returns the note that starts with this frame, if any. */
  push(frame: SegmenterInput): PlayedNote | null
  reset(): void
}

export function createNoteSegmenter(): NoteSegmenter {
  let current: number | null = null
  let candidate: { midi: number; count: number; since: number } | null = null
  let lastOnset = -Infinity
  /** An onset since the current note started: the next stable pitch is a new note. */
  let replucked = false
  let silentSince: number | null = null

  return {
    push({ time, midi, onset }) {
      if (onset !== null) {
        lastOnset = onset
        if (current !== null) replucked = true
        // The pitch after a pluck must settle again before it counts.
        candidate = null
      }
      if (time < lastOnset + SETTLE_AFTER_ONSET) return null
      if (midi === null) {
        candidate = null
        silentSince ??= time
        if (time - silentSince >= SILENCE_ENDS_NOTE) current = null
        return null
      }
      silentSince = null
      if (candidate?.midi === midi) candidate.count++
      else candidate = { midi, count: 1, since: time }
      if (candidate.count < STABLE_FRAMES) return null
      if (midi === current && !replucked) return null
      // A new note: at the onset just before it, else where the pitch appeared.
      const start =
        lastOnset >= candidate.since - ONSET_LOOKBACK && lastOnset <= time
          ? lastOnset
          : candidate.since
      current = midi
      replucked = false
      lastOnset = -Infinity
      return { time: start, midi }
    },
    reset() {
      current = null
      candidate = null
      lastOnset = -Infinity
      replucked = false
      silentSince = null
    },
  }
}

// ---------------------------------------------------------------------------
// Judging with the metronome.

export type NoteMark = 'correct' | 'wrong' | 'missed'
export type TimingMark = 'ok' | 'early' | 'late'

export interface NoteJudgement {
  index: number
  mark: NoteMark | null
  timing: TimingMark | null
  /** MIDI played (when wrong, to say what was heard). */
  playedMidi: number | null
  /** Beats from the note's start (negative = early). */
  error: number | null
}

export interface MicNotesResult {
  notes: NoteJudgement[]
  /** Rests (event indices) in which a note was played. */
  restErrors: number[]
  noteAccuracy: number
  timingAccuracy: number
  stars: Stars
  /** Every note judged and the run over. */
  done: boolean
}

export function starsFor(noteAccuracy: number, timingAccuracy: number | null): Stars {
  if (noteAccuracy < STAR_RULES.one) return 0
  if (timingAccuracy === null || timingAccuracy < STAR_RULES.twoTiming) return 1
  if (noteAccuracy >= STAR_RULES.three && timingAccuracy >= STAR_RULES.three) return 3
  return 2
}

/**
 * Judges played notes (times in beats) against the slots, as of beat `now`:
 * notes whose window is still open and empty are not judged yet.
 */
export function judgeNotes(
  slots: readonly NoteSlot[],
  played: readonly PlayedNote[],
  now: number,
): MicNotesResult {
  const used = new Set<number>()
  const notes: NoteJudgement[] = []
  for (const slot of slots) {
    if (slot.kind !== 'note') continue
    const [from, to] = slot.window
    const i = played.findIndex((p, k) => !used.has(k) && p.time >= from && p.time <= to)
    if (i === -1) {
      notes.push({
        index: slot.index,
        mark: now > to ? 'missed' : null,
        timing: null,
        playedMidi: null,
        error: null,
      })
      continue
    }
    used.add(i)
    const p = played[i] as PlayedNote
    const error = p.time - slot.start
    notes.push({
      index: slot.index,
      mark: slot.midi.includes(p.midi) ? 'correct' : 'wrong',
      timing: Math.abs(error) <= TIMING_OK_BEATS ? 'ok' : error < 0 ? 'early' : 'late',
      playedMidi: p.midi,
      error,
    })
  }
  const restErrors = slots
    .filter(
      (s) =>
        s.kind === 'rest' &&
        played.some((p, k) => !used.has(k) && p.time >= s.start + 0.1 && p.time < s.end - 0.1),
    )
    .map((s) => s.index)
  const count = notes.length
  const correct = notes.filter((n) => n.mark === 'correct').length
  const onTime = notes.filter((n) => n.timing === 'ok').length
  const noteAccuracy = count ? correct / count : 0
  const timingAccuracy = count ? onTime / (count + restErrors.length) : 0
  return {
    notes,
    restErrors,
    noteAccuracy,
    timingAccuracy,
    stars: starsFor(noteAccuracy, timingAccuracy),
    done: now >= runEnd(slots),
  }
}

// ---------------------------------------------------------------------------
// Practice mode: no metronome, the exercise waits for the right note.

export interface PracticeState {
  /** Position in the notes (slot order). */
  position: number
  /** Per note: was it right the first time? (null = not reached). */
  firstTry: (boolean | null)[]
  /** A wrong note heard for the current one (to show it red for a moment). */
  lastWrong: number | null
  done: boolean
}

export function startPractice(slots: readonly NoteSlot[]): PracticeState {
  const count = slots.filter((s) => s.kind === 'note').length
  return { position: 0, firstTry: Array(count).fill(null), lastWrong: null, done: count === 0 }
}

export function practiceStep(
  state: PracticeState,
  slots: readonly NoteSlot[],
  midi: number,
): PracticeState {
  if (state.done) return state
  const notes = slots.filter((s) => s.kind === 'note')
  const slot = notes[state.position]
  if (!slot) return { ...state, done: true }
  const firstTry = [...state.firstTry]
  if (slot.midi.includes(midi)) {
    firstTry[state.position] ??= true
    const position = state.position + 1
    return { position, firstTry, lastWrong: null, done: position >= notes.length }
  }
  firstTry[state.position] ??= false
  return { ...state, firstTry, lastWrong: midi }
}

/** Practice result: note accuracy only, so at most one star (timing is not measured). */
export function practiceResult(state: PracticeState): { noteAccuracy: number; stars: Stars } {
  const total = state.firstTry.length
  const right = state.firstTry.filter((v) => v === true).length
  const noteAccuracy = total ? right / total : 0
  return { noteAccuracy, stars: starsFor(noteAccuracy, null) }
}
