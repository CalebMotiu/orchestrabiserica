/**
 * E7-04 — Putting mic times on the metronome's beat.
 *
 * Mic frames and metronome clicks share the audio clock, but a note played
 * exactly with a click is stamped later than the click's scheduled time: the
 * click reaches the ear after the output latency, and the note reaches the
 * analysis after the input latency (and the detector's own delay). The
 * browser reports the output latency; the rest is the device's latency offset,
 * measured by the calibration in Settings (latencyOffsetMs).
 */

/** Seconds to subtract from a mic time to compare it with scheduled beat times. */
export function micCompensation(outputLatency: number, offsetMs: number): number {
  return outputLatency + offsetMs / 1000
}

// ---------------------------------------------------------------------------
// Calibration: the kid plucks a string on each click (or the phone's own
// speaker is heard by its mic). The offset is where most onsets fall after the
// clicks, beyond the output latency.

/** Clicks played during the calibration. */
export const CALIBRATION_CLICKS = 8
/** Tempo of the calibration clicks. */
export const CALIBRATION_BPM = 80
/** Onsets are looked for from 150 ms before to 400 ms after each click. */
export const SEARCH_WINDOW = [-0.15, 0.4] as const
/** Offsets this close to the most common one belong to it. */
const CLUSTER = 0.04
/** Clicks that must agree for a valid measurement. */
export const MIN_AGREEING = 5

export type CalibrationResult =
  { ok: true; offsetMs: number; agreeing: number } | { ok: false; reason: 'tooFew' | 'scattered' }

/**
 * Offset (ms) from click times (scheduled, audio clock) and onset times (audio
 * clock): the densest group of (onset − click − outputLatency) values.
 */
export function measureLatency(
  clicks: readonly number[],
  onsets: readonly number[],
  outputLatency: number,
): CalibrationResult {
  const candidates: number[] = []
  for (const click of clicks) {
    for (const onset of onsets) {
      const d = onset - click - outputLatency
      if (d >= SEARCH_WINDOW[0] && d <= SEARCH_WINDOW[1]) candidates.push(d)
    }
  }
  if (candidates.length < MIN_AGREEING) return { ok: false, reason: 'tooFew' }
  // The value with the most neighbours within CLUSTER.
  let center = 0
  let most = 0
  for (const c of candidates) {
    const n = candidates.filter((d) => Math.abs(d - c) <= CLUSTER).length
    if (n > most) {
      most = n
      center = c
    }
  }
  const group = candidates.filter((d) => Math.abs(d - center) <= CLUSTER).sort((a, b) => a - b)
  // Each click counts once.
  const agreeing = clicks.filter((click) =>
    onsets.some((o) => Math.abs(o - click - outputLatency - center) <= CLUSTER),
  ).length
  if (agreeing < MIN_AGREEING) return { ok: false, reason: 'scattered' }
  const median = group[group.length >> 1] ?? center
  return { ok: true, offsetMs: Math.round(median * 1000), agreeing }
}
