/**
 * E7-02 — Tuner maths: which string is being tuned, how far off it is, and
 * where the needle points. Pure; the screen is src/app/routes/Tuner.tsx.
 */
import { toFrequency } from '@/core/pitch'
import type { InstrumentConfig } from '@/core/instruments'

/** Needle range: ± 50 cents (a quarter tone each way). */
export const NEEDLE_RANGE_CENTS = 50
/** Within ± 5 cents the string is in tune (green). */
export const IN_TUNE_CENTS = 5

/** Cents from `targetHz` to `hz` (positive = too high). */
export function centsOff(hz: number, targetHz: number): number {
  return 1200 * Math.log2(hz / targetHz)
}

/** The open string closest to `hz` (in cents), with the offset. */
export function nearestString(
  hz: number,
  instrument: InstrumentConfig,
): { string: number; cents: number } {
  let best = { string: 0, cents: Infinity }
  instrument.strings.forEach((open, string) => {
    const cents = centsOff(hz, toFrequency(open))
    if (Math.abs(cents) < Math.abs(best.cents)) best = { string, cents }
  })
  return best
}

export type TuneState = 'low' | 'ok' | 'high'

export interface TunerReading {
  /** String being tuned (index in instrument.strings, 0 = lowest). */
  string: number
  /** Cents from that string's open note. */
  cents: number
  /** −1 (50 cents or more too low) … 1 (50 or more too high). */
  needle: number
  state: TuneState
}

/**
 * What the tuner shows for a frequency. Auto mode follows the nearest string;
 * otherwise the chosen string is the target, even when far away (the needle
 * then rests at the end that says which way to turn the peg).
 */
export function tunerReading(
  hz: number,
  instrument: InstrumentConfig,
  chosenString: number | null,
): TunerReading {
  const string =
    chosenString !== null && instrument.strings[chosenString]
      ? chosenString
      : nearestString(hz, instrument).string
  const open = instrument.strings[string]
  const cents = open ? centsOff(hz, toFrequency(open)) : 0
  const needle = Math.max(-1, Math.min(1, cents / NEEDLE_RANGE_CENTS))
  const state: TuneState = Math.abs(cents) <= IN_TUNE_CENTS ? 'ok' : cents < 0 ? 'low' : 'high'
  return { string, cents, needle, state }
}
