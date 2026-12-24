/**
 * E7 — React access to the microphone: its state, its frames, the noise gate
 * and the live pitch (usePitch, E7-02).
 *
 * The screen that asks for the mic (MicGate) owns it and stops it when left;
 * everything inside only listens.
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { createMicAnalyzer, type MicAnalysis } from './analysis'
import type { MicFrame } from './frames'
import { micTimeToTransport } from './micClock'
import { micInput, type MicInput, type MicState } from './input'
import { gateFor } from './noise'
import { createPitchTracker, type PitchReading } from './pitch'

export function useMicState(mic: MicInput = micInput): MicState {
  return useSyncExternalStore(mic.subscribe, mic.state, mic.state)
}

/**
 * The noise gate as a function read on every frame: the sensitivity slider and
 * the room noise apply as soon as they change.
 */
export function useMicGate(mic: MicInput = micInput): () => number {
  return useCallback(
    () => gateFor(useSettingsStore.getState().micSensitivity, mic.state().ambientRms),
    [mic],
  )
}

/** Calls `listener` with every frame while the mic is on (and `enabled`). */
export function useMicFrames(
  listener: (frame: MicFrame) => void,
  enabled = true,
  mic: MicInput = micInput,
) {
  const ref = useRef(listener)
  useEffect(() => {
    ref.current = listener
  })
  useEffect(() => {
    if (!enabled) return
    return mic.onFrame((frame) => ref.current(frame))
  }, [enabled, mic])
}

/**
 * Runs `analyse` on every frame and shows its latest result at screen rate
 * (frames come ~90 times a second; the screen needs ~30).
 */
export function useFrameValue<T>(
  analyse: (frame: MicFrame) => T,
  enabled = true,
  intervalMs = 33,
  mic: MicInput = micInput,
): T | null {
  const [value, setValue] = useState<T | null>(null)
  const latest = useRef<{ value: T } | null>(null)
  useMicFrames(
    (frame) => {
      latest.current = { value: analyse(frame) }
    },
    enabled,
    mic,
  )
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => {
      if (latest.current) {
        setValue(latest.current.value)
        latest.current = null
      }
    }, intervalMs)
    return () => clearInterval(id)
  }, [enabled, intervalMs])
  return enabled ? value : null
}

/** E7-02 — The note being played right now: { hz, note, cents, clarity, rms }. */
export function usePitch(enabled = true, mic: MicInput = micInput): PitchReading | null {
  const { sampleRate } = useMicState(mic)
  const gate = useMicGate(mic)
  const [tracker, setTracker] = useState<{
    rate: number
    tracker: ReturnType<typeof createPitchTracker>
  } | null>(null)
  if (sampleRate && tracker?.rate !== sampleRate) {
    setTracker({ rate: sampleRate, tracker: createPitchTracker({ sampleRate, gate }) })
  }
  return useFrameValue(
    (frame) => tracker?.tracker.process(frame.samples, frame.time) ?? null,
    enabled && tracker !== null,
    33,
    mic,
  )
}

/**
 * Like usePitch, but the last pitch stays for `holdSeconds` after the sound
 * stops (a tuner needle that does not drop the moment the string fades).
 */
export function useHeldPitch(holdSeconds = 1.5, mic: MicInput = micInput): PitchReading | null {
  const { sampleRate } = useMicState(mic)
  const gate = useMicGate(mic)
  const [held, setHeld] = useState<{ rate: number; process: HeldPitch } | null>(null)
  if (sampleRate && held?.rate !== sampleRate) {
    setHeld({ rate: sampleRate, process: createHeldPitch(sampleRate, gate, holdSeconds) })
  }
  return useFrameValue((frame) => held?.process(frame) ?? null, held !== null, 33, mic)
}

type HeldPitch = (frame: MicFrame) => PitchReading | null

function createHeldPitch(sampleRate: number, gate: () => number, holdSeconds: number): HeldPitch {
  const tracker = createPitchTracker({ sampleRate, gate })
  let last: PitchReading | null = null
  return (frame) => {
    const reading = tracker.process(frame.samples, frame.time)
    if (reading.hz !== null) last = reading
    else if (last && frame.time - last.time > holdSeconds) last = null
    return last
  }
}

/** Level of the newest sound (RMS), at screen rate, for meters. */
export function useMicLevel(enabled = true, mic: MicInput = micInput): number {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => setLevel(mic.level()), 50)
    return () => clearInterval(id)
  }, [enabled, mic])
  return enabled ? level : 0
}

/**
 * Full analysis (level, pitch, onset, optional chroma) of every frame, for the
 * mic exercises. `onAnalysis` runs for each frame (~90 a second): keep it light.
 */
export function useMicAnalysis(
  onAnalysis: (analysis: MicAnalysis) => void,
  options: { enabled?: boolean; chroma?: boolean } = {},
  mic: MicInput = micInput,
) {
  const { enabled = true, chroma = false } = options
  const { sampleRate } = useMicState(mic)
  const gate = useMicGate(mic)
  const [analyzer, setAnalyzer] = useState<{
    key: string
    analyzer: ReturnType<typeof createMicAnalyzer>
  } | null>(null)
  const key = `${sampleRate}|${chroma}`
  if (sampleRate && analyzer?.key !== key) {
    setAnalyzer({ key, analyzer: createMicAnalyzer({ sampleRate, gate, chroma }) })
  }
  useMicFrames(
    (frame) => {
      if (analyzer) onAnalysis(analyzer.analyzer.process(frame))
    },
    enabled && analyzer !== null,
    mic,
  )
}

/**
 * E7-04 — Onsets as they are found: `onOnset(transportTime, audioTime)`, with
 * the transport time in seconds since the metronome's downbeat (latency taken
 * out), or null while the metronome is stopped.
 */
export function useOnsets(
  onOnset: (transportTime: number | null, audioTime: number) => void,
  enabled = true,
  mic: MicInput = micInput,
) {
  useMicAnalysis(
    (a) => {
      if (a.onset !== null) onOnset(micTimeToTransport(a.onset), a.onset)
    },
    { enabled },
    mic,
  )
}
