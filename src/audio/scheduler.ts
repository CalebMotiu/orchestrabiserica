/**
 * E4-04 — Look-ahead scheduler ("two clocks"): a coarse JS timer wakes up every
 * few ms and hands the audio clock everything due in the next window, so notes
 * land sample-accurately even when the main thread is busy, and playback can be
 * stopped at any moment without hundreds of notes already queued.
 *
 * Pure: the clock and timers are injected, so tests drive it deterministically.
 */

export interface SchedulerItem {
  /** Seconds from the start of playback. */
  at: number
  /** Called once, ahead of time, with the absolute audio-clock time to use. */
  run: (when: number) => void
}

export interface Timers {
  setInterval: (fn: () => void, ms: number) => unknown
  clearInterval: (id: unknown) => void
}

export interface LookaheadOptions {
  items: readonly SchedulerItem[]
  /** Audio-clock time of `at = 0`. */
  startAt: number
  /** Audio-clock time when playback is over (onDone fires after it). */
  endAt: number
  /** Current audio-clock time, in seconds. */
  now: () => number
  /** How far ahead to schedule, in seconds. Default 0.1. */
  lookahead?: number
  /** How often to wake up, in ms. Default 25. */
  intervalMs?: number
  timers?: Timers
  onDone?: () => void
}

export const DEFAULT_LOOKAHEAD = 0.1
export const DEFAULT_INTERVAL_MS = 25

const browserTimers: Timers = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
}

export interface LookaheadScheduler {
  start(): void
  stop(): void
  /** Items not handed to the audio clock yet. */
  readonly pending: number
}

export function createLookaheadScheduler(options: LookaheadOptions): LookaheadScheduler {
  const {
    startAt,
    endAt,
    now,
    lookahead = DEFAULT_LOOKAHEAD,
    intervalMs = DEFAULT_INTERVAL_MS,
    timers = browserTimers,
    onDone,
  } = options
  const queue = [...options.items].sort((a, b) => a.at - b.at)
  let next = 0
  let timer: unknown
  let running = false

  const stop = () => {
    if (timer !== undefined) timers.clearInterval(timer)
    timer = undefined
    running = false
  }

  const tick = () => {
    if (!running) return
    const horizon = now() + lookahead
    while (next < queue.length) {
      const item = queue[next]
      if (!item || startAt + item.at > horizon) break
      next++
      item.run(startAt + item.at)
    }
    if (next >= queue.length && now() >= endAt) {
      stop()
      onDone?.()
    }
  }

  return {
    start() {
      if (running) return
      running = true
      tick()
      if (running) timer = timers.setInterval(tick, intervalMs)
    },
    stop,
    get pending() {
      return queue.length - next
    },
  }
}
