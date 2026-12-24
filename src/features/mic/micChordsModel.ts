/**
 * E7-07 — Rules of the "chord changes" mic exercise, pure.
 *
 * Per measure:
 * - chord: the chroma heard (E7-06) matches the measure's chord. Strummed:
 *   averaged over the first 300 ms after each strum in the measure;
 *   fingerpicked: over the whole measure (the strings ring together). The
 *   chord *family* is enough (G for G7: same root);
 * - change on time: chord right and a strum within ± CHANGE_TOLERANCE of the
 *   measure's first strum position;
 * - rhythm: each strum of the pattern has an onset within ± STRUM_TOLERANCE;
 *   extra strums count against it.
 *
 * Stars (guitar curriculum): ★ chords ≥ 70 %; ★★ + changes ≥ 70 %; ★★★ +
 * rhythm ≥ 80 % (and chords ≥ 90 %). Fingerpicking checks the chords only: ★ ≥ 50 %, ★★ ≥ 70 %,
 * ★★★ ≥ 90 %.
 */
import type { Chord } from '@/core/chords'
import {
  dur,
  measureTicks,
  ticksOf,
  type Duration,
  type MusicEvent,
  type TimeSignature,
} from '@/core/rhythm'
import type { Pitch } from '@/core/pitch'
import type { Stars } from '@/db/db'
import { averageChroma, matchChord, STRUM_WINDOW, type ChordMatch } from './chroma'

export const CHANGE_TOLERANCE = 0.3
export const STRUM_TOLERANCE = 0.2
/** Chroma frames this soon after a strum (s) are its noisy attack: skipped. */
export const ATTACK_SKIP = 0.03

export const CHORD_STARS = {
  strum: { one: 0.7, two: 0.7, three: 0.8, threeChords: 0.9 },
  fingerpicking: { one: 0.5, two: 0.7, three: 0.9 },
} as const

/** `ghost`: a stroke made in the air (E9-03): shown as a faint arrow, never expected to sound. */
export type Strum = 'down' | 'up' | 'rest' | 'ghost'

export interface ChordExercise {
  measures: readonly Chord[]
  timeSig: TimeSignature
  technique: 'strum' | 'fingerpicking'
  strum?: { value: Duration; pattern: readonly Strum[] }
}

/** Beats in a measure (in beat units of the time signature). */
export function beatsPerMeasure(timeSig: TimeSignature): number {
  return timeSig.beats
}

const BEAT_UNIT = { 2: 'h', 4: 'q', 8: '8', 16: '16' } as const

/** Strum positions (beats from the measure start) and their direction. */
export function strumPositions(exercise: ChordExercise): { at: number; strum: 'down' | 'up' }[] {
  const { strum, timeSig } = exercise
  if (!strum) return []
  const step = ticksOf(strum.value) / ticksOf(dur(BEAT_UNIT[timeSig.beatValue]))
  return strum.pattern.flatMap((s, i) =>
    s === 'rest' || s === 'ghost' ? [] : [{ at: i * step, strum: s }],
  )
}

/** When the run ends (beats): after the last measure, with time to hear its last strum. */
export function chordsRunEnd(exercise: ChordExercise): number {
  return exercise.measures.length * beatsPerMeasure(exercise.timeSig) + 0.5
}

export interface ChordFrame {
  /** Beat. */
  time: number
  chroma: Float32Array
}

export interface ChordsInput {
  /** Onset times, in beats. */
  onsets: readonly number[]
  frames: readonly ChordFrame[]
}

export type MeasureMark = 'correct' | 'wrong' | 'missed'

export interface MeasureJudgement {
  mark: MeasureMark | null
  match: ChordMatch | null
  changedOnTime: boolean
}

export interface ChordsResult {
  measures: MeasureJudgement[]
  chordScore: number
  changeScore: number
  /** Null for fingerpicking (not judged). */
  rhythmScore: number | null
  stars: Stars
  done: boolean
}

/** Sound frames that make the chord of a measure. */
function measureChroma(
  exercise: ChordExercise,
  input: ChordsInput,
  m: number,
  secondsPerBeat: number,
): Float32Array | null {
  const B = beatsPerMeasure(exercise.timeSig)
  const from = m * B
  const to = from + B
  if (exercise.technique === 'fingerpicking') {
    return averageChroma(
      input.frames.filter((f) => f.time >= from + 0.25 && f.time < to).map((f) => f.chroma),
    )
  }
  const window = STRUM_WINDOW / secondsPerBeat
  const skip = ATTACK_SKIP / secondsPerBeat
  const strums = input.onsets.filter((o) => o >= from - STRUM_TOLERANCE && o < to - STRUM_TOLERANCE)
  const frames = input.frames.filter((f) =>
    strums.some((o) => f.time > o + skip && f.time <= o + window && f.time >= from - 0.1),
  )
  return averageChroma(frames.map((f) => f.chroma))
}

const sameFamily = (match: ChordMatch, expected: Chord) =>
  match.matches ||
  (match.root.step === expected.root.step && match.root.alter === expected.root.alter)

