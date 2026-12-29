/**
 * E10-04/09 — The score transport: play, pause, tempo, count-in, restart, jump,
 * per-part mute and solo.
 *
 * One clock. The shared metronome runs on the audio clock; the score position is
 * `origin + metronome beat`, and every part's sound is scheduled from the same
 * downbeat. So scrolling, clicks and notes cannot drift apart: they are all derived
 * from the same audio time (within a few ms, far under the 30 ms the spec asks).
 * The picture follows what is *heard*: audio time minus the output latency.
 *
 * A tempo change, a jump or a mute while playing re-starts the transport at the
 * current position (no count-in), because notes are scheduled at a fixed tempo.
 */
import type { PlaybackHandle, TimelineItem, SequenceOptions } from '@/audio/engine'
import type { ScoreModel, ScorePart } from './model'
import { effectiveBpm, measureAt, metronomeBeats, timelineFrom } from './timeline'

export type TransportStatus = 'idle' | 'counting' | 'playing' | 'paused' | 'ended'

export interface TransportState {
  status: TransportStatus
  /** Tempo slider, 25–150 (% of the written tempo). */
  percent: number
  /** Beats per minute actually playing. */
  bpm: number
  metronomeOn: boolean
  countInOn: boolean
  /** Part ids that are silent. */
  muted: readonly string[]
  /** Part id heard alone, or null. */
  solo: string | null
  /** Beat where it will start from / stopped at. */
  beat: number
  /** Part of the piece that plays: first and last measure (play-order index, inclusive). */
  from: number
  to: number
}

/** What the transport needs from the metronome and the sound engine. */
export interface TransportDeps {
  metronome: {
    configure(settings: { bpm: number; beatsPerMeasure: number }): void
    setClicksOn(on: boolean): void
    /** Resolves with the audio time of the downbeat (undefined: no audio). */
    countInThen(measures: number): Promise<number | undefined>
    stop(): void
  }
  /** Fractional metronome beat heard at this moment (0 = downbeat, negative in the count-in), or null. */
  heardBeat(): number | null
  playTimeline(items: readonly TimelineItem[], options: SequenceOptions): PlaybackHandle
  setInterval(fn: () => void, ms: number): unknown
  clearInterval(id: unknown): void
}

type Listener = (state: TransportState) => void

export interface ScoreTransport {
  getState(): TransportState
  subscribe(listener: Listener): () => void
  /** Current score beat, for the animation loop (cheap, no allocation). */
  getBeat(): number
  play(): Promise<void>
  pause(): void
  toggle(): Promise<void>
  /** Back to the start, stopped. */
  restart(): void
  /** Jumps to the start of a measure (index in the play order); keeps playing if it was. */
  seekMeasure(index: number): void
  setPercent(percent: number): void
  /** Plays only measures from..to (0-based, inclusive); moves to the start of the range. */
  setRange(from: number, to: number): void
  setMetronomeOn(on: boolean): void
  setCountInOn(on: boolean): void
  toggleMute(partId: string): void
  setSolo(partId: string | null): void
  dispose(): void
}

export interface TransportOptions {
  /** Part used for measures and total length (they match across parts). */
  referencePart?: ScorePart
}

export function audibleParts(
  parts: readonly ScorePart[],
  muted: readonly string[],
  solo: string | null,
): ScorePart[] {
  if (solo !== null) return parts.filter((p) => p.id === solo)
  return parts.filter((p) => !muted.includes(p.id))
}

