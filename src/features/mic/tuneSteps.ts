/**
 * E8-01 — Logic of the two short mic exercises of lesson 1–2: "pluck any
 * string" (M1) and "tune each string until it is green" (M2). Pure.
 */

/** A string counts as tuned after this long within ± 5 cents (audio seconds). */
export const TUNED_HOLD_SECONDS = 1

export interface TuneProgress {
  /** Strings done, in the order of the step. */
  done: number
  /** Audio time since which the current string has been in tune, or null. */
  since: number | null
}

export const startTuning = (): TuneProgress => ({ done: 0, since: null })

/**
 * Advances the tuning with one reading: `inTune` is true while the target
 * string is within ± 5 cents. The string is done once it has been held long
 * enough; the next string starts from zero.
 */
export function tuneStep(progress: TuneProgress, time: number, inTune: boolean): TuneProgress {
  if (!inTune) return progress.since === null ? progress : { ...progress, since: null }
  if (progress.since === null) return { ...progress, since: time }
  if (time - progress.since >= TUNED_HOLD_SECONDS) return { done: progress.done + 1, since: null }
  return progress
}

/** Separate plucks: an onset counts only when `gap` seconds have passed since the last one. */
export const MIN_PLUCK_GAP = 0.25

export function countPluck(last: number | null, time: number): boolean {
  return last === null || time - last >= MIN_PLUCK_GAP
}
