/**
 * E4-03 — Pure staff model: everything the Staff needs that does not touch VexFlow,
 * so it can be unit-tested without a browser.
 *
 * Input events are SOUNDING pitches (the same events drive audio and the mic).
 * The staff shows WRITTEN pitches: guitar and bass are written an octave higher (E3-05).
 */
import { soundingToWritten, type InstrumentConfig } from '@/core/instruments'
import { nameRo, samePitch, toMidi, type Alter, type Pitch, type Step } from '@/core/pitch'
import {
  measureTicks,
  ticksOf,
  type Duration,
  type MusicEvent,
  type TimeSignature,
} from '@/core/rhythm'
import { formatKey, keySignature, type Key } from '@/core/scales'

/** An event with its index in the input array (used by highlightIndex / onNoteTap). */
export interface IndexedEvent {
  index: number
  event: MusicEvent
}

/**
 * Splits a flat sequence into measures by ticks. An event that does not fit the
 * rest of a measure stays in it (overfull): authors split long notes with ties.
 */
export function splitMeasures(
  events: readonly MusicEvent[],
  timeSig: TimeSignature,
): IndexedEvent[][] {
  const full = measureTicks(timeSig)
  const measures: IndexedEvent[][] = []
  let current: IndexedEvent[] = []
  let used = 0
  events.forEach((event, index) => {
    current.push({ index, event })
    used += ticksOf(event.duration)
    if (used >= full) {
      measures.push(current)
      current = []
      used = 0
    }
  })
  if (current.length > 0) measures.push(current)
  return measures
}

/** Octave shift for the staff: guitar sounding E2 is written E3. */
export function toWritten(pitch: Pitch, instrument?: InstrumentConfig): Pitch {
  return instrument ? soundingToWritten(pitch, instrument) : pitch
}

export type AccidentalSign = '#' | 'b' | 'n' | '##' | 'bb'

const SIGN: Record<Alter, AccidentalSign> = { [-2]: 'bb', [-1]: 'b', 0: 'n', 1: '#', 2: '##' }

/**
 * Accidental to print for each pitch of each event in one measure, following the
 * usual rules: the key signature applies to every octave; an accidental lasts
 * until the bar line for that letter and octave; a note continuing a tie gets none.
 * Returns one array per event (empty for rests), aligned with event.pitches.
 */
export function accidentalsFor(
  measure: readonly MusicEvent[],
  key: Key,
  continuesTie: readonly boolean[] = [],
): (AccidentalSign | null)[][] {
  const fromKey = new Map<Step, Alter>()
  for (const pc of keySignature(key)) fromKey.set(pc.step, pc.alter)
  const inMeasure = new Map<string, Alter>()
  return measure.map((event, i) => {
    if (event.kind === 'rest') return []
    return event.pitches.map((p) => {
      const slot = `${p.step}${p.octave}`
      const current = inMeasure.get(slot) ?? fromKey.get(p.step) ?? 0
      inMeasure.set(slot, p.alter)
      if (continuesTie[i] || current === p.alter) return null
      return SIGN[p.alter]
    })
  })
}

/** VexFlow key string: { F, 1, 4 } → 'f#/4'. The accidental only places the head. */
export function vexKey(pitch: Pitch): string {
  const acc = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' }[pitch.alter]
  return `${pitch.step.toLowerCase()}${acc}/${pitch.octave}`
}

/** VexFlow duration code; rests get the 'r' suffix. Dots are attached separately. */
export function vexDuration(duration: Duration, rest: boolean): string {
  return duration.value + (rest ? 'r' : '')
}

/** VexFlow key-signature spec: 'D', 'Bb', 'F#m'. */
export function vexKeySpec(key: Key): string {
  return formatKey(key)
}

/** Note label under the staff: Romanian name of the top pitch (Do, Re, Fa♯). */
export function noteLabel(event: MusicEvent): string | undefined {
  if (event.kind === 'rest') return undefined
  const top = [...event.pitches].sort((a, b) => toMidi(b) - toMidi(a))[0]
  return top ? nameRo(top) : undefined
}

/** True when event i continues a tie from event i-1 (same pitches, tieToNext set). */
export function tieContinuations(events: readonly MusicEvent[]): boolean[] {
  return events.map((e, i) => {
    const prev = events[i - 1]
    return (
      prev?.kind === 'note' &&
      prev.tieToNext === true &&
      e.kind === 'note' &&
      prev.pitches.length === e.pitches.length &&
      prev.pitches.every((p, j) => {
        const q = e.pitches[j]
        return q !== undefined && samePitch(p, q)
      })
    )
  })
}

/** Beat groups for beaming eighths and sixteenths: quarters in x/4, dotted quarters in 6/8. */
export function beamGroup(timeSig: TimeSignature): [number, number] {
  return timeSig.beatValue === 8 && timeSig.beats % 3 === 0 ? [3, 8] : [1, timeSig.beatValue]
}

export interface LinePlan {
  /** Measure indices on this line. */
  measures: number[]
  /** Width given to each measure (px), filling the line. */
  widths: number[]
}

/**
 * Greedy line breaking: measures go on a line while their minimum widths fit;
 * the spare room is then shared in proportion to each measure's minimum.
 * `lead(lineIndex)` is the width of clef/key/time at the start of each line.
 */
export function planLines(
  minWidths: readonly number[],
  width: number,
  lead: (lineIndex: number) => number,
): LinePlan[] {
  const lines: LinePlan[] = []
  let current: number[] = []
  let used = 0
  const flush = () => {
    if (current.length === 0) return
    const lineLead = lead(lines.length)
    const mins = current.map((m) => minWidths[m] ?? 0)
    const total = mins.reduce((a, b) => a + b, 0)
    const spare = Math.max(0, width - lineLead - total)
    const widths = mins.map(
      (w, i) => w + (total > 0 ? (spare * w) / total : 0) + (i === 0 ? lineLead : 0),
    )
    lines.push({ measures: current, widths })
    current = []
    used = 0
  }
  minWidths.forEach((w, m) => {
    const lineLead = lead(lines.length)
    if (current.length > 0 && lineLead + used + w > width) flush()
    current.push(m)
    used += w
  })
  flush()
  return lines
}
