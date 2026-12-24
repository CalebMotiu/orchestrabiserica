/**
 * E3-02 — Durations, rests and time signatures. Pure TypeScript, no React.
 *
 * All rhythm maths is done in integer ticks (a whole note = 192 ticks) so dotted
 * and tied values add up exactly, with no floating-point drift.
 */
import { ro } from '../i18n/ro'
import { parse as parsePitch, samePitch, type Pitch } from './pitch'

/** Note value codes: whole, half, quarter, eighth, sixteenth (same codes as lesson data). */
export type DurationValue = 'w' | 'h' | 'q' | '8' | '16'
export type Dots = 0 | 1 | 2

export interface Duration {
  value: DurationValue
  dots: Dots
}

export interface NoteEvent {
  kind: 'note'
  /** One pitch for a melody note, several for a chord. */
  pitches: Pitch[]
  duration: Duration
  /** Tied to the next event (which must be a note with the same pitches). */
  tieToNext?: boolean
}

export interface RestEvent {
  kind: 'rest'
  duration: Duration
}

export type MusicEvent = NoteEvent | RestEvent

export interface TimeSignature {
  /** Top number: beats per measure. */
  beats: number
  /** Bottom number: the note value that gets one beat. */
  beatValue: 2 | 4 | 8 | 16
}

export const TIME_SIGNATURES = {
  '4/4': { beats: 4, beatValue: 4 },
  '3/4': { beats: 3, beatValue: 4 },
  '2/4': { beats: 2, beatValue: 4 },
  '6/8': { beats: 6, beatValue: 8 },
} as const satisfies Record<string, TimeSignature>

export const TICKS_PER_WHOLE = 192

const DIVISOR: Record<DurationValue, number> = { w: 1, h: 2, q: 4, '8': 8, '16': 16 }
export const DURATION_VALUES: readonly DurationValue[] = ['w', 'h', 'q', '8', '16']

/** Shorthand constructor: dur('q'), dur('h', 1). */
export function dur(value: DurationValue, dots: Dots = 0): Duration {
  return { value, dots }
}

/** Length in ticks. A dot adds half, a second dot adds another quarter. */
export function ticksOf(duration: Duration): number {
  const base = TICKS_PER_WHOLE / DIVISOR[duration.value]
  let total = base
  for (let i = 1; i <= duration.dots; i++) total += base / 2 ** i
  return total
}

/** Ticks in one full measure. */
export function measureTicks(timeSig: TimeSignature): number {
  return (timeSig.beats * TICKS_PER_WHOLE) / timeSig.beatValue
}

/**
 * Length of a duration in beats of the time signature (counted in its bottom
 * number). In 6/8 the beat is the eighth, so a quarter = 2 beats.
 */
export function beatsOf(duration: Duration, timeSig: TimeSignature): number {
  return ticksOf(duration) / (TICKS_PER_WHOLE / timeSig.beatValue)
}

export type MeasureFill = 'complete' | 'incomplete' | 'overfull'

/** Whether the events fill a measure exactly, too little or too much. */
export function measureFill(events: readonly MusicEvent[], timeSig: TimeSignature): MeasureFill {
  const total = events.reduce((sum, e) => sum + ticksOf(e.duration), 0)
  const target = measureTicks(timeSig)
  if (total === target) return 'complete'
  return total < target ? 'incomplete' : 'overfull'
}

export function measureIsComplete(events: readonly MusicEvent[], timeSig: TimeSignature): boolean {
  return measureFill(events, timeSig) === 'complete'
}

/**
 * Duration in seconds at a tempo. By default `bpm` counts quarter notes; pass
 * another beat unit for e.g. 6/8 counted in dotted quarters.
 */
export function toSeconds(duration: Duration, bpm: number, beatUnit: Duration = dur('q')): number {
  if (!(bpm > 0)) throw new RangeError(`bpm must be > 0: ${bpm}`)
  return (ticksOf(duration) / ticksOf(beatUnit)) * (60 / bpm)
}

