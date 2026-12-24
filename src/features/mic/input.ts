/**
 * E7-01 — Microphone access and the audio input service.
 *
 * - Raw input: echo cancellation, noise suppression and auto gain are off, so a
 *   plucked string reaches the analysis as it sounds.
 * - Same AudioContext as the sound engine and the metronome (audio/engine), so
 *   mic times and beat times are on one clock.
 * - An AudioWorklet copies the input in small chunks; they are assembled into
 *   2048-sample frames, a new one every 512 samples (./frames). An AnalyserNode
 *   is also attached (level meter, waveform in /dev/mic) and stands in for the
 *   worklet on browsers without AudioWorklet.
 * - States: idle → asking → granted | denied | unsupported. stop() ends the
 *   tracks, so the phone's mic indicator turns off when the screen is left.
 * - The first second after the mic starts measures the room noise (E7-08).
 *
 * The browser parts are injected (MicDeps), so the flow is unit-tested.
 */
import { getAudioContext, setAudioSessionType, unlockAudio } from '@/audio/engine'
import { rms } from './dsp/fft'
import { createFrameAssembler, HOP_SIZE, type MicFrame } from './frames'
import { AMBIENT_SECONDS, ambientLevel } from './noise'

export type MicStatus = 'idle' | 'asking' | 'granted' | 'denied' | 'unsupported'

/**
 * Why the mic is not available:
 * insecure (http), noApi (old browser), noDevice (no microphone),
 * blocked (permission refused), busy (used by another app), failed (anything else).
 */
export type MicProblem = 'insecure' | 'noApi' | 'noDevice' | 'blocked' | 'busy' | 'failed'

export interface MicState {
  status: MicStatus
  problem: MicProblem | null
  sampleRate: number | null
  /** Room noise (RMS) measured in the first second; null until measured. */
  ambientRms: number | null
  /** Name of the browser's error (e.g. NotAllowedError), for the help screen. */
  errorName: string | null
}

/** What the browser says before asking: lets a granted mic skip the explainer. */
export type MicPermission = 'granted' | 'denied' | 'prompt' | 'unknown'

export const MIC_CONSTRAINTS: MediaStreamConstraints = {
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 1,
  },
  video: false,
}

/** The audio graph behind the mic: chunks of samples out, and a way to take it down. */
export interface MicGraph {
  analyser: AnalyserNode | null
  disconnect(): void
}

export interface MicDeps {
  secure: () => boolean
  getUserMedia: ((constraints: MediaStreamConstraints) => Promise<MediaStream>) | undefined
  context: () => AudioContext | undefined
  /** Starts audio inside the tap (iOS); called before any await. */
  unlock: () => void
  setSession: (type: 'playback' | 'play-and-record') => void
  /** Wires the stream into the context; `onChunk` gets samples and the audio time after the last one. */
  connect: (
    context: AudioContext,
    stream: MediaStream,
    onChunk: (samples: Float32Array, endTime: number) => void,
  ) => Promise<MicGraph>
  queryPermission: () => Promise<MicPermission>
}

export interface MicInput {
  state(): MicState
  subscribe(listener: (state: MicState) => void): () => void
  /** Asks for the mic (call it from a tap). Resolves with the resulting status. */
  start(): Promise<MicStatus>
  /** Stops the tracks and the graph. Safe to call any time. */
  stop(): void
  /** Analysis frames, while granted. The frame object is reused between calls. */
  onFrame(listener: (frame: MicFrame) => void): () => void
  /** Level (RMS) of the newest hop, for meters. */
  level(): number
  analyser(): AnalyserNode | null
  /** Audio-clock time now (the clock frames are stamped with). */
  now(): number
  permission(): Promise<MicPermission>
}

const INITIAL: MicState = {
  status: 'idle',
  problem: null,
  sampleRate: null,
  ambientRms: null,
  errorName: null,
}

function errorLabel(error: unknown): string {
  if (error instanceof Error || error instanceof DOMException) return error.name || 'Error'
  return 'Unknown'
}

