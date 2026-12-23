/**
 * E7-05 — Tremolo rules, pure: during each sustained target note, how fast the
 * strokes come (strokes per second, from the median gap between onsets) and how
 * even they are (coefficient of variation of the gaps), and whether the right
 * note sounds.
 *
 * Stars: ★ right note held; ★★ + speed reached (measured: 16ths at the tempo;
 * free: TREMOLO_CONFIG.freeMinStrokesPerSecond, or the step's own); ★★★ + CV
 * below TREMOLO_CONFIG.maxCv. Gaps across notes (string changes, M32) and at
 * the very start and end of a note are left out.
 */
import type { Stars } from '@/db/db'
import { median } from './dsp/fft'
import type { NoteSlot } from './micNotesModel'
import { TREMOLO_CONFIG as C } from './tremoloConfig'

export type TremoloMode = 'measured' | 'free'

/** Strokes per second the exercise asks for. */
export function targetSpeed(mode: TremoloMode, bpm: number, minStrokesPerSecond?: number): number {
  return mode === 'measured'
    ? (bpm / 60) * C.measuredStrokesPerBeat * C.measuredMinRatio
    : (minStrokesPerSecond ?? C.freeMinStrokesPerSecond)
}

export interface TremoloInput {
  /** Onset times, in beats. */
  onsets: readonly number[]
  /** Pitched frames: time (beats) and MIDI. */
  pitches: readonly { time: number; midi: number }[]
}

export interface TremoloStats {
  /** Strokes per second (null with fewer than two strokes). */
  speed: number | null
  /** Coefficient of variation of the gaps (null with fewer than three strokes). */
  cv: number | null
  /** 0–1: 1 − CV, for the gauge. */
  regularity: number | null
  /** Share of pitched frames on the right note. */
  heldShare: number
  strokes: number
}

/** Gaps (seconds) between strokes inside the same note, outliers (missed strokes) dropped. */
export function strokeGaps(
  slots: readonly NoteSlot[],
  onsets: readonly number[],
  bpm: number,
): number[] {
  const gaps: number[] = []
  for (const slot of slots) {
    if (slot.kind !== 'note') continue
    const from = slot.start + C.edgeBeats
    const to = slot.end - C.edgeBeats
    const inside = onsets.filter((t) => t >= from && t <= to).sort((a, b) => a - b)
    for (let i = 1; i < inside.length; i++) {
      gaps.push((((inside[i] as number) - (inside[i - 1] as number)) * 60) / bpm)
    }
  }
  const m = median(gaps)
  return gaps.filter((g) => g <= m * C.gapOutlier)
}

function cvOf(gaps: readonly number[]): number | null {
  if (gaps.length < 2) return null
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  const variance = gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length
  return Math.sqrt(variance) / mean
}

export function tremoloStats(
  slots: readonly NoteSlot[],
  input: TremoloInput,
  bpm: number,
  window?: { from: number; to: number },
): TremoloStats {
  const inWindow = (t: number) => !window || (t >= window.from && t <= window.to)
  const onsets = input.onsets.filter(inWindow)
  const gaps = strokeGaps(slots, onsets, bpm)
  const m = median(gaps)
  const cv = cvOf(gaps)
  let pitched = 0
  let right = 0
  for (const p of input.pitches) {
    if (!inWindow(p.time)) continue
    const slot = slots.find(
      (s) => s.kind === 'note' && p.time >= s.start + C.edgeBeats && p.time < s.end - C.edgeBeats,
    )
    if (!slot) continue
    pitched++
    if (slot.midi.includes(p.midi)) right++
  }
  return {
    speed: gaps.length ? 1 / m : null,
    cv,
    regularity: cv === null ? null : Math.max(0, Math.min(1, 1 - cv)),
    heldShare: pitched ? right / pitched : 0,
    strokes: onsets.length,
  }
}

export interface TremoloResult extends TremoloStats {
  held: boolean
  fastEnough: boolean
  even: boolean
  stars: Stars
}

export function judgeTremolo(stats: TremoloStats, target: number): TremoloResult {
  const held = stats.heldShare >= C.noteHeldShare
  const fastEnough = stats.speed !== null && stats.speed >= target
  const even = stats.cv !== null && stats.cv < C.maxCv
  const stars: Stars = !held ? 0 : !fastEnough ? 1 : !even ? 2 : 3
  return { ...stats, held, fastEnough, even, stars }
}

export type GaugeLevel = 'good' | 'close' | 'low'

/** Speed gauge: 0–1 position (1 = target reached) and level. */
export function speedGauge(
  speed: number | null,
  target: number,
): { value: number; level: GaugeLevel } {
  const ratio = speed === null ? 0 : speed / target
  return {
    value: Math.min(1, ratio / 1.25),
    level: ratio >= 1 ? 'good' : ratio >= C.speedClose ? 'close' : 'low',
  }
}

/** Regularity gauge: 0–1 position and level. */
export function regularityGauge(regularity: number | null): { value: number; level: GaugeLevel } {
  const r = regularity ?? 0
  return {
    value: r,
    level: r >= C.regularityGood ? 'good' : r >= C.regularityClose ? 'close' : 'low',
  }
}
