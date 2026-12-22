/**
 * E6-08 — The clock a rhythm exercise runs on: the shared metronome (E4-05),
 * which counts in and clicks the beat on the audio clock. Without Web Audio the
 * exercise still runs, silently, on the page clock.
 */
import { metronome } from '@/audio/metronome'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'

export interface RhythmClock {
  /** Counts in and keeps the beat; resolves once the downbeat time is fixed. */
  start(options: { bpm: number; beatsPerMeasure: number; countInMeasures: number }): Promise<void>
  /** Seconds since the downbeat (negative during the count-in); null before start. */
  transport(): number | null
  /** Seconds between a click being scheduled and being heard. */
  latency(): number
  stop(): void
}

const pageSeconds = () => performance.now() / 1000

export function createRhythmClock(): RhythmClock {
  let silentDownbeat: number | null = null
  let started = false
  let run = 0
  return {
    async start({ bpm, beatsPerMeasure, countInMeasures }) {
      const token = ++run
      const store = useMetronomeStore.getState()
      store.configure({ bpm, beatsPerMeasure })
      const downbeat = await store.countInThen(countInMeasures)
      // Stopped (the step closed) while the audio was starting.
      if (token !== run) {
        if (downbeat !== undefined) store.stop()
        return
      }
      started = true
      if (downbeat === undefined) {
        // No audio: same timing, no clicks.
        silentDownbeat = pageSeconds() + 0.1 + (countInMeasures * beatsPerMeasure * 60) / bpm
      }
    },
    transport() {
      if (!started) return null
      if (silentDownbeat !== null) return pageSeconds() - silentDownbeat
      return metronome.getTransportTime()
    },
    latency: () => (silentDownbeat !== null ? 0 : metronome.outputLatency()),
    stop() {
      run++
      if (started && silentDownbeat === null) useMetronomeStore.getState().stop()
      started = false
      silentDownbeat = null
    },
  }
}
