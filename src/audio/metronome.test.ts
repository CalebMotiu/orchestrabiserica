import { describe, expect, it } from 'vitest'
import type { SequenceTimers } from './engine'
import {
  createMetronome,
  type BeatEvent,
  type MetronomeEvent,
  type MetronomeOutput,
} from './metronome'

/** A fake audio clock with hand-driven timers: the 25 ms loop and the beat timeouts. */
function harness(options: { latency?: number; noOutput?: boolean } = {}) {
  const clock = { t: 50 }
  const clicks: { kind: string; when: number; at: number }[] = []
  const output: MetronomeOutput = {
    now: () => clock.t,
    latency: () => options.latency ?? 0,
    click: (kind, when) => clicks.push({ kind, when, at: clock.t }),
  }
  let loop: (() => void) | undefined
  let nextId = 1
  const timeouts = new Map<number, { due: number; fn: () => void }>()
  const timers: SequenceTimers = {
    setInterval: (fn) => {
      loop = fn
      return 'loop'
    },
    clearInterval: () => {
      loop = undefined
    },
    setTimeout: (fn, ms) => {
      const id = nextId++
      timeouts.set(id, { due: clock.t + ms / 1000, fn })
      return id
    },
    clearTimeout: (id) => {
      timeouts.delete(id as number)
    },
  }
  const metronome = createMetronome({
    output: async () => (options.noOutput ? undefined : output),
    timers,
  })
  const events: MetronomeEvent[] = []
  metronome.subscribe((e) => events.push(e))
  const fire = () => {
    for (const [id, t] of [...timeouts].sort((a, b) => a[1].due - b[1].due)) {
      if (t.due <= clock.t + 1e-9) {
        timeouts.delete(id)
        t.fn()
      }
    }
  }
  return {
    clock,
    clicks,
    events,
    timeouts,
    metronome,
    beats: () => events.filter((e): e is BeatEvent => e.type === 'beat'),
    /** Advances the clock in timer steps (default 25 ms, or a custom step function). */
    run(seconds: number, step: () => number = () => 0.025) {
      const end = clock.t + seconds
      while (clock.t < end - 1e-9) {
        clock.t = Math.min(end, clock.t + step())
        loop?.()
        fire()
      }
    },
  }
}

