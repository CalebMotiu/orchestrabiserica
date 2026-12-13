/**
 * Engine tests with Tone.js and Web Audio mocked: they check which strings are
 * plucked, at which frequency, and at which audio-clock time.
 */
import { parse, toFrequency } from '@/core/pitch'
import { dur } from '@/core/rhythm'
import { seq } from '@/app/routes/dev/staffDemos'
import type { SequenceTimers } from './engine'

const fake = vi.hoisted(() => {
  const state = {
    plucks: [] as { synth: number; freq: number; seconds: number; time: number }[],
    releases: [] as { synth: number; time: number }[],
    synths: [] as { id: number; options: Record<string, number>; volume: { value: number } }[],
    volumes: [] as { db: number; ramps: number[] }[],
    setContext: [] as unknown[],
    connections: [] as [unknown, unknown][],
    /** Piano: sampler options, its notes, releases, and the effect chain built for it. */
    samplers: [] as { options: Record<string, unknown>; volume: { value: number } }[],
    pianoNotes: [] as { freq: number; seconds: number; time: number; velocity: number }[],
    pianoReleases: [] as { freq: number; time: number }[],
    pianoReleaseAll: [] as number[],
    effects: [] as { kind: string; options: Record<string, unknown> }[],
    /** Set to make the sample download fail. */
    failSamples: false,
  }
  class PluckSynth {
    id: number
    volume = { value: 0 }
    options: Record<string, number>
    constructor(options: Record<string, number>) {
      this.options = options
      this.id = state.synths.length
      state.synths.push(this)
    }
    connect() {
      return this
    }
    triggerAttackRelease(freq: number, seconds: number, time: number) {
      state.plucks.push({ synth: this.id, freq, seconds, time })
      return this
    }
    triggerRelease(time: number) {
      state.releases.push({ synth: this.id, time })
      return this
    }
  }
  class Volume {
    record: { db: number; ramps: number[] }
    volume: { rampTo: (db: number) => void }
    constructor(db: number) {
      const record = { db, ramps: [] as number[] }
      this.record = record
      state.volumes.push(record)
      this.volume = { rampTo: (v: number) => record.ramps.push(v) }
    }
    connect() {
      return this
    }
  }
  class Limiter {
    toDestination() {
      return this
    }
  }
  class Sampler {
    options: Record<string, unknown>
    volume = { value: 0 }
    constructor(options: Record<string, unknown>) {
      this.options = options
      state.samplers.push(this)
      // Samples "download" asynchronously, like the real thing.
      queueMicrotask(() => {
        if (state.failSamples) (options.onerror as (e: Error) => void)(new Error('offline'))
        else (options.onload as () => void)()
      })
    }
    connect() {
      return this
    }
    triggerAttackRelease(freq: number, seconds: number, time: number, velocity: number) {
      state.pianoNotes.push({ freq, seconds, time, velocity })
      return this
    }
    triggerRelease(freq: number, time: number) {
      state.pianoReleases.push({ freq, time })
      return this
    }
    releaseAll(time: number) {
      state.pianoReleaseAll.push(time)
      return this
    }
  }
  const effect = (kind: string) =>
    class {
      constructor(options: Record<string, unknown>) {
        state.effects.push({ kind, options })
      }
      connect() {
        return this
      }
    }
  return {
    state,
    module: {
      PluckSynth,
      Volume,
      Limiter,
      Sampler,
      Filter: effect('Filter'),
      Reverb: effect('Reverb'),
      setContext: (c: unknown) => state.setContext.push(c),
      connect: (from: unknown, to: unknown) => state.connections.push([from, to]),
    },
  }
})

vi.mock('tone', () => fake.module)

class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  state = 'suspended'
  currentTime = 10
  outputLatency = 0
  baseLatency = 0
  destination = {}
  buffersPlayed = 0
  sampleRate = 48000
  /** Click sources started: buffer length and start time. */
  sources: { length: number; at: number; to: unknown }[] = []
  gains: { gain: { value: number } }[] = []
  options?: AudioContextOptions
  constructor(options?: AudioContextOptions) {
    this.options = options
    FakeAudioContext.instances.push(this)
  }
  resume() {
    this.state = 'running'
    return Promise.resolve()
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length)
    return { length, getChannelData: () => data }
  }
  createGain() {
    const g = { gain: { value: 1 } }
    this.gains.push(g)
    return g
  }
  createBufferSource() {
    const source = {
      buffer: null as { length: number } | null,
      to: undefined as unknown,
      connect: (to: unknown) => {
        source.to = to
      },
      start: (at = 0) => {
        this.buffersPlayed++
        if (source.buffer && source.buffer.length > 1)
          this.sources.push({ length: source.buffer.length, at, to: source.to })
      },
    }
    return source
  }
}

