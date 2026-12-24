/**
 * E7 test helpers: a simulated microphone for mic exercise components. Mock
 * '@/features/mic/useMic', '@/features/mic/MicGate', '@/features/mic/MicLevel'
 * and '@/features/mic/micClock' with these, then drive the clock and push
 * analysis frames.
 */
import type { ReactNode } from 'react'
import type { MicAnalysis } from '@/features/mic/analysis'
import type { PitchReading } from '@/features/mic/pitch'

export const sim = {
  /** Mic clock, seconds; with micClock mocked, beats = seconds. */
  now: 0,
  listener: null as ((a: MicAnalysis) => void) | null,
  chroma: false,
}

export function resetSim() {
  sim.now = 0
  sim.listener = null
  sim.chroma = false
}

const silentPitch = (time: number, midi: number | null): PitchReading => ({
  time,
  hz: midi === null ? null : 440 * 2 ** ((midi - 69) / 12),
  note: null,
  midi,
  cents: midi === null ? null : 0,
  clarity: midi === null ? 0 : 1,
  rms: midi === null ? 0 : 0.1,
  gateOpen: midi !== null,
})

/** One analysis frame. */
export function frame(
  time: number,
  options: {
    midi?: number | null
    onset?: number | null
    chroma?: ArrayLike<number> | null
    rms?: number
  } = {},
): MicAnalysis {
  const midi = options.midi ?? null
  return {
    time,
    rms: options.rms ?? (midi !== null || options.chroma ? 0.1 : 0),
    gateOpen: midi !== null || !!options.chroma,
    pitch: silentPitch(time, midi),
    onset: options.onset ?? null,
    chroma: options.chroma ? Float32Array.from(options.chroma) : null,
  }
}

/** Sends frames every 10 ms from `from` to `to` (seconds), built by `at(t)`. */
export function stream(from: number, to: number, at: (t: number) => MicAnalysis) {
  for (let t = from; t < to - 1e-9; t += 0.01) {
    const time = Math.round(t * 1000) / 1000
    sim.now = time
    sim.listener?.(at(time))
  }
}

export const useMicMock = {
  useMicAnalysis: (listener: (a: MicAnalysis) => void, options: { enabled?: boolean } = {}) => {
    sim.listener = options.enabled === false ? null : listener
  },
}

export const micGateMock = {
  MicGate: ({ children }: { children: ReactNode }) => <>{children}</>,
}

export const micClockMock = {
  micTimeToBeat: (t: number) => t,
  micTimeToTransport: (t: number) => t,
  currentCompensation: () => 0,
}