export function judgeChords(
  exercise: ChordExercise,
  input: ChordsInput,
  bpm: number,
  now: number,
): ChordsResult {
  const B = beatsPerMeasure(exercise.timeSig)
  const secondsPerBeat = 60 / bpm
  const positions = strumPositions(exercise)
  const first = positions[0]?.at ?? 0
  const strumming = exercise.technique === 'strum'

  const measures: MeasureJudgement[] = exercise.measures.map((chord, m) => {
    // Judged once the measure (and its last strum's sound) is over.
    if (now < (m + 1) * B + 0.25) return { mark: null, match: null, changedOnTime: false }
    const chroma = measureChroma(exercise, input, m, secondsPerBeat)
    if (!chroma) return { mark: 'missed', match: null, changedOnTime: false }
    const match = matchChord(chroma, chord)
    const ok = sameFamily(match, chord)
    const start = m * B + first
    const changedOnTime =
      ok && (!strumming || input.onsets.some((o) => Math.abs(o - start) <= CHANGE_TOLERANCE))
    return { mark: ok ? 'correct' : 'wrong', match, changedOnTime }
  })

  const count = exercise.measures.length
  const chordScore = measures.filter((j) => j.mark === 'correct').length / count
  const changeScore = measures.filter((j) => j.changedOnTime).length / count

  let rhythmScore: number | null = null
  if (strumming && positions.length) {
    const expected = exercise.measures.flatMap((_, m) => positions.map((p) => m * B + p.at))
    const used = new Set<number>()
    let hits = 0
    for (const t of expected) {
      const i = input.onsets.findIndex((o, k) => !used.has(k) && Math.abs(o - t) <= STRUM_TOLERANCE)
      if (i >= 0) {
        used.add(i)
        hits++
      }
    }
    const end = count * B
    const extra = input.onsets.filter(
      (o, k) => !used.has(k) && o >= -STRUM_TOLERANCE && o < end,
    ).length
    rhythmScore = hits / (expected.length + extra)
  }

  return {
    measures,
    chordScore,
    changeScore,
    rhythmScore,
    stars: chordStars(exercise.technique, chordScore, changeScore, rhythmScore),
    done: now >= chordsRunEnd(exercise),
  }
}

export function chordStars(
  technique: ChordExercise['technique'],
  chordScore: number,
  changeScore: number,
  rhythmScore: number | null,
): Stars {
  if (technique === 'fingerpicking') {
    const r = CHORD_STARS.fingerpicking
    return chordScore >= r.three ? 3 : chordScore >= r.two ? 2 : chordScore >= r.one ? 1 : 0
  }
  const r = CHORD_STARS.strum
  if (chordScore < r.one) return 0
  if (changeScore < r.two) return 1
  if ((rhythmScore ?? 0) < r.three || chordScore < r.threeChords) return 2
  return 3
}

// ---------------------------------------------------------------------------
// What the staff shows: a rhythm line per measure (strums as notes, rests),
// the chord symbol on each measure's first event, strum arrows.

export interface ChordStaff {
  events: MusicEvent[]
  chordSymbols: (string | null)[]
  strumArrows: ('down' | 'up' | 'ghostDown' | 'ghostUp' | null)[]
  /** Index of the first event of each measure. */
  measureStart: number[]
}

const WHOLE_MEASURE: Record<string, Duration> = {
  '4/4': dur('w'),
  '3/4': dur('h', 1),
  '2/4': dur('h'),
  '6/8': dur('h', 1),
}

export function chordStaff(
  exercise: ChordExercise,
  symbols: readonly string[],
  /** The note drawn for a strum (sounding; middle of the staff). */
  slash: Pitch,
): ChordStaff {
  const out: ChordStaff = { events: [], chordSymbols: [], strumArrows: [], measureStart: [] }
  const sig = `${exercise.timeSig.beats}/${exercise.timeSig.beatValue}`
  exercise.measures.forEach((_, m) => {
    out.measureStart.push(out.events.length)
    const pattern = exercise.technique === 'strum' ? exercise.strum : undefined
    if (pattern) {
      pattern.pattern.forEach((s, i) => {
        out.events.push(
          s === 'rest' || s === 'ghost'
            ? { kind: 'rest', duration: pattern.value }
            : { kind: 'note', pitches: [slash], duration: pattern.value },
        )
        out.chordSymbols.push(i === 0 ? (symbols[m] ?? null) : null)
        // A ghost stroke goes down on the beat and up between the beats.
        out.strumArrows.push(
          s === 'rest' ? null : s === 'ghost' ? (i % 2 === 0 ? 'ghostDown' : 'ghostUp') : s,
        )
      })
    } else {
      const duration = WHOLE_MEASURE[sig] ?? dur('w')
      // A measure that a single value cannot fill falls back to beat-long notes.
      if (ticksOf(duration) === measureTicks(exercise.timeSig)) {
        out.events.push({ kind: 'note', pitches: [slash], duration })
        out.chordSymbols.push(symbols[m] ?? null)
        out.strumArrows.push(null)
      } else {
        for (let b = 0; b < exercise.timeSig.beats; b++) {
          out.events.push({
            kind: 'note',
            pitches: [slash],
            duration: dur(BEAT_UNIT[exercise.timeSig.beatValue]),
          })
          out.chordSymbols.push(b === 0 ? (symbols[m] ?? null) : null)
          out.strumArrows.push(null)
        }
      }
    }
  })
  return out
}
