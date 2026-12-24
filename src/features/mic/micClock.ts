/**
 * E7-04 — Mic times on the shared metronome: beats and transport time, with
 * the device's latency taken out (./timing).
 */
import { metronome, type Metronome } from '@/audio/metronome'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { micCompensation } from './timing'

/** Seconds to subtract from a mic time now (output latency + calibrated offset). */
export function currentCompensation(clock: Metronome = metronome): number {
  return micCompensation(clock.outputLatency(), useSettingsStore.getState().latencyOffsetMs)
}

/** Fractional beat (0 = downbeat) when a mic event was played; null when the metronome is stopped. */
export function micTimeToBeat(time: number, clock: Metronome = metronome): number | null {
  return clock.beatAt(time - currentCompensation(clock))
}

/** Seconds since the downbeat when a mic event was played (like getTransportTime()). */
export function micTimeToTransport(time: number, clock: Metronome = metronome): number | null {
  const downbeat = clock.timeOfBeat(0)
  return downbeat === null ? null : time - currentCompensation(clock) - downbeat
}
