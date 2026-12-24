/**
 * E7-08 — Noise gate: below it, the mic analysis ignores the sound (no pitch,
 * no onsets, no chords), so a quiet hum or a conversation in the next room is
 * not taken for playing.
 *
 * The gate is the higher of two levels:
 * - the sensitivity slider in Settings (0 = hears only loud playing, 1 = hears
 *   very quiet playing): −30 … −60 dBFS;
 * - the room: the noise measured during the first second after the mic starts,
 *   plus a margin.
 */
import { fromDb, toDb } from './dsp/fft'

/** Gate at sensitivity 0 and 1, in dBFS. */
export const GATE_DB_RANGE = { quiet: -30, sensitive: -60 } as const
/** The gate sits this far above the measured room noise. */
export const AMBIENT_MARGIN_DB = 10
/** Seconds of room noise measured when the mic starts. */
export const AMBIENT_SECONDS = 1
/** Room noise above this (dBFS) is "prea mult zgomot": the kid should find a quieter place. */
export const TOO_NOISY_DB = -40
/**
 * Room level = this percentile of the frame levels in the first second, so a
 * note played right away does not count as noise.
 */
export const AMBIENT_PERCENTILE = 0.2

/** Gate (linear RMS) set by the sensitivity slider alone. */
export function sensitivityGate(sensitivity: number): number {
  const s = Math.min(1, Math.max(0, Number.isFinite(sensitivity) ? sensitivity : 0.5))
  return fromDb(GATE_DB_RANGE.quiet + (GATE_DB_RANGE.sensitive - GATE_DB_RANGE.quiet) * s)
}

/** The gate actually used: the slider's, raised above the room noise when needed. */
export function gateFor(sensitivity: number, ambientRms: number | null): number {
  const slider = sensitivityGate(sensitivity)
  if (ambientRms === null || !(ambientRms > 0)) return slider
  return Math.max(slider, fromDb(toDb(ambientRms) + AMBIENT_MARGIN_DB))
}

/** True when the room is too loud for reliable listening. */
export function isTooNoisy(ambientRms: number | null): boolean {
  return ambientRms !== null && toDb(ambientRms) >= TOO_NOISY_DB
}

/** The room level from the frame levels of the first second (see AMBIENT_PERCENTILE). */
export function ambientLevel(levels: readonly number[]): number | null {
  if (levels.length === 0) return null
  const sorted = [...levels].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * AMBIENT_PERCENTILE))] ?? null
}

/** Input level 0–1 for meters: −60 dBFS (empty) … −10 dBFS (full). */
export function meterLevel(rmsValue: number): number {
  const db = toDb(rmsValue)
  if (!Number.isFinite(db)) return 0
  return Math.min(1, Math.max(0, (db + 60) / 50))
}
