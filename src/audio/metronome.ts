/**
 * E4-05 — The one metronome shared by lessons, mic exercises and the score player.
 *
 * Runs on the audio clock with a look-ahead loop (like playSequence): every 25 ms
 * it queues the clicks due in the next 100 ms at exact audio times taken from a
 * tempo map (./tempo), so clicks never drift and a busy main thread cannot make
 * them late. Beat 0 is the downbeat after the count-in; count-in beats are
 * negative (-4, -3, -2, -1 for one 4/4 measure).
 *
 * We keep our own transport on the AudioContext clock instead of Tone.Transport:
 * the same clock the engine schedules notes on and the mic module timestamps
 * onsets with, and fully testable with an injected clock. getTransportTime() and
 * beatAt() give the mic module what it needs to compare onsets with beats.
 */
import type { ClickKind } from './click'
import { DEFAULT_INTERVAL_MS, DEFAULT_LOOKAHEAD } from './scheduler'
import { getMetronomeOutput, type SequenceTimers } from './engine'
import {
  BPM_DEFAULT,
  beatAtTime,
  changeTempo,
  clampBpm,
  createTempoMap,
  timeOfBeat,
  type TempoMap,
} from './tempo'

/** What the metronome needs from the audio engine. */
export interface MetronomeOutput {
  /** Audio-clock time, in seconds. */
  now(): number
  /** Seconds between scheduling a sound and hearing it. */
  latency(): number
  click(kind: ClickKind, when: number): void
}

export interface MetronomeSettings {
  bpm: number
  beatsPerMeasure: number
  accentFirst: boolean
}

/** Which beats click: all, only the count-in (then silent beats), or none. */
export type ClickMode = 'always' | 'countIn' | 'never'

export interface StartOptions extends Partial<MetronomeSettings> {
  /** Measures counted in before beat 0. Default 0. */
  countInMeasures?: number
  clicks?: ClickMode
}

export interface BeatEvent {
  type: 'beat'
  /** Beat number from the downbeat; negative during the count-in. */
  beat: number
  /** 0-based position in the measure. */
  inMeasure: number
  beatsPerMeasure: number
  /** During the count-in, the number to show (4, 3, 2, 1); otherwise null. */
  countIn: number | null
  accent: boolean
  /** Audio-clock time of the beat. */
  time: number
}

export type MetronomeEvent = BeatEvent | { type: 'start'; downbeat: number } | { type: 'stop' }

export interface Metronome {
  /** Starts (or restarts). Resolves with the downbeat time once timing is fixed. */
  start(options?: StartOptions): Promise<{ downbeat: number } | undefined>
  stop(): void
  /** Applies from the next beat (the interval after it uses the new tempo). */
  setBpm(bpm: number): void
  setBeatsPerMeasure(beats: number): void
  setAccentFirst(accent: boolean): void
  setClicks(mode: ClickMode): void
  isRunning(): boolean
  settings(): MetronomeSettings
  /** Seconds since the downbeat on the audio clock (negative in the count-in), or null. */
  getTransportTime(): number | null
  /** Fractional beat at an audio-clock time (0 = downbeat), or null when stopped. */
  beatAt(time: number): number | null
  /** Audio-clock time of a beat, or null when stopped. */
  timeOfBeat(beat: number): number | null
  /** Seconds between scheduling a click and hearing it; 0 when stopped. */
  outputLatency(): number
  /** Beat events arrive when the beat is heard (output latency included). */
  subscribe(listener: (event: MetronomeEvent) => void): () => void
}

export interface MetronomeDeps {
  output: () => Promise<MetronomeOutput | undefined>
  timers?: SequenceTimers
  lookahead?: number
  intervalMs?: number
  /** Delay before the first beat, giving the loop a head start. Default 0.1 s. */
  startDelay?: number
}

export const BEATS_PER_MEASURE = [2, 3, 4, 6] as const

/** A click more than this late (starved timer) is skipped instead of played late. */
const LATE_LIMIT = 0.03

const browserTimers: SequenceTimers = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof setTimeout>),
}

const clampBeats = (n: number) => Math.min(12, Math.max(1, Math.round(n) || 4))