/** Maps a getUserMedia error to a status and a problem. */
export function classifyError(error: unknown): { status: MicStatus; problem: MicProblem } {
  const name = error instanceof Error || error instanceof DOMException ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return { status: 'denied', problem: 'blocked' }
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return { status: 'unsupported', problem: 'noDevice' }
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return { status: 'denied', problem: 'busy' }
    default:
      return { status: 'denied', problem: 'failed' }
  }
}

export function createMicInput(deps: MicDeps): MicInput {
  let state: MicState = INITIAL
  const listeners = new Set<(state: MicState) => void>()
  const frameListeners = new Set<(frame: MicFrame) => void>()
  let run = 0
  let stream: MediaStream | null = null
  let graph: MicGraph | null = null
  let context: AudioContext | null = null
  let lastLevel = 0
  let ambientLevels: number[] = []
  let ambientUntil = Infinity

  const set = (patch: Partial<MicState>) => {
    state = { ...state, ...patch }
    listeners.forEach((l) => l(state))
  }

  const release = () => {
    graph?.disconnect()
    graph = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    lastLevel = 0
  }

  const onFrame = (frame: MicFrame) => {
    lastLevel = rms(frame.hop)
    if (state.ambientRms === null) {
      if (ambientUntil === Infinity) ambientUntil = frame.time + AMBIENT_SECONDS
      ambientLevels.push(lastLevel)
      if (frame.time >= ambientUntil) set({ ambientRms: ambientLevel(ambientLevels) })
    }
    frameListeners.forEach((l) => l(frame))
  }

  const input: MicInput = {
    state: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },

    async start() {
      if (state.status === 'granted' || state.status === 'asking') return state.status
      const token = ++run
      if (!deps.secure()) {
        set({ status: 'unsupported', problem: 'insecure' })
        return 'unsupported'
      }
      const ctx = deps.context()
      if (!deps.getUserMedia || !ctx) {
        set({ status: 'unsupported', problem: 'noApi' })
        return 'unsupported'
      }
      // Inside the tap: start audio now, before awaiting anything (iOS).
      deps.unlock()
      set({ status: 'asking', problem: null, errorName: null })
      let media: MediaStream
      try {
        media = await deps.getUserMedia(MIC_CONSTRAINTS)
      } catch (error) {
        if (token !== run) return state.status
        const { status, problem } = classifyError(error)
        set({ status, problem, errorName: errorLabel(error) })
        return status
      }
      if (token !== run) {
        // Left the screen while the browser was asking.
        media.getTracks().forEach((t) => t.stop())
        return state.status
      }
      stream = media
      context = ctx
      deps.setSession('play-and-record')
      ambientLevels = []
      ambientUntil = Infinity
      const assembler = createFrameAssembler(ctx.sampleRate, onFrame)
      try {
        graph = await deps.connect(ctx, media, (samples, endTime) => {
          if (token === run) assembler.push(samples, endTime)
        })
      } catch {
        if (token === run) {
          release()
          deps.setSession('playback')
          set({ status: 'unsupported', problem: 'failed' })
        }
        return state.status
      }
      if (token !== run) {
        graph.disconnect()
        return state.status
      }
      // The track ends by itself if the mic is unplugged or the permission revoked.
      media.getTracks().forEach((track) =>
        track.addEventListener('ended', () => {
          if (token === run) input.stop()
        }),
      )
      set({ status: 'granted', problem: null, sampleRate: ctx.sampleRate, ambientRms: null })
      return 'granted'
    },

    stop() {
      run++
      const active = stream !== null || graph !== null
      release()
      if (active) deps.setSession('playback')
      if (state.status === 'granted' || state.status === 'asking') {
        set({ status: 'idle', problem: null, ambientRms: null })
      }
    },

    onFrame(listener) {
      frameListeners.add(listener)
      return () => frameListeners.delete(listener)
    },
    level: () => lastLevel,
    analyser: () => graph?.analyser ?? null,
    now: () => context?.currentTime ?? deps.context()?.currentTime ?? 0,
    permission: () => deps.queryPermission().catch(() => 'unknown' as const),
  }
  return input
}