type Engine = typeof import('./engine')
let engine: Engine

beforeEach(async () => {
  vi.resetModules()
  Object.assign(fake.state, {
    plucks: [],
    releases: [],
    synths: [],
    volumes: [],
    setContext: [],
    connections: [],
    samplers: [],
    pianoNotes: [],
    pianoReleases: [],
    pianoReleaseAll: [],
    effects: [],
    failSamples: false,
  })
  FakeAudioContext.instances = []
  vi.stubGlobal('AudioContext', FakeAudioContext)
  engine = await import('./engine')
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const ctx = () => FakeAudioContext.instances[0]!
const freq = (p: string) => toFrequency(parse(p))

describe('unlockAudio', () => {
  it('creates and resumes the context synchronously, then sets up Tone on it', async () => {
    const ready = engine.unlockAudio()
    // Synchronous part, inside the gesture:
    expect(FakeAudioContext.instances).toHaveLength(1)
    expect(ctx().options).toEqual({ latencyHint: 'interactive' })
    expect(ctx().state).toBe('running')
    expect(ctx().buffersPlayed).toBe(1)
    await ready
    expect(fake.state.setContext).toEqual([ctx()])
    expect(fake.state.synths).toHaveLength(engine.VOICES.mandolin.pool + engine.VOICES.guitar.pool)
  })

  it('reports its state', async () => {
    expect(engine.audioState()).toBe('idle')
    await engine.unlockAudio()
    expect(engine.audioState()).toBe('running')
    vi.stubGlobal('AudioContext', undefined)
    expect(engine.audioState()).toBe('unsupported')
  })

  it('reuses one context and one engine', async () => {
    await engine.unlockAudio()
    await engine.unlockAudio()
    expect(FakeAudioContext.instances).toHaveLength(1)
    expect(fake.state.setContext).toHaveLength(1)
    expect(ctx().buffersPlayed).toBe(1)
  })

  it('asks iOS to play even on silent (Audio Session API)', async () => {
    const audioSession = { type: 'auto' }
    vi.stubGlobal('navigator', { ...navigator, audioSession })
    await engine.unlockAudio()
    expect(audioSession.type).toBe('playback')
  })

  it('does nothing, without errors, when there is no Web Audio', async () => {
    vi.stubGlobal('AudioContext', undefined)
    expect(engine.isAudioSupported()).toBe(false)
    await expect(engine.unlockAudio()).resolves.toBeUndefined()
    await expect(engine.playNote(parse('A4'))).resolves.toBeUndefined()
    expect(fake.state.plucks).toEqual([])
  })

  it('unlocks on the first gesture and again after the system suspends audio', async () => {
    const target = new EventTarget()
    const cleanup = engine.installAudioUnlock(target)
    target.dispatchEvent(new Event('pointerdown'))
    expect(ctx().state).toBe('running')
    ctx().state = 'interrupted'
    target.dispatchEvent(new Event('touchend'))
    expect(ctx().state).toBe('running')
    cleanup()
    ctx().state = 'suspended'
    target.dispatchEvent(new Event('keydown'))
    expect(ctx().state).toBe('suspended')
  })
})

describe('playNote', () => {
  it('plucks one guitar string at the right frequency, just after now', async () => {
    await engine.playNote(parse('A4'), 1.5, { voice: 'guitar' })
    expect(fake.state.plucks).toEqual([
      {
        synth: engine.VOICES.mandolin.pool,
        freq: 440,
        seconds: 1.5,
        time: 10 + engine.START_DELAY,
      },
    ])
  })

  it('converts note values with the tempo', async () => {
    await engine.playNote(parse('C4'), dur('h'), { voice: 'guitar', bpm: 60 })
    expect(fake.state.plucks[0]?.seconds).toBe(2)
  })

  it('plays a mandolin note as a slightly detuned double course', async () => {
    await engine.playNote(parse('A4'), 1, { voice: 'mandolin' })
    const [a, b] = fake.state.plucks
    const cents = engine.VOICES.mandolin.courseDetuneCents
    expect(fake.state.plucks).toHaveLength(2)
    expect(a?.freq).toBeCloseTo(440 * 2 ** (-cents / 2 / 1200))
    expect(b?.freq).toBeCloseTo(440 * 2 ** (cents / 2 / 1200))
    expect(a?.time).toBe(b?.time)
  })

  it('cycles through the string pool', async () => {
    const size = engine.VOICES.guitar.pool
    for (let i = 0; i <= size; i++) await engine.playNote(parse('E2'), 1, { voice: 'guitar' })
    const used = fake.state.plucks.map((p) => p.synth)
    expect(new Set(used.slice(0, size)).size).toBe(size)
    expect(used[size]).toBe(used[0])
  })

  it('uses the default voice', async () => {
    engine.setDefaultVoice('guitar')
    await engine.playNote(parse('A4'))
    expect(fake.state.plucks).toHaveLength(1)
  })
})

describe('playChord', () => {
  const g = ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'].map(parse)

  it('strums down from the low string, spreadMs apart', async () => {
    await engine.playChord([...g].reverse(), { voice: 'guitar', spreadMs: 30 })
    const plucks = fake.state.plucks
    expect(plucks.map((p) => p.freq)).toEqual(['G2', 'B2', 'D3', 'G3', 'B3', 'G4'].map(freq))
    plucks.forEach((p, i) => expect(p.time).toBeCloseTo(10 + engine.START_DELAY + i * 0.03))
  })

  it('strums up from the high string', async () => {
    await engine.playChord(g, { voice: 'guitar', strum: 'up' })
    expect(fake.state.plucks[0]?.freq).toBeCloseTo(freq('G4'))
    expect(fake.state.plucks.at(-1)?.freq).toBeCloseTo(freq('G2'))
  })

  it('orders strums by pitch', () => {
    const order = engine.strumOrder(['E4', 'C4', 'G4'].map(parse), 'down').map((p) => p.step)
    expect(order).toEqual(['C', 'E', 'G'])
  })
})

describe('playSequence', () => {
  /** Timers driven by hand, with the fake audio clock. Timeouts fire when the clock reaches them. */
  function manual() {
    let fn: (() => void) | undefined
    let nextId = 1
    const timeouts = new Map<number, { due: number; fn: () => void }>()
    const timers: SequenceTimers = {
      setInterval: (f) => {
        fn = f
        return 0
      },
      clearInterval: () => {
        fn = undefined
      },
      setTimeout: (f, ms) => {
        const id = nextId++
        timeouts.set(id, { due: ctx().currentTime + ms / 1000, fn: f })
        return id
      },
      clearTimeout: (id) => {
        timeouts.delete(id as number)
      },
    }
    return {
      timers,
      timeouts,
      advance(seconds: number) {
        ctx().currentTime += seconds
        fn?.()
        for (const [id, t] of [...timeouts].sort((a, b) => a[1].due - b[1].due)) {
          if (t.due <= ctx().currentTime + 1e-9) {
            timeouts.delete(id)
            t.fn()
          }
        }
      },
      runToEnd() {
        for (let i = 0; i < 400 && (fn || timeouts.size > 0); i++) this.advance(0.025)
      },
    }
  }

  const scale16 = seq(
    'C4:8 D4:8 E4:8 F4:8 G4:8 A4:8 B4:8 C5:8 C5:8 B4:8 A4:8 G4:8 F4:8 E4:8 D4:8 C4:8',
  )

  it('schedules a 16-note melody at exact times on the audio clock', async () => {
    const t = manual()
    const handle = engine.playSequence(scale16, 120, { voice: 'guitar', timers: t.timers })
    await vi.waitFor(() => expect(fake.state.plucks.length).toBeGreaterThan(0))
    t.runToEnd()
    await handle.finished
    const start = 10 + engine.SEQUENCE_DELAY
    expect(fake.state.plucks).toHaveLength(16)
    fake.state.plucks.forEach((p, i) => {
      expect(p.time).toBeCloseTo(start + i * 0.25, 9) // eighths at 120 bpm
      expect(p.seconds).toBeCloseTo(0.25)
      expect(p.freq).toBeCloseTo(
        toFrequency(scale16[i]!.kind === 'note' ? scale16[i]!.pitches[0]! : parse('C4')),
      )
    })
  })

  it('never schedules more than one look-ahead window ahead', async () => {
    const t = manual()
    engine.playSequence(scale16, 120, { voice: 'guitar', timers: t.timers })
    await vi.waitFor(() => expect(fake.state.plucks.length).toBeGreaterThan(0))
    for (let i = 0; i < 40; i++) {
      t.advance(0.025)
      for (const p of fake.state.plucks)
        expect(p.time - ctx().currentTime).toBeLessThanOrEqual(0.1 + 1e-9)
    }
  })

  it('merges ties into one longer note and keeps rests silent', async () => {
    const t = manual()
    const handle = engine.playSequence(seq('C4:q~ C4:q r:q E4:q'), 60, {
      voice: 'guitar',
      timers: t.timers,
    })
    await vi.waitFor(() => expect(fake.state.plucks.length).toBeGreaterThan(0))
    t.runToEnd()
    await handle.finished
    const start = 10 + engine.SEQUENCE_DELAY
    expect(fake.state.plucks.map((p) => [p.freq, p.seconds, p.time - start])).toEqual([
      [freq('C4'), 2, 0],
      [freq('E4'), 1, 3],
    ])
  })

  it('reports every event (rests and tie continuations too) when it is heard', async () => {
    const t = manual()
    const seen: [number, number][] = []
    const handle = engine.playSequence(seq('C4:q~ C4:q r:q E4:q'), 60, {
      voice: 'guitar',
      timers: t.timers,
      onEvent: (i) => seen.push([i, ctx().currentTime]),
    })
    await vi.waitFor(() => expect(t.timeouts.size).toBeGreaterThan(0))
    t.runToEnd()
    await handle.finished
    const start = 10 + engine.SEQUENCE_DELAY
    expect(seen.map(([i]) => i)).toEqual([0, 1, 2, 3])
    // Fired on the 25 ms clock steps of the harness, right at each beat.
    seen.forEach(([, at], k) => {
      expect(at - start - k).toBeGreaterThanOrEqual(-1e-9)
      expect(at - start - k).toBeLessThan(0.026)
    })
  })

  it('finishes only after the last highlight, even with output latency', async () => {
    const t = manual()
    await engine.unlockAudio()
    ctx().outputLatency = 0.3
    const log: string[] = []
    const handle = engine.playSequence(seq('C4:8 D4:8'), 120, {
      voice: 'guitar',
      timers: t.timers,
      onEvent: (i) => log.push(`event ${i}`),
    })
    void handle.finished.then(() => log.push('finished'))
    await vi.waitFor(() => expect(t.timeouts.size).toBeGreaterThan(0))
    t.runToEnd()
    await handle.finished
    expect(log).toEqual(['event 0', 'event 1', 'finished'])
  })

  it('delays the highlight by the output latency (Bluetooth headphones)', async () => {
    const t = manual()
    await engine.unlockAudio()
    ctx().outputLatency = 0.2
    const seen: number[] = []
    engine.playSequence(seq('C4:q'), 60, {
      voice: 'guitar',
      timers: t.timers,
      onEvent: () => seen.push(ctx().currentTime),
    })
    await vi.waitFor(() => expect(t.timeouts.size).toBe(1))
    const [timeout] = [...t.timeouts.values()]
    expect(timeout?.due).toBeCloseTo(10 + engine.SEQUENCE_DELAY + 0.2)
  })

  it('cancels pending highlights on stop', async () => {
    const t = manual()
    const seen: number[] = []
    const handle = engine.playSequence(scale16, 120, {
      voice: 'guitar',
      timers: t.timers,
      onEvent: (i) => seen.push(i),
    })
    await vi.waitFor(() => expect(t.timeouts.size).toBeGreaterThan(0))
    handle.stop()
    expect(t.timeouts.size).toBe(0)
    t.runToEnd()
    expect(seen).toEqual([])
  })

  it('strums chord events low to high', async () => {
    const t = manual()
    engine.playSequence(seq('C4+E4+G4:h'), 60, {
      voice: 'guitar',
      timers: t.timers,
      strumSpreadMs: 10,
    })
    await vi.waitFor(() => expect(fake.state.plucks).toHaveLength(3))
    const [c, e, g] = fake.state.plucks
    expect([c?.freq, e?.freq, g?.freq]).toEqual([freq('C4'), freq('E4'), freq('G4')])
    expect((g?.time ?? 0) - (c?.time ?? 0)).toBeCloseTo(0.02)
  })

  it('stops: nothing more is scheduled, strings are damped, finished resolves', async () => {
    const t = manual()
    const handle = engine.playSequence(scale16, 120, { voice: 'guitar', timers: t.timers })
    await vi.waitFor(() => expect(fake.state.plucks.length).toBeGreaterThan(0))
    t.advance(0.3)
    const before = fake.state.plucks.length
    handle.stop()
    await handle.finished
    t.runToEnd()
    expect(fake.state.plucks).toHaveLength(before)
    expect(fake.state.releases.length).toBeGreaterThanOrEqual(engine.VOICES.guitar.pool)
  })

  it('can be stopped before the engine has loaded', async () => {
    const handle = engine.playSequence(scale16, 120, { voice: 'guitar' })
    handle.stop()
    await handle.finished
    await new Promise((r) => setTimeout(r, 0))
    expect(fake.state.plucks).toEqual([])
  })
})

describe('master volume', () => {
  it('maps 0–1 to dB with a perceptual taper', () => {
    expect(engine.volumeToDb(1)).toBe(0)
    expect(engine.volumeToDb(0.5)).toBeCloseTo(-12.04)
    expect(engine.volumeToDb(0)).toBe(-Infinity)
    expect(engine.volumeToDb(2)).toBe(0)
  })

  it('applies a volume set before audio starts', async () => {
    engine.setMasterVolume(0.5)
    await engine.unlockAudio()
    expect(fake.state.volumes[0]?.db).toBeCloseTo(-12.04)
  })

  it('ramps to a new volume while running, clamped to 0–1', async () => {
    await engine.unlockAudio()
    engine.setMasterVolume(0)
    engine.setMasterVolume(3)
    await Promise.resolve()
    await Promise.resolve()
    expect(fake.state.volumes[0]?.ramps).toEqual([-Infinity, 0])
    expect(engine.getMasterVolume()).toBe(1)
  })
})

describe('voiceFor', () => {
  it('maps instruments to voices', () => {
    expect(engine.voiceFor('mandolin')).toBe('mandolin')
    expect(engine.voiceFor('mandola')).toBe('mandolin')
    expect(engine.voiceFor('guitar')).toBe('guitar')
    expect(engine.voiceFor('bass')).toBe('guitar')
  })
})

describe('piano (default voice)', () => {
  it('loads 22 grand piano samples from public/audio/piano when audio is unlocked', async () => {
    await engine.unlockAudio()
    expect(fake.state.samplers).toHaveLength(1)
    const options = fake.state.samplers[0]?.options
    expect(options?.baseUrl).toBe('/audio/piano/')
    const urls = options?.urls as Record<string, string>
    expect(Object.keys(urls)).toHaveLength(22)
    expect(urls['A4']).toBe('A4.mp3')
    expect(urls['D#2']).toBe('Ds2.mp3')
    expect(urls['F#5']).toBe('Fs5.mp3')
    expect(options?.release).toBe(engine.PIANO.release)
  })

  it('warms the sound: gentle low-pass, then a small room reverb', async () => {
    await engine.unlockAudio()
    const [filter, reverb] = [...fake.state.effects].sort((a) => (a.kind === 'Filter' ? -1 : 1))
    expect(filter).toEqual({
      kind: 'Filter',
      options: expect.objectContaining({ type: 'lowpass', frequency: engine.PIANO.lowpassHz }),
    })
    expect(reverb?.kind).toBe('Reverb')
    expect(reverb?.options).toEqual(expect.objectContaining({ wet: engine.PIANO.reverbWet }))
    expect(engine.PIANO.lowpassHz).toBeLessThan(6000)
  })

  it('plays notes on the piano with a soft touch by default', async () => {
    await engine.playNote(parse('A4'), 1.2)
    expect(fake.state.plucks).toEqual([])
    expect(fake.state.pianoNotes).toEqual([
      { freq: 440, seconds: 1.2, time: 10 + engine.START_DELAY, velocity: engine.PIANO.velocity },
    ])
  })

  it('plays chords almost together (slightly rolled)', async () => {
    await engine.playChord(['C4', 'E4', 'G4'].map(parse))
    const times = fake.state.pianoNotes.map((n) => n.time)
    expect(times[2]! - times[0]!).toBeCloseTo((2 * engine.PIANO.chordSpreadMs) / 1000)
  })

  it('falls back to the guitar when the samples cannot load', async () => {
    fake.state.failSamples = true
    await engine.playNote(parse('A4'), 1)
    expect(fake.state.pianoNotes).toEqual([])
    expect(fake.state.plucks).toHaveLength(1)
    expect(fake.state.plucks[0]?.freq).toBe(440)
  })

  it('tries the samples again after a failed load', async () => {
    fake.state.failSamples = true
    await engine.playNote(parse('A4'), 1)
    fake.state.failSamples = false
    await engine.playNote(parse('A4'), 1)
    expect(fake.state.samplers).toHaveLength(2)
    expect(fake.state.pianoNotes).toHaveLength(1)
  })

  it('plays sequences on the piano and stops them cleanly', async () => {
    let fn: (() => void) | undefined
    const timers: SequenceTimers = {
      setInterval: (f) => {
        fn = f
        return 0
      },
      clearInterval: () => {
        fn = undefined
      },
      setTimeout: () => 0,
      clearTimeout: () => {},
    }
    const handle = engine.playSequence(seq('C4:8 D4:8 E4:8 F4:8'), 120, { timers })
    await vi.waitFor(() => expect(fake.state.pianoNotes.length).toBeGreaterThan(0))
    expect(fake.state.pianoNotes[0]?.time).toBeCloseTo(10 + engine.SEQUENCE_DELAY)
    handle.stop()
    await handle.finished
    expect(fake.state.pianoReleaseAll).toEqual([10])
    // The note queued ahead (C4 at +0.1 s) is released right where it would start.
    expect(fake.state.pianoReleases.map((r) => r.time)).toContain(fake.state.pianoNotes[0]?.time)
    fn?.()
  })
})

describe('metronome output (E4-05)', () => {
  it('plays wood-block clicks through the master volume at the given time', async () => {
    const out = await engine.getMetronomeOutput()
    expect(out?.now()).toBe(10)
    out?.click('accent', 10.5)
    out?.click('normal', 11)
    const c = ctx()
    expect(c.sources.map((s) => s.at)).toEqual([10.5, 11])
    expect(c.sources[0]?.length).toBe(Math.round(48000 * 0.09))
    // One shared click bus, connected once to the master volume.
    expect(c.gains).toHaveLength(1)
    expect(c.gains[0]?.gain.value).toBe(engine.CLICK_LEVEL)
    expect(c.sources.every((s) => s.to === c.gains[0])).toBe(true)
    expect(fake.state.connections.filter(([from]) => from === c.gains[0])).toHaveLength(1)
  })

  it('never starts a click in the past', async () => {
    const out = await engine.getMetronomeOutput()
    out?.click('normal', 9)
    expect(ctx().sources[0]?.at).toBe(10)
  })

  it('reports the output latency', async () => {
    await engine.unlockAudio()
    ctx().outputLatency = 0.12
    expect((await engine.getMetronomeOutput())?.latency()).toBe(0.12)
  })
})

describe('playSequence startAt (E4-05)', () => {
  it('starts on the given downbeat', async () => {
    let loop: (() => void) | undefined
    const timers: SequenceTimers = {
      setInterval: (f) => {
        loop = f
        return 0
      },
      clearInterval: () => {},
      setTimeout: () => 0,
      clearTimeout: () => {},
    }
    engine.playSequence(seq('C4:q'), 60, { voice: 'guitar', startAt: 10.6, timers })
    await vi.waitFor(() => expect(loop).toBeDefined())
    for (let i = 0; i < 40 && fake.state.plucks.length === 0; i++) {
      ctx().currentTime += 0.025
      loop?.()
    }
    expect(fake.state.plucks[0]?.time).toBeCloseTo(10.6)
  })

  it('a time already past starts right away', async () => {
    const timers: SequenceTimers = {
      setInterval: (f) => {
        f()
        return 0
      },
      clearInterval: () => {},
      setTimeout: () => 0,
      clearTimeout: () => {},
    }
    engine.playSequence(seq('C4:q'), 60, { voice: 'guitar', startAt: 3, timers })
    await vi.waitFor(() => expect(fake.state.plucks).toHaveLength(1))
    expect(fake.state.plucks[0]?.time).toBeCloseTo(10 + engine.SEQUENCE_DELAY)
  })
})