export function createMetronome(deps: MetronomeDeps): Metronome {
  const timers = deps.timers ?? browserTimers
  const lookahead = deps.lookahead ?? DEFAULT_LOOKAHEAD
  const intervalMs = deps.intervalMs ?? DEFAULT_INTERVAL_MS
  const startDelay = deps.startDelay ?? 0.1

  const settings: MetronomeSettings = { bpm: BPM_DEFAULT, beatsPerMeasure: 4, accentFirst: true }
  let clicks: ClickMode = 'always'
  const listeners = new Set<(event: MetronomeEvent) => void>()

  // Per run
  let run = 0
  let out: MetronomeOutput | undefined
  let tempo: TempoMap | undefined
  let firstBeat = 0
  let nextBeat = 0
  let nextInMeasure = 0
  let loop: unknown
  const pending = new Set<unknown>()

  const emit = (event: MetronomeEvent) => listeners.forEach((l) => l(event))

  function tick() {
    if (!out || !tempo) return
    const now = out.now()
    const latency = out.latency()
    // After a freeze (phone call, tab in the background), rejoin the beat instead
    // of firing every missed beat at once.
    if (timeOfBeat(tempo, nextBeat) < now - LATE_LIMIT) {
      const resume = Math.ceil(beatAtTime(tempo, now - LATE_LIMIT))
      nextInMeasure = (nextInMeasure + (resume - nextBeat)) % settings.beatsPerMeasure
      nextBeat = resume
    }
    while (timeOfBeat(tempo, nextBeat) < now + lookahead) {
      const beat = nextBeat
      const time = timeOfBeat(tempo, beat)
      if (nextInMeasure >= settings.beatsPerMeasure) nextInMeasure = 0
      const inMeasure = nextInMeasure
      const accent = settings.accentFirst && inMeasure === 0
      const countingIn = beat < 0
      const audible = clicks === 'always' || (clicks === 'countIn' && countingIn)
      if (audible && time >= now - LATE_LIMIT) out.click(accent ? 'accent' : 'normal', time)
      const event: BeatEvent = {
        type: 'beat',
        beat,
        inMeasure,
        beatsPerMeasure: settings.beatsPerMeasure,
        countIn: countingIn ? -beat : null,
        accent,
        time,
      }
      const id = timers.setTimeout(
        () => {
          pending.delete(id)
          emit(event)
        },
        Math.max(0, (time + latency - now) * 1000),
      )
      pending.add(id)
      nextBeat = beat + 1
      nextInMeasure = inMeasure + 1
    }
  }

  function stop() {
    run++
    const wasRunning = tempo !== undefined
    if (loop !== undefined) timers.clearInterval(loop)
    loop = undefined
    pending.forEach((id) => timers.clearTimeout(id))
    pending.clear()
    tempo = undefined
    if (wasRunning) emit({ type: 'stop' })
  }

  return {
    async start(options = {}) {
      stop()
      const token = run
      if (options.bpm !== undefined) settings.bpm = clampBpm(options.bpm)
      if (options.beatsPerMeasure !== undefined)
        settings.beatsPerMeasure = clampBeats(options.beatsPerMeasure)
      if (options.accentFirst !== undefined) settings.accentFirst = options.accentFirst
      if (options.clicks !== undefined) clicks = options.clicks
      const output = await deps.output().catch(() => undefined)
      if (!output || token !== run) return undefined
      out = output
      const countInBeats =
        Math.max(0, Math.round(options.countInMeasures ?? 0)) * settings.beatsPerMeasure
      firstBeat = -countInBeats
      nextBeat = firstBeat
      nextInMeasure = 0
      tempo = createTempoMap(output.now() + startDelay, settings.bpm, firstBeat)
      const downbeat = timeOfBeat(tempo, 0)
      emit({ type: 'start', downbeat })
      loop = timers.setInterval(tick, intervalMs)
      tick()
      return { downbeat }
    },
    stop,
    setBpm(bpm) {
      settings.bpm = clampBpm(bpm)
      if (!tempo || !out) return
      // The next beat to be heard: it may already be queued (inside the look-ahead).
      const now = out.now()
      let from = nextBeat
      while (from - 1 >= firstBeat && timeOfBeat(tempo, from - 1) > now) from--
      tempo = changeTempo(tempo, settings.bpm, from)
    },
    setBeatsPerMeasure(beats) {
      settings.beatsPerMeasure = clampBeats(beats)
    },
    setAccentFirst(accent) {
      settings.accentFirst = accent
    },
    setClicks(mode) {
      clicks = mode
    },
    isRunning: () => tempo !== undefined,
    settings: () => ({ ...settings }),
    getTransportTime() {
      if (!tempo || !out) return null
      return out.now() - timeOfBeat(tempo, 0)
    },
    beatAt(time) {
      return tempo ? beatAtTime(tempo, time) : null
    },
    timeOfBeat(beat) {
      return tempo ? timeOfBeat(tempo, beat) : null
    },
    outputLatency: () => (tempo && out ? out.latency() : 0),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** The shared metronome instance used by the whole app. */
export const metronome = createMetronome({ output: getMetronomeOutput })

/** Seconds since the downbeat of the shared metronome, or null when it is stopped. */
export function getTransportTime(): number | null {
  return metronome.getTransportTime()
}