describe('metronome', () => {
  it('clicks exactly on every beat, accenting the first of each measure', async () => {
    const h = harness()
    const started = await h.metronome.start({ bpm: 120, beatsPerMeasure: 3 })
    expect(started?.downbeat).toBeCloseTo(50.1)
    h.run(3)
    expect(h.clicks.slice(0, 6).map((c) => c.kind)).toEqual([
      'accent',
      'normal',
      'normal',
      'accent',
      'normal',
      'normal',
    ])
    h.clicks.forEach((c, k) => expect(c.when).toBeCloseTo(50.1 + k * 0.5, 9))
  })

  it('without accent, every click is the same', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 100, accentFirst: false })
    h.run(2)
    expect(new Set(h.clicks.map((c) => c.kind))).toEqual(new Set(['normal']))
  })

  it('drifts less than 5 ms over 2 minutes, even with an irregular timer', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 97 })
    let seed = 7
    const jitter = () => {
      seed = (seed * 16807) % 2147483647
      return 0.01 + (seed / 2147483647) * 0.045 // 10–55 ms between wake-ups
    }
    h.run(121, jitter)
    const expected = (k: number) => 50.1 + (k * 60) / 97
    const last = h.clicks.length - 1
    expect(last).toBeGreaterThanOrEqual(194) // 2 minutes at 97 BPM
    const worst = Math.max(...h.clicks.map((c, k) => Math.abs(c.when - expected(k))))
    expect(worst).toBeLessThan(0.005)
    expect(worst).toBeLessThan(1e-9) // in fact exact
  })

  it('queues clicks at most one look-ahead window early, never late', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 200 })
    h.run(5)
    for (const c of h.clicks) {
      expect(c.when - c.at).toBeLessThanOrEqual(0.1 + 1e-9)
      expect(c.when).toBeGreaterThanOrEqual(c.at - 1e-9)
    }
  })

  it('skips clicks the timer woke up too late for, then keeps time', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 120 })
    h.run(0.2)
    h.clock.t += 1.2 // the tab was frozen for a moment
    h.run(1)
    const whens = h.clicks.map((c) => c.when)
    expect(whens).not.toContainEqual(expect.closeTo(50.6, 6))
    expect(whens).toContainEqual(expect.closeTo(51.6, 6))
    h.clicks.forEach((c) => expect(((c.when - 50.1) / 0.5) % 1).toBeCloseTo(0, 6))
  })

  it('after a long freeze, rejoins the beat without a burst of missed beats', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 120, beatsPerMeasure: 4 })
    h.run(0.2) // beats 0 (50.1) heard
    const before = h.beats().length
    h.clock.t += 10 // frozen for 10 s: 20 beats missed
    h.run(0.6)
    const after = h.beats().slice(before)
    expect(after.length).toBeLessThanOrEqual(3)
    // Still on the grid and in the right place in the measure.
    for (const b of after) {
      expect(((b.time - 50.1) / 0.5) % 1).toBeCloseTo(0, 6)
      expect(b.inMeasure).toBe(((b.beat % 4) + 4) % 4)
    }
  })

  describe('tempo changes apply on the next beat', () => {
    it('when the next beat is not queued yet', async () => {
      const h = harness()
      await h.metronome.start({ bpm: 60 })
      h.run(1.2) // beats at 50.1, 51.1 heard; next is 52.1 (not queued yet)
      h.metronome.setBpm(120)
      h.run(3)
      const whens = h.clicks.map((c) => c.when)
      expect(whens[2]).toBeCloseTo(52.1) // next beat where expected
      expect(whens[3]).toBeCloseTo(52.6) // then the new tempo
      expect(whens[4]).toBeCloseTo(53.1)
    })

    it('when the next beat is already queued', async () => {
      const h = harness()
      await h.metronome.start({ bpm: 60 })
      h.run(2.02) // now 52.02: the beat at 52.1 is already queued (window reaches 52.12)
      expect(h.clicks).toHaveLength(3)
      h.metronome.setBpm(120)
      h.run(2)
      const whens = h.clicks.map((c) => c.when)
      expect(whens[2]).toBeCloseTo(52.1)
      expect(whens[3]).toBeCloseTo(52.6)
    })

    it('keeps the range 40–200', async () => {
      const h = harness()
      await h.metronome.start({ bpm: 500 })
      expect(h.metronome.settings().bpm).toBe(200)
      h.metronome.setBpm(10)
      expect(h.metronome.settings().bpm).toBe(40)
    })
  })

  it('changing the measure applies from the next measure position', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 120, beatsPerMeasure: 4 })
    h.run(0.7) // beats 0,1 queued
    h.metronome.setBeatsPerMeasure(2)
    h.run(2)
    expect(h.clicks.slice(0, 6).map((c) => c.kind[0])).toEqual(['a', 'n', 'a', 'n', 'a', 'n'])
  })

  describe('count-in', () => {
    it('counts one measure 4, 3, 2, 1 before the downbeat', async () => {
      const h = harness()
      const started = await h.metronome.start({ bpm: 60, countInMeasures: 1 })
      expect(started?.downbeat).toBeCloseTo(54.1) // 4 beats after the start
      h.run(5)
      const beats = h.beats()
      expect(beats.slice(0, 5).map((b) => [b.beat, b.countIn])).toEqual([
        [-4, 4],
        [-3, 3],
        [-2, 2],
        [-1, 1],
        [0, null],
      ])
      expect(beats[4]?.time).toBeCloseTo(54.1)
      expect(h.clicks[0]?.kind).toBe('accent')
    })

    it('can click only during the count-in, keeping silent beats after', async () => {
      const h = harness()
      await h.metronome.start({
        bpm: 120,
        beatsPerMeasure: 3,
        countInMeasures: 1,
        clicks: 'countIn',
      })
      h.run(4)
      expect(h.clicks).toHaveLength(3)
      expect(h.beats().length).toBeGreaterThan(6)
    })

    it('reports transport time and beats relative to the downbeat', async () => {
      const h = harness()
      await h.metronome.start({ bpm: 60, countInMeasures: 1 })
      expect(h.metronome.getTransportTime()).toBeCloseTo(-4.1)
      h.run(5)
      expect(h.metronome.getTransportTime()).toBeCloseTo(0.9)
      expect(h.metronome.beatAt(55.35)).toBeCloseTo(1.25)
      expect(h.metronome.timeOfBeat(2)).toBeCloseTo(56.1)
    })
  })

  it('reports each beat when it is heard, output latency included', async () => {
    const h = harness({ latency: 0.15 })
    expect(h.metronome.outputLatency()).toBe(0)
    await h.metronome.start({ bpm: 120 })
    expect(h.metronome.outputLatency()).toBe(0.15)
    const heardAt: number[] = []
    h.metronome.subscribe((e) => e.type === 'beat' && heardAt.push(h.clock.t))
    h.run(2)
    heardAt.forEach((t, k) => {
      expect(t - (50.1 + k * 0.5 + 0.15)).toBeGreaterThanOrEqual(-1e-9)
      expect(t - (50.1 + k * 0.5 + 0.15)).toBeLessThan(0.026)
    })
  })

  it('stops cleanly: no more clicks or beat events, transport cleared', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 120 })
    h.run(1)
    h.metronome.stop()
    const n = h.clicks.length
    expect(h.timeouts.size).toBe(0)
    h.run(2)
    expect(h.clicks).toHaveLength(n)
    expect(h.events.at(-1)).toEqual({ type: 'stop' })
    expect(h.metronome.isRunning()).toBe(false)
    expect(h.metronome.getTransportTime()).toBeNull()
  })

  it('restarting resets the clock; a stop during start-up wins', async () => {
    const h = harness()
    await h.metronome.start({ bpm: 120 })
    h.run(1)
    await h.metronome.start({ bpm: 60 })
    expect(h.metronome.getTransportTime()).toBeCloseTo(-0.1)
    const pending = h.metronome.start()
    h.metronome.stop()
    expect(await pending).toBeUndefined()
    expect(h.metronome.isRunning()).toBe(false)
  })

  it('does nothing without Web Audio', async () => {
    const h = harness({ noOutput: true })
    expect(await h.metronome.start()).toBeUndefined()
    expect(h.metronome.isRunning()).toBe(false)
  })
})