// ---------------------------------------------------------------------------
// Browser wiring.

/** Posts the input in HOP_SIZE chunks with the audio time after the last sample. */
const WORKLET_SOURCE = `
class OrchestraMicTap extends AudioWorkletProcessor {
  constructor() { super(); this.size = ${HOP_SIZE}; this.buf = new Float32Array(this.size); this.n = 0 }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        this.buf[this.n++] = ch[i]
        if (this.n === this.size) {
          this.port.postMessage({ samples: this.buf, endTime: currentTime + (i + 1) / sampleRate }, [this.buf.buffer])
          this.buf = new Float32Array(this.size)
          this.n = 0
        }
      }
    }
    return true
  }
}
registerProcessor('orchestra-mic-tap', OrchestraMicTap)
`

const workletLoaded = new WeakSet<AudioContext>()

async function connectBrowser(
  ctx: AudioContext,
  stream: MediaStream,
  onChunk: (samples: Float32Array, endTime: number) => void,
): Promise<MicGraph> {
  const source = ctx.createMediaStreamSource(stream)
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 2048
  analyser.smoothingTimeConstant = 0
  source.connect(analyser)
  // Nodes must reach the destination to be pulled (Safari); this one is silent.
  const sink = ctx.createGain()
  sink.gain.value = 0
  sink.connect(ctx.destination)

  if (ctx.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
    if (!workletLoaded.has(ctx)) {
      const url = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: 'text/javascript' }))
      try {
        await ctx.audioWorklet.addModule(url)
        workletLoaded.add(ctx)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    const node = new AudioWorkletNode(ctx, 'orchestra-mic-tap', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 1,
      channelCountMode: 'explicit',
    })
    node.port.onmessage = (e: MessageEvent<{ samples: Float32Array; endTime: number }>) =>
      onChunk(e.data.samples, e.data.endTime)
    source.connect(node)
    node.connect(sink)
    return {
      analyser,
      disconnect() {
        node.port.onmessage = null
        source.disconnect()
        node.disconnect()
        analyser.disconnect()
        sink.disconnect()
      },
    }
  }

  // Fallback: read the analyser's newest samples about every hop.
  const buffer = new Float32Array(analyser.fftSize)
  let last = ctx.currentTime
  const id = setInterval(
    () => {
      const now = ctx.currentTime
      const fresh = Math.min(buffer.length, Math.round((now - last) * ctx.sampleRate))
      if (fresh <= 0) return
      last = now
      analyser.getFloatTimeDomainData(buffer)
      onChunk(buffer.slice(buffer.length - fresh), now)
    },
    (HOP_SIZE / ctx.sampleRate) * 1000,
  )
  source.connect(sink)
  return {
    analyser,
    disconnect() {
      clearInterval(id)
      source.disconnect()
      analyser.disconnect()
      sink.disconnect()
    },
  }
}

async function queryBrowserPermission(): Promise<MicPermission> {
  const permissions = globalThis.navigator?.permissions
  if (!permissions?.query) return 'unknown'
  const result = await permissions.query({ name: 'microphone' as PermissionName })
  return result.state
}

export const browserMicDeps: MicDeps = {
  secure: () => globalThis.isSecureContext !== false,
  get getUserMedia() {
    const media = globalThis.navigator?.mediaDevices
    return media?.getUserMedia ? (c: MediaStreamConstraints) => media.getUserMedia(c) : undefined
  },
  context: getAudioContext,
  unlock: () => void unlockAudio(),
  setSession: setAudioSessionType,
  connect: connectBrowser,
  queryPermission: queryBrowserPermission,
}

/** The app's one microphone. */
export const micInput = createMicInput(browserMicDeps)