export interface ScheduledEvent {
  /** Index in the input array. */
  index: number
  event: MusicEvent
  /** Onset from the start, in seconds. */
  start: number
  /** This event's own written length, in seconds. */
  duration: number
  /** False for a note that continues a tie: the player must not re-attack it. */
  attack: boolean
  /** How long the sound lasts from this attack, including every tied continuation. 0 for rests and continuations. */
  sounding: number
}

function continuesTie(prev: MusicEvent | undefined, current: MusicEvent): boolean {
  if (prev?.kind !== 'note' || !prev.tieToNext || current.kind !== 'note') return false
  return (
    prev.pitches.length === current.pitches.length &&
    prev.pitches.every((p, i) => {
      const q = current.pitches[i]
      return q !== undefined && samePitch(p, q)
    })
  )
}

/** Absolute onset times for a sequence of events, with ties merged into one sound. */
export function scheduleEvents(
  events: readonly MusicEvent[],
  bpm: number,
  beatUnit: Duration = dur('q'),
): ScheduledEvent[] {
  const out: ScheduledEvent[] = []
  let start = 0
  let lastAttack: ScheduledEvent | undefined
  events.forEach((event, index) => {
    const duration = toSeconds(event.duration, bpm, beatUnit)
    const tied = continuesTie(events[index - 1], event)
    const item: ScheduledEvent = {
      index,
      event,
      start,
      duration,
      attack: event.kind === 'note' && !tied,
      sounding: 0,
    }
    if (item.attack) {
      item.sounding = duration
      lastAttack = item
    } else if (tied && lastAttack) {
      lastAttack.sounding += duration
    }
    out.push(item)
    start += duration
  })
  return out
}

const DURATION_RE = /^(w|h|q|8|16)(\.{0,2})$/

/** Parses lesson shorthand: 'q', 'h.', '8', 'q..'. Throws on invalid input. */
export function parseDuration(text: string): Duration {
  const match = DURATION_RE.exec(text.trim())
  if (!match) throw new SyntaxError(`Invalid duration: "${text}"`)
  const [, value = 'q', dots = ''] = match
  return { value: value as DurationValue, dots: dots.length as Dots }
}

/** Inverse of parseDuration: { h, 1 } → 'h.'. */
export function formatDuration(duration: Duration): string {
  return duration.value + '.'.repeat(duration.dots)
}

/** Romanian name: 'pătrime', 'doime cu punct'; rests: 'pauză de optime'. */
export function durationNameRo(duration: Duration, isRest = false): string {
  const names = ro.durations
  let name: string = names[duration.value]
  if (duration.dots === 1) name += ` ${names.dotted}`
  if (duration.dots === 2) name += ` ${names.doubleDotted}`
  return isRest ? names.rest(name) : name
}

/**
 * Parses the compact event notation used by lesson content and demos:
 * 'C4:q D4:8 r:q F#4:h~ F#4:q C4+E4+G4:h.'. Tokens are separated by spaces;
 * r = rest, + joins chord tones, a trailing ~ ties to the next event, and a token
 * without ':' is a quarter note. Throws a SyntaxError naming the bad token.
 */
export function parseEvents(text: string): MusicEvent[] {
  const tokens = text.trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) throw new SyntaxError('No events')
  return tokens.map((token): MusicEvent => {
    try {
      const tie = token.endsWith('~')
      const parts = token.replace(/~$/, '').split(':')
      if (parts.length > 2) throw new SyntaxError('too many ":"')
      const [pitches = '', duration = 'q'] = parts
      const d = parseDuration(duration)
      if (pitches === 'r') {
        if (tie) throw new SyntaxError('a rest cannot be tied')
        return { kind: 'rest', duration: d }
      }
      return {
        kind: 'note',
        pitches: pitches.split('+').map(parsePitch),
        duration: d,
        ...(tie ? { tieToNext: true } : {}),
      }
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      throw new SyntaxError(`Invalid event "${token}": ${reason}`, { cause: error })
    }
  })
}