export function createScoreTransport(
  score: ScoreModel,
  deps: TransportDeps,
  voiceOf: (part: ScorePart) => SequenceOptions['voice'],
): ScoreTransport {
  const ref = score.parts[0]
  if (!ref) throw new Error('A score needs at least one part')
  const lastMeasure = ref.measures.length - 1
  const startOf = (measure: number) => ref.measures[measure]?.startBeat ?? 0
  const endOf = (measure: number) => {
    const m = ref.measures[measure]
    return m ? m.startBeat + m.beats : 0
  }
  const beatsPerMeasure = metronomeBeats(score.timeSig)

  let state: TransportState = {
    status: 'idle',
    percent: 100,
    bpm: effectiveBpm(score.bpm, 100),
    metronomeOn: true,
    countInOn: true,
    muted: [],
    solo: null,
    beat: 0,
    from: 0,
    to: lastMeasure,
  }
  const listeners = new Set<Listener>()
  let handles: PlaybackHandle[] = []
  /** Score beat at metronome beat 0. */
  let origin = 0
  /** Bumped on every start/stop so a late countInThen cannot resurrect a stopped run. */
  let run = 0
  let watcher: unknown

  const set = (patch: Partial<TransportState>) => {
    state = { ...state, ...patch }
    listeners.forEach((l) => l(state))
  }

  const silence = () => {
    run++
    handles.forEach((h) => h.stop())
    handles = []
    deps.metronome.stop()
    if (watcher !== undefined) deps.clearInterval(watcher)
    watcher = undefined
  }

  const getBeat = () => {
    if (state.status !== 'playing' && state.status !== 'counting') return state.beat
    const heard = deps.heardBeat()
    if (heard === null) return state.beat
    return Math.min(endOf(state.to), origin + Math.max(0, heard))
  }

  const watch = () => {
    watcher = deps.setInterval(() => {
      const beat = getBeat()
      if (state.status === 'counting' && (deps.heardBeat() ?? -1) >= 0) set({ status: 'playing' })
      if (beat >= endOf(state.to) - 1e-6 && state.status === 'playing') {
        silence()
        set({ status: 'ended', beat: endOf(state.to) })
      }
    }, 50)
  }

  async function begin(fromBeat: number, countInMeasures: number) {
    silence()
    const mine = run
    const bpm = effectiveBpm(score.bpm, state.percent)
    deps.metronome.configure({ bpm, beatsPerMeasure })
    deps.metronome.setClicksOn(state.metronomeOn)
    origin = fromBeat
    set({ status: countInMeasures > 0 ? 'counting' : 'playing', beat: fromBeat, bpm })
    const downbeat = await deps.metronome.countInThen(countInMeasures)
    if (mine !== run) return
    if (downbeat === undefined) {
      set({ status: 'paused' })
      return
    }
    const secondsPerBeat = 60 / bpm
    for (const part of audibleParts(score.parts, state.muted, state.solo)) {
      const limit = (endOf(state.to) - fromBeat) * secondsPerBeat
      const items = timelineFrom(part, secondsPerBeat, fromBeat).filter(
        (i) => i.start < limit - 1e-6,
      )
      if (items.length === 0) continue
      handles.push(deps.playTimeline(items, { voice: voiceOf(part), startAt: downbeat }))
    }
    watch()
  }

  /** Re-starts at the current position without a count-in, when it is playing. */
  const restartIfRunning = () => {
    if (state.status === 'playing' || state.status === 'counting') {
      const here = Math.min(getBeat(), endOf(state.to) - 1e-3)
      void begin(here, 0)
    }
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getBeat,
    async play() {
      if (state.status === 'playing' || state.status === 'counting') return
      const outside = state.beat < startOf(state.from) || state.beat >= endOf(state.to) - 1e-6
      const from = state.status === 'ended' || outside ? startOf(state.from) : state.beat
      await begin(from, state.countInOn ? 1 : 0)
    },
    pause() {
      if (state.status !== 'playing' && state.status !== 'counting') return
      const beat = getBeat()
      silence()
      set({ status: 'paused', beat })
    },
    async toggle() {
      if (state.status === 'playing' || state.status === 'counting') this.pause()
      else await this.play()
    },
    restart() {
      silence()
      set({ status: 'idle', beat: startOf(state.from) })
    },
    seekMeasure(index) {
      const m = ref.measures[Math.min(Math.max(0, index), ref.measures.length - 1)]
      const beat = m?.startBeat ?? 0
      if (state.status === 'playing' || state.status === 'counting') void begin(beat, 0)
      else set({ beat, status: state.status === 'ended' ? 'paused' : state.status })
    },
    setPercent(percent) {
      const clamped = Math.min(150, Math.max(25, Math.round(percent)))
      set({ percent: clamped, bpm: effectiveBpm(score.bpm, clamped) })
      restartIfRunning()
    },
    setRange(from, to) {
      const a = Math.min(Math.max(0, Math.round(from)), lastMeasure)
      const b = Math.min(Math.max(a, Math.round(to)), lastMeasure)
      const running = state.status === 'playing' || state.status === 'counting'
      set({ from: a, to: b, ...(running ? {} : { beat: startOf(a), status: 'idle' as const }) })
      if (running) void begin(startOf(a), 0)
    },
    setMetronomeOn(on) {
      set({ metronomeOn: on })
      deps.metronome.setClicksOn(on)
    },
    setCountInOn(on) {
      set({ countInOn: on })
    },
    toggleMute(partId) {
      set({
        muted: state.muted.includes(partId)
          ? state.muted.filter((p) => p !== partId)
          : [...state.muted, partId],
      })
      restartIfRunning()
    },
    setSolo(partId) {
      set({ solo: state.solo === partId ? null : partId })
      restartIfRunning()
    },
    dispose() {
      silence()
    },
  }
}

/** Measure number to show: 1-based index in the play order. */
export function measureNumberAt(part: ScorePart, beat: number): number {
  return measureAt(part, beat) + 1
}
