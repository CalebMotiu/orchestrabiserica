import { describe, expect, it, vi } from 'vitest'

vi.mock('@/audio/engine', () => ({ getMetronomeOutput: async () => undefined }))

import type { SequenceTimers } from '@/audio/engine'
import { createMetronome, type MetronomeOutput } from '@/audio/metronome'
import { createMetronomeStore } from './metronomeStore'

function setup() {
  const clock = { t: 0 }
  const clicks: { kind: string; when: number }[] = []
  const output: MetronomeOutput = {
    now: () => clock.t,
    latency: () => 0,
    click: (kind, when) => clicks.push({ kind, when }),
  }
  let loop: (() => void) | undefined
  const timeouts = new Map<number, { due: number; fn: () => void }>()
  let id = 0
  const timers: SequenceTimers = {
    setInterval: (fn) => ((loop = fn), 'loop'),
    clearInterval: () => (loop = undefined),
    setTimeout: (fn, ms) => (timeouts.set(++id, { due: clock.t + ms / 1000, fn }), id),
    clearTimeout: (i) => timeouts.delete(i as number),
  }
  const metronome = createMetronome({ output: async () => output, timers })
  const store = createMetronomeStore(metronome)
  const run = (seconds: number) => {
    const end = clock.t + seconds
    while (clock.t < end - 1e-9) {
      clock.t += 0.025
      loop?.()
      for (const [k, t] of [...timeouts].sort((a, b) => a[1].due - b[1].due))
        if (t.due <= clock.t + 1e-9) {
          timeouts.delete(k)
          t.fn()
        }
    }
  }
  return { store, metronome, clicks, run }
}

describe('metronome store', () => {
  it('starts with 80 BPM in 4/4, accent on, clicks on, no count-in', () => {
    const { store } = setup()
    expect(store.getState()).toMatchObject({
      bpm: 80,
      beatsPerMeasure: 4,
      accentFirst: true,
      clicksOn: true,
      countInOn: false,
      running: false,
      beat: null,
    })
  })

  it('follows the beat while running and clears it on stop', async () => {
    const { store, run } = setup()
    await store.getState().start()
    expect(store.getState().running).toBe(true)
    run(0.15) // first beat at 0.1 s
    expect(store.getState().beat).toBe(0)
    run(0.75) // 80 BPM: next beat at 0.85 s
    expect(store.getState().beat).toBe(1)
    expect(store.getState().beatCount).toBe(2)
    store.getState().stop()
    expect(store.getState()).toMatchObject({ running: false, beat: null })
  })

  it('counts in one measure when the count-in is on', async () => {
    const { store, run } = setup()
    store.getState().setCountInOn(true)
    store.getState().setBpm(120)
    await store.getState().start()
    run(0.15)
    expect(store.getState().countIn).toBe(4)
    run(1.5)
    expect(store.getState().countIn).toBe(1)
    run(0.5)
    expect(store.getState().countIn).toBeNull()
    expect(store.getState().beat).toBe(0)
  })

  it('countInThen resolves with the downbeat time for an exercise', async () => {
    const { store } = setup()
    store.getState().configure({ bpm: 60, beatsPerMeasure: 3 })
    expect(await store.getState().countInThen()).toBeCloseTo(3.1)
  })

  it('"Metronom" off still clicks the count-in, then only shows the beat', async () => {
    const { store, clicks, run } = setup()
    store.getState().setClicksOn(false)
    store.getState().configure({ bpm: 120, beatsPerMeasure: 2 })
    await store.getState().countInThen(1)
    run(3)
    expect(clicks).toHaveLength(2)
    expect(store.getState().beat).not.toBeNull()
  })

  it('passes tempo and settings changes to the running metronome', async () => {
    const { store, metronome } = setup()
    await store.getState().start()
    store.getState().setBpm(300)
    expect(store.getState().bpm).toBe(200)
    expect(metronome.settings().bpm).toBe(200)
    store.getState().setBeatsPerMeasure(3)
    store.getState().setAccentFirst(false)
    expect(metronome.settings()).toEqual({ bpm: 200, beatsPerMeasure: 3, accentFirst: false })
  })

  it('toggle starts and stops; the panel opens and closes', async () => {
    const { store } = setup()
    await store.getState().toggle()
    expect(store.getState().running).toBe(true)
    await store.getState().toggle()
    expect(store.getState().running).toBe(false)
    store.getState().openPanel()
    expect(store.getState().panelOpen).toBe(true)
    store.getState().closePanel()
    expect(store.getState().panelOpen).toBe(false)
  })

  it('is not left "running" when audio is unavailable', async () => {
    const store = createMetronomeStore(createMetronome({ output: async () => undefined }))
    await store.getState().start()
    expect(store.getState().running).toBe(false)
  })
})
