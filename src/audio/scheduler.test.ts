import { createLookaheadScheduler, type Timers } from './scheduler'

/** Manual clock and timer: tick() advances the audio clock and fires the interval. */
function harness() {
  let time = 0
  let fn: (() => void) | undefined
  const timers: Timers = {
    setInterval: (f) => {
      fn = f
      return 1
    },
    clearInterval: () => {
      fn = undefined
    },
  }
  return {
    timers,
    now: () => time,
    advance(seconds: number) {
      time += seconds
      fn?.()
    },
    get active() {
      return fn !== undefined
    },
  }
}

describe('createLookaheadScheduler', () => {
  it('hands each item to the audio clock ahead of time, at its exact time', () => {
    const h = harness()
    const runs: [string, number][] = []
    const s = createLookaheadScheduler({
      startAt: 1,
      endAt: 2,
      now: h.now,
      lookahead: 0.1,
      timers: h.timers,
      items: [0, 0.25, 0.5, 0.75].map((at) => ({ at, run: (when) => runs.push([`${at}`, when]) })),
    })
    h.advance(0.9) // clock 0.9: horizon 1.0 → only the first item
    s.start()
    expect(runs).toEqual([['0', 1]])
    h.advance(0.2) // 1.1 → horizon 1.2: nothing new
    expect(runs).toHaveLength(1)
    h.advance(0.1) // 1.2 → horizon 1.3: second item at 1.25
    expect(runs.at(-1)).toEqual(['0.25', 1.25])
    expect(s.pending).toBe(2)
  })

  it('runs items in time order whatever the input order', () => {
    const h = harness()
    const order: number[] = []
    createLookaheadScheduler({
      startAt: 0,
      endAt: 1,
      now: h.now,
      lookahead: 5,
      timers: h.timers,
      items: [0.5, 0, 0.25].map((at) => ({ at, run: () => order.push(at) })),
    }).start()
    expect(order).toEqual([0, 0.25, 0.5])
  })

  it('stops scheduling when stopped', () => {
    const h = harness()
    const run = vi.fn()
    const s = createLookaheadScheduler({
      startAt: 0,
      endAt: 1,
      now: h.now,
      lookahead: 0.1,
      timers: h.timers,
      items: [
        { at: 0, run },
        { at: 0.5, run },
      ],
    })
    s.start()
    s.stop()
    expect(h.active).toBe(false)
    h.advance(1)
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('reports done once everything ran and the end time has passed', () => {
    const h = harness()
    const onDone = vi.fn()
    createLookaheadScheduler({
      startAt: 0,
      endAt: 1,
      now: h.now,
      lookahead: 0.1,
      timers: h.timers,
      onDone,
      items: [{ at: 0.5, run: () => {} }],
    }).start()
    h.advance(0.6)
    expect(onDone).not.toHaveBeenCalled()
    h.advance(0.5)
    expect(onDone).toHaveBeenCalledTimes(1)
    expect(h.active).toBe(false)
  })
})
