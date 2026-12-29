/**
 * E7-03/05/07 — The run of a mic exercise: tempo (the kid can lower it before
 * starting), count-in and beat on the shared metronome, pause, and "now" in
 * beats on the mic's clock (latency taken out), refreshed while running.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { metronome } from '@/audio/metronome'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { micInput } from '../input'
import { micTimeToBeat } from '../micClock'

export type RunPhase = 'idle' | 'counting' | 'running' | 'done'

/** How often "now" is refreshed while running (ms). */
const TICK_MS = 50
/** Lowest tempo the kid can choose. */
export const MIN_BPM = 40
export const BPM_STEP = 5

export interface MicRun {
  phase: RunPhase
  bpm: number
  setBpm(bpm: number): void
  /** Current beat on the mic's clock (0 = downbeat), or null when not running. */
  now: number | null
  /** Counts in and starts; resolves when running (false without audio). */
  start(): Promise<boolean>
  /** Stops and goes back to the start (pause). */
  stop(): void
  /** Stops for good: the exercise is over. */
  finish(): void
  /** Beat of an audio-clock time from the mic (latency taken out). */
  beatOf(time: number): number | null
}

export function useMicRun(options: {
  bpm: number
  beatsPerMeasure: number
  countInMeasures?: number
  /** Called on every tick while running, with the current beat (to end the run). */
  onTick?: (now: number) => void
}): MicRun {
  const { beatsPerMeasure, countInMeasures = 1 } = options
  const onTick = useRef(options.onTick)
  useEffect(() => {
    onTick.current = options.onTick
  })
  const [phase, setPhase] = useState<RunPhase>('idle')
  const [bpm, setBpmState] = useState(options.bpm)
  const [now, setNow] = useState<number | null>(null)
  const run = useRef(0)

  const setBpm = useCallback(
    (value: number) => setBpmState(Math.max(MIN_BPM, Math.min(options.bpm, Math.round(value)))),
    [options.bpm],
  )

  // The click is for the count-in only: through the speakers it reaches the mic and
  // is heard as a strum or as part of the chord. The beat dots keep showing the pulse.
  const clicksBefore = useRef<boolean | null>(null)
  const restoreClicks = useCallback(() => {
    if (clicksBefore.current === null) return
    useMetronomeStore.getState().setClicksOn(clicksBefore.current)
    clicksBefore.current = null
  }, [])

  // Leaving the exercise stops the metronome and gives the click setting back.
  useEffect(
    () => () => {
      run.current++
      useMetronomeStore.getState().stop()
      restoreClicks()
    },
    [restoreClicks],
  )

  useEffect(() => {
    if (phase !== 'running' && phase !== 'counting') return
    const id = setInterval(() => {
      const beat = micTimeToBeat(micInput.now())
      setNow(beat)
      if (beat !== null && phase === 'running') onTick.current?.(beat)
    }, TICK_MS)
    return () => clearInterval(id)
  }, [phase])

  const start = useCallback(async () => {
    const token = ++run.current
    const store = useMetronomeStore.getState()
    store.configure({ bpm, beatsPerMeasure })
    if (clicksBefore.current === null) clicksBefore.current = store.clicksOn
    store.setClicksOn(false)
    setPhase('counting')
    setNow(null)
    const downbeat = await store.countInThen(countInMeasures)
    if (token !== run.current) return false
    if (downbeat === undefined) {
      setPhase('idle')
      return false
    }
    setPhase('running')
    return true
  }, [bpm, beatsPerMeasure, countInMeasures])

  const stop = useCallback(() => {
    run.current++
    useMetronomeStore.getState().stop()
    restoreClicks()
    setPhase('idle')
    setNow(null)
  }, [restoreClicks])

  const finish = useCallback(() => {
    run.current++
    useMetronomeStore.getState().stop()
    restoreClicks()
    setPhase('done')
  }, [restoreClicks])

  const beatOf = useCallback((time: number) => micTimeToBeat(time, metronome), [])

  return { phase, bpm, setBpm, now, start, stop, finish, beatOf }
}
