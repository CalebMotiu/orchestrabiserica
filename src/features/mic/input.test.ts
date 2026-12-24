import { createMicInput, classifyError, MIC_CONSTRAINTS, type MicDeps } from './input'
import { createFrameAssembler, FRAME_SIZE, HOP_SIZE, type MicFrame } from './frames'
import { ambientLevel, gateFor, isTooNoisy, meterLevel, sensitivityGate } from './noise'
import { fromDb, toDb } from './dsp/fft'

function fakeTrack() {
  const listeners: (() => void)[] = []
  return {
    stopped: false,
    stop() {
      this.stopped = true
    },
    addEventListener: (_: string, fn: () => void) => listeners.push(fn),
    end: () => listeners.forEach((fn) => fn()),
  }
}

function setup(overrides: Partial<MicDeps> = {}) {
  const track = fakeTrack()
  const stream = { getTracks: () => [track] } as unknown as MediaStream
  let push: ((samples: Float32Array, endTime: number) => void) | undefined
  const disconnect = vi.fn()
  const ctx = { sampleRate: 48000, currentTime: 1 } as AudioContext
  const deps: MicDeps = {
    secure: () => true,
    getUserMedia: vi.fn(() => Promise.resolve(stream)),
    context: () => ctx,
    unlock: vi.fn(),
    setSession: vi.fn(),
    connect: vi.fn((_ctx, _stream, onChunk) => {
      push = onChunk
      return Promise.resolve({ analyser: null, disconnect })
    }),
    queryPermission: () => Promise.resolve('prompt'),
    ...overrides,
  }
  const mic = createMicInput(deps)
  return { mic, deps, track, disconnect, push: (s: Float32Array, t: number) => push?.(s, t) }
}

const named = (name: string) => Object.assign(new Error(name), { name })

describe('frame assembler', () => {
  it('makes a 2048-sample frame every 512 samples, stamped with the time of its last sample', () => {
    const frames: { time: number; last: number; first: number }[] = []
    const asm = createFrameAssembler(1000, (f: MicFrame) =>
      frames.push({ time: f.time, last: f.samples[FRAME_SIZE - 1] ?? 0, first: f.hop[0] ?? 0 }),
    )
    const ramp = Float32Array.from({ length: 1300 }, (_, i) => i)
    // 1300 samples ending at t = 2.0 s (sample rate 1000).
    asm.push(ramp.subarray(0, 128), 2 - (1300 - 128) / 1000)
    asm.push(ramp.subarray(128), 2)
    expect(frames).toHaveLength(2)
    expect(frames[0]).toEqual({ time: 2 - (1300 - 512) / 1000, last: 511, first: 0 })
    expect(frames[1]?.last).toBe(1023)
    expect(frames[1]?.first).toBe(512)
    expect(frames[1]?.time).toBeCloseTo(2 - (1300 - 1024) / 1000, 9)
  })

  it('keeps the older samples in the frame', () => {
    let frame: MicFrame | undefined
    const asm = createFrameAssembler(48000, (f) => (frame = f))
    for (let k = 0; k < 4; k++) asm.push(new Float32Array(HOP_SIZE).fill(k + 1), k)
    expect(frame?.samples[0]).toBe(1)
    expect(frame?.samples[FRAME_SIZE - 1]).toBe(4)
  })
})

describe('noise gate (E7-08)', () => {
  it('maps the sensitivity slider to −30 … −60 dBFS', () => {
    expect(toDb(sensitivityGate(0))).toBeCloseTo(-30)
    expect(toDb(sensitivityGate(0.5))).toBeCloseTo(-45)
    expect(toDb(sensitivityGate(1))).toBeCloseTo(-60)
  })

  it('raises the gate 10 dB above a noisy room, never lowers it', () => {
    expect(toDb(gateFor(0.5, fromDb(-50)))).toBeCloseTo(-40)
    expect(toDb(gateFor(0.5, fromDb(-70)))).toBeCloseTo(-45)
    expect(gateFor(0.5, null)).toBe(sensitivityGate(0.5))
  })

  it('takes a low percentile of the first second, so a note played right away is not "noise"', () => {
    const quiet = Array.from({ length: 80 }, () => 0.001)
    const pluck = Array.from({ length: 20 }, () => 0.2)
    expect(ambientLevel([...pluck, ...quiet])).toBe(0.001)
    expect(ambientLevel([])).toBeNull()
  })

  it('says when the room is too noisy', () => {
    expect(isTooNoisy(fromDb(-35))).toBe(true)
    expect(isTooNoisy(fromDb(-55))).toBe(false)
    expect(isTooNoisy(null)).toBe(false)
  })

  it('meter level is 0 at −60 dBFS and 1 at −10 dBFS', () => {
    expect(meterLevel(0)).toBe(0)
    expect(meterLevel(fromDb(-60))).toBeCloseTo(0)
    expect(meterLevel(fromDb(-35))).toBeCloseTo(0.5)
    expect(meterLevel(1)).toBe(1)
  })
})

describe('mic input (E7-01)', () => {
  it('asks with raw audio (no echo cancellation, noise suppression or auto gain)', async () => {
    const { mic, deps } = setup()
    await expect(mic.start()).resolves.toBe('granted')
    expect(deps.getUserMedia).toHaveBeenCalledWith(MIC_CONSTRAINTS)
    expect(MIC_CONSTRAINTS.audio).toMatchObject({
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    })
    expect(deps.unlock).toHaveBeenCalled()
    expect(deps.setSession).toHaveBeenCalledWith('play-and-record')
    expect(mic.state()).toMatchObject({ status: 'granted', sampleRate: 48000 })
  })

  it('goes idle → asking → granted', async () => {
    const { mic } = setup()
    const seen: string[] = []
    mic.subscribe((s) => seen.push(s.status))
    await mic.start()
    expect(seen).toEqual(['asking', 'granted'])
  })

  it('stops the tracks and the graph on stop (the mic indicator turns off)', async () => {
    const { mic, deps, track, disconnect } = setup()
    await mic.start()
    mic.stop()
    expect(track.stopped).toBe(true)
    expect(disconnect).toHaveBeenCalled()
    expect(deps.setSession).toHaveBeenLastCalledWith('playback')
    expect(mic.state().status).toBe('idle')
  })

  it('stops the tracks when the screen is left while the browser is still asking', async () => {
    let resolve: (s: MediaStream) => void = () => undefined
    const track = fakeTrack()
    const { mic, deps } = setup({
      getUserMedia: () => new Promise((r) => (resolve = r)),
    })
    const started = mic.start()
    expect(mic.state().status).toBe('asking')
    mic.stop()
    resolve({ getTracks: () => [track] } as unknown as MediaStream)
    await started
    expect(track.stopped).toBe(true)
    expect(deps.connect).not.toHaveBeenCalled()
    expect(mic.state().status).toBe('idle')
  })

  it('denied when the kid (or the browser) refuses', async () => {
    const { mic } = setup({ getUserMedia: () => Promise.reject(named('NotAllowedError')) })
    await expect(mic.start()).resolves.toBe('denied')
    expect(mic.state()).toMatchObject({ status: 'denied', problem: 'blocked' })
  })

  it('a retry after a refusal can succeed', async () => {
    let allow = false
    const { mic } = setup({
      getUserMedia: () =>
        allow
          ? Promise.resolve({ getTracks: () => [] } as unknown as MediaStream)
          : Promise.reject(named('NotAllowedError')),
    })
    await mic.start()
    allow = true
    await expect(mic.start()).resolves.toBe('granted')
  })

  it('unsupported without https, without getUserMedia or without a microphone', async () => {
    expect(await setup({ secure: () => false }).mic.start()).toBe('unsupported')
    const noApi = setup({ getUserMedia: undefined })
    await noApi.mic.start()
    expect(noApi.mic.state().problem).toBe('noApi')
    const noDevice = setup({ getUserMedia: () => Promise.reject(named('NotFoundError')) })
    await noDevice.mic.start()
    expect(noDevice.mic.state()).toMatchObject({ status: 'unsupported', problem: 'noDevice' })
  })

  it('classifies a mic used by another app as busy', () => {
    expect(classifyError(named('NotReadableError'))).toEqual({ status: 'denied', problem: 'busy' })
    expect(classifyError(new Error('?'))).toEqual({ status: 'denied', problem: 'failed' })
  })

  it('delivers frames while granted and measures the room in the first second', async () => {
    const { mic, push } = setup()
    const frames: number[] = []
    mic.onFrame((f) => frames.push(f.time))
    await mic.start()
    const hop = new Float32Array(HOP_SIZE).fill(0.01)
    const dt = HOP_SIZE / 48000
    for (let k = 1; k <= 100; k++) push(hop, 1 + k * dt)
    expect(frames).toHaveLength(100)
    expect(mic.level()).toBeCloseTo(0.01)
    expect(mic.state().ambientRms).toBeCloseTo(0.01)
    mic.stop()
    push(hop, 3)
    expect(frames).toHaveLength(100)
  })

  it('stops by itself when the track ends (mic unplugged, permission revoked)', async () => {
    const { mic, track } = setup()
    await mic.start()
    track.end()
    expect(mic.state().status).toBe('idle')
  })
})
