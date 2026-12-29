/**
 * E4-04 — Audio engine: plays notes, chords and melodies.
 *
 * Default voice: a sampled acoustic grand piano (Salamander Grand Piano, CC-BY 3.0,
 * public/audio/piano/), softened with a gentle low-pass filter and a small room
 * reverb for a warm sound. Plucked mandolin and guitar voices are also available.
 *
 * - Tone.js is loaded lazily, the first time sound is needed.
 * - unlockAudio() must run inside a user gesture (iOS, Chrome autoplay rules). It
 *   creates and resumes the AudioContext synchronously, before any await, which
 *   is what iOS Safari requires; installAudioUnlock() wires it to the first tap.
 * - Voices are Karplus-Strong PluckSynths. PluckSynth plays one string at a time
 *   and cannot sit in a PolySynth, so each voice is a round-robin pool of them.
 * - Melodies use a look-ahead scheduler (./scheduler) on the audio clock.
 *
 * Pitches are SOUNDING pitches (E3-05).
 */
import type { InstrumentId } from '@/i18n/ro'
import { toFrequency, toMidi, type Pitch } from '@/core/pitch'
import { dur, scheduleEvents, toSeconds, type Duration, type MusicEvent } from '@/core/rhythm'
import { createLookaheadScheduler, type LookaheadScheduler, type Timers } from './scheduler'
import { renderClick, type ClickKind, type ClickSound } from './click'
import type { MetronomeOutput } from './metronome'

type ToneModule = typeof import('tone')
type PluckSynth = InstanceType<ToneModule['PluckSynth']>
type Sampler = InstanceType<ToneModule['Sampler']>
type Volume = InstanceType<ToneModule['Volume']>

export type PluckVoiceId = 'mandolin' | 'guitar'
/**
 * Recorded instruments for the score player: real acoustic guitar and a nylon-string
 * guitar played short and bright for the mandolin (no free mandolin samples exist).
 * Samples: Tone.js instruments, CC-BY 3.0 (public/audio/*\/LICENSE.txt).
 */
export type SampledVoiceId = 'guitarSampled' | 'mandolinSampled'
export type VoiceId = 'piano' | PluckVoiceId | SampledVoiceId

const isSampled = (voice: VoiceId): voice is SampledVoiceId =>
  voice === 'guitarSampled' || voice === 'mandolinSampled'

export const SAMPLED = {
  guitarSampled: {
    dir: 'guitar',
    notes: 'A2 As2 B2 C3 Cs3 D3 Ds3 E3 F3 Fs3 G3 Gs3 A3 As3 B3 C4 Cs4 D4 Ds4 E4 F4 Fs4 G4 Gs4',
    release: 0.8,
    lowpassHz: 5000,
    levelDb: 0,
    /** Longest a note rings, seconds. */
    maxRing: 4,
    velocity: 0.8,
  },
  mandolinSampled: {
    dir: 'mandolin',
    // Ds5: the recording named D5 in the source set is really a D♯5 (622 Hz, measured).
    notes: 'E2 Gs2 B2 D3 Fs3 A3 Cs4 E4 Gs4 B4 Ds5 Fs5 A5',
    release: 0.25,
    lowpassHz: 7500,
    levelDb: 2,
    maxRing: 0.7,
    velocity: 0.9,
  },
} as const

export interface VoiceSpec {
  /** Lowpass in the comb filter: higher = brighter. */
  dampening: number
  /** Comb feedback 0–1: higher = longer ring. */
  resonance: number
  /** Length of the noise burst, in periods: higher = more pick attack. */
  attackNoise: number
  /** Seconds to damp the string after the note ends. */
  release: number
  /** Detune between the two strings of a double course (cents); 0 = single string. */
  courseDetuneCents: number
  /** Voice level in dB, to balance the two voices. */
  levelDb: number
  /** Number of strings in the round-robin pool. */
  pool: number
}

/** Mandolin: bright, short, two detuned strings per note. Guitar: warmer, longer, single string. */
export const VOICES: Record<PluckVoiceId, VoiceSpec> = {
  mandolin: {
    dampening: 6500,
    resonance: 0.95,
    attackNoise: 1.5,
    release: 0.25,
    courseDetuneCents: 6,
    levelDb: -8,
    pool: 16,
  },
  guitar: {
    dampening: 2800,
    resonance: 0.985,
    attackNoise: 1,
    release: 0.6,
    courseDetuneCents: 0,
    levelDb: -5,
    pool: 12,
  },
}

/** Sample files: every third semitone (C, D♯, F♯, A) from A1 to C7; the sampler fills the gaps. */
const PIANO_FILES = [
  'A1',
  'C2',
  'Ds2',
  'Fs2',
  'A2',
  'C3',
  'Ds3',
  'Fs3',
  'A3',
  'C4',
  'Ds4',
  'Fs4',
  'A4',
  'C5',
  'Ds5',
  'Fs5',
  'A5',
  'C6',
  'Ds6',
  'Fs6',
  'A6',
  'C7',
] as const

/** Warm grand piano: soft velocity, rolled-off highs, a little room. */
export const PIANO = {
  baseUrl: `${import.meta.env.BASE_URL}audio/piano/`,
  /** Seconds the note fades after it ends (like lifting the key). */
  release: 1.4,
  /** 0–1; a softer touch sounds warmer. */
  velocity: 0.7,
  /** Low-pass cut-off: removes the hard, metallic top. */
  lowpassHz: 4200,
  reverbDecay: 2.2,
  reverbWet: 0.18,
  levelDb: -2,
  /** Chords are played almost together, slightly rolled. */
  chordSpreadMs: 12,
} as const

/** Sampler map: note name → file ('D#2' → 'Ds2.mp3'). */
export function pianoUrls(): Record<string, string> {
  return Object.fromEntries(PIANO_FILES.map((f) => [f.replace('s', '#'), `${f}.mp3`]))
}

/** Plucked voice matching an instrument (mandolin family → mandolin, others → guitar). */
export function voiceFor(instrument: InstrumentId): PluckVoiceId {
  return instrument === 'mandolin' || instrument === 'mandola' ? 'mandolin' : 'guitar'
}

/** 0–1 slider value → dB, with a perceptual (squared) taper. 0 is silence. */
export function volumeToDb(volume: number): number {
  const v = Math.min(1, Math.max(0, volume))
  return v === 0 ? -Infinity : 40 * Math.log10(v)
}

/** Small delay before an immediate note, so its attack is never in the past. */
export const START_DELAY = 0.02
/** Delay before a sequence starts, giving the scheduler a head start. */
export const SEQUENCE_DELAY = 0.1

interface Engine {
  tone: ToneModule
  context: AudioContext
  master: Volume
  pools: Record<PluckVoiceId, { synths: PluckSynth[]; next: number }>
  /** Metronome clicks, made on first use. */
  clicks?: { bus: GainNode; buffers: Partial<Record<ClickSound, Record<ClickKind, AudioBuffer>>> }
}

// ------------------------------------------------------------------ module state

let context: AudioContext | undefined
let enginePromise: Promise<Engine> | undefined
let pianoPromise: Promise<Sampler> | undefined
const sampledPromises: Partial<Record<SampledVoiceId, Promise<Sampler>>> = {}
let primed = false
let masterVolume = 0.8
let clickSound: ClickSound = 'wood'
let defaultVoice: VoiceId = 'piano'

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext

function audioContextClass(): AudioContextCtor | undefined {
  const g = globalThis as typeof globalThis & { webkitAudioContext?: AudioContextCtor }
  return g.AudioContext ?? g.webkitAudioContext
}

/**
 * Where audio stands: 'unsupported' (no Web Audio), 'idle' (no tap yet), or the
 * AudioContext state ('running', 'suspended', 'interrupted' on iOS…).
 */
export function audioState(): 'unsupported' | 'idle' | AudioContextState | 'interrupted' {
  if (!isAudioSupported()) return 'unsupported'
  return context ? context.state : 'idle'
}

/** True when the browser has Web Audio at all. */
export function isAudioSupported(): boolean {
  return audioContextClass() !== undefined
}

function getContext(): AudioContext | undefined {
  if (context) return context
  const Ctor = audioContextClass()
  if (!Ctor) return undefined
  context = new Ctor({ latencyHint: 'interactive' })
  return context
}

/** Old iOS only starts output after a buffer is played inside the gesture. */
function primeSilentBuffer(ctx: AudioContext) {
  if (primed) return
  primed = true
  const source = ctx.createBufferSource()
  source.buffer = ctx.createBuffer(1, 1, 22050)
  source.connect(ctx.destination)
  source.start(0)
}

/** 'playback' normally; 'play-and-record' while the microphone listens (E7-01). */
let sessionType: 'playback' | 'play-and-record' = 'playback'

/** iOS 17+: play even when the ring/silent switch is on silent (Audio Session API). */
function preferPlaybackSession() {
  const nav = globalThis.navigator as Navigator & { audioSession?: { type: string } }
  if (nav.audioSession) nav.audioSession.type = sessionType
}

/**
 * E7-01 — The mic needs the 'play-and-record' audio session on iOS (with
 * 'playback' the input is silent); back to 'playback' when it stops.
 */
export function setAudioSessionType(type: 'playback' | 'play-and-record') {
  sessionType = type
  preferPlaybackSession()
}

/**
 * The one AudioContext of the app, shared by sound, metronome and the mic
 * (E7-01), so mic times and beat times are on the same clock. Created on first
 * call; call unlockAudio() from a tap to make sure it runs.
 */
export function getAudioContext(): AudioContext | undefined {
  return getContext()
}

/**
 * Starts audio. Call it from a tap or key handler; the synchronous part (create,
 * resume, prime) is what the browser checks against the gesture. Resolves when
 * the engine is ready. Safe to call again (e.g. after iOS suspends the context).
 */
export function unlockAudio(): Promise<void> {
  const ctx = getContext()
  if (!ctx) return Promise.resolve()
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined)
  primeSilentBuffer(ctx)
  preferPlaybackSession()
  // Also fetch the piano samples now, so the first note plays without a wait.
  return loadEngine()
    .then((engine) => (defaultVoice === 'piano' ? loadPiano(engine) : undefined))
    .then(
      () => undefined,
      () => undefined,
    )
}

/**
 * Unlocks audio on every user gesture until it is running (and again whenever
 * the system suspends it, e.g. after a phone call). Returns a cleanup function.
 */
export function installAudioUnlock(target: EventTarget = document): () => void {
  const handler = () => {
    if (!context || context.state !== 'running') void unlockAudio()
  }
  const events = ['pointerdown', 'touchend', 'keydown'] as const
  events.forEach((e) => target.addEventListener(e, handler, { capture: true, passive: true }))
  return () => events.forEach((e) => target.removeEventListener(e, handler, { capture: true }))
}

function loadEngine(): Promise<Engine> {
  enginePromise ??= (async () => {
    const ctx = getContext()
    if (!ctx) throw new Error('Web Audio is not supported')
    const tone = await import('tone')
    tone.setContext(ctx)
    const limiter = new tone.Limiter(-1).toDestination()
    const master = new tone.Volume(volumeToDb(masterVolume)).connect(limiter)
    const pool = (voice: PluckVoiceId) => {
      const spec = VOICES[voice]
      const synths = Array.from({ length: spec.pool }, () => {
        const synth = new tone.PluckSynth({
          dampening: spec.dampening,
          resonance: spec.resonance,
          attackNoise: spec.attackNoise,
          release: spec.release,
        }).connect(master)
        synth.volume.value = spec.levelDb
        return synth
      })
      return { synths, next: 0 }
    }
    return {
      tone,
      context: ctx,
      master,
      pools: { mandolin: pool('mandolin'), guitar: pool('guitar') },
    }
  })()
  // Let a failed load be retried on the next call.
  enginePromise.catch(() => {
    enginePromise = undefined
  })
  return enginePromise
}

/** Loads the piano samples once: sampler → low-pass → reverb → master. */
function loadPiano(engine: Engine): Promise<Sampler> {
  pianoPromise ??= new Promise<Sampler>((resolve, reject) => {
    const { tone } = engine
    const reverb = new tone.Reverb({
      decay: PIANO.reverbDecay,
      wet: PIANO.reverbWet,
      preDelay: 0.01,
    }).connect(engine.master)
    const filter = new tone.Filter({
      type: 'lowpass',
      frequency: PIANO.lowpassHz,
      rolloff: -12,
      Q: 0.5,
    }).connect(reverb)
    const sampler: Sampler = new tone.Sampler({
      urls: pianoUrls(),
      baseUrl: PIANO.baseUrl,
      release: PIANO.release,
      onload: () => resolve(sampler),
      onerror: (error) => reject(error),
    }).connect(filter)
    sampler.volume.value = PIANO.levelDb
  })
  pianoPromise.catch(() => {
    pianoPromise = undefined
  })
  return pianoPromise
}

/** Loads one recorded instrument once: sampler → low-pass → master. */
function loadSampled(engine: Engine, id: SampledVoiceId): Promise<Sampler> {
  const spec = SAMPLED[id]
  const existing = sampledPromises[id]
  if (existing) return existing
  const promise = new Promise<Sampler>((resolve, reject) => {
    const { tone } = engine
    const filter = new tone.Filter({
      type: 'lowpass',
      frequency: spec.lowpassHz,
      rolloff: -12,
      Q: 0.5,
    }).connect(engine.master)
    const urls = Object.fromEntries(
      spec.notes.split(' ').map((n) => [n.replace('s', '#'), `${n}.mp3`]),
    )
    const sampler: Sampler = new tone.Sampler({
      urls,
      baseUrl: `${import.meta.env.BASE_URL}audio/${spec.dir}/`,
      release: spec.release,
      onload: () => resolve(sampler),
      onerror: (error) => reject(error),
    }).connect(filter)
    sampler.volume.value = spec.levelDb
  })
  sampledPromises[id] = promise
  promise.catch(() => {
    sampledPromises[id] = undefined
  })
  return promise
}

interface ResolvedVoice {
  voice: VoiceId
  piano?: Sampler
}

/** The piano needs its samples; if they cannot load (offline, first run), use the guitar. */
async function resolveVoice(engine: Engine, voice: VoiceId): Promise<ResolvedVoice> {
  if (isSampled(voice)) {
    try {
      return { voice, piano: await loadSampled(engine, voice) }
    } catch {
      // Offline before the first load: fall back to the synthesized string of the same kind.
      return { voice: voice === 'mandolinSampled' ? 'mandolin' : 'guitar' }
    }
  }
  if (voice !== 'piano') return { voice }
  try {
    return { voice, piano: await loadPiano(engine) }
  } catch {
    return { voice: 'guitar' }
  }
}

// ------------------------------------------------------------------ settings

/** Master volume 0–1 (the settings slider). Applied immediately if audio is running. */
export function setMasterVolume(volume: number) {
  masterVolume = Math.min(1, Math.max(0, volume))
  const db = volumeToDb(masterVolume)
  void enginePromise?.then((e) => e.master.volume.rampTo(db, 0.05))
}

export function getMasterVolume(): number {
  return masterVolume
}

/** Voice used when a call does not name one. */
export function setDefaultVoice(voice: VoiceId) {
  defaultVoice = voice
}

// ------------------------------------------------------------------ playing

/** Releases a note that was started (or is queued) on the audio clock. */
type Release = (time: number) => void

/** Plays one note on the resolved voice; returns how to release it. */
function strike(
  engine: Engine,
  resolved: ResolvedVoice,
  pitch: Pitch,
  seconds: number,
  when: number,
): Release[] {
  const { voice, piano } = resolved
  if (voice === 'piano' || isSampled(voice)) {
    if (!piano) return []
    const frequency = toFrequency(pitch)
    const spec = isSampled(voice) ? SAMPLED[voice] : undefined
    piano.triggerAttackRelease(
      frequency,
      spec ? Math.min(seconds, spec.maxRing) : seconds,
      when,
      spec?.velocity ?? PIANO.velocity,
    )
    return [(time) => piano.triggerRelease(frequency, time)]
  }
  return pluck(engine, voice, pitch, seconds, when).map(
    (synth) => (time) => synth.triggerRelease(time),
  )
}

/** Plucks one note (two strings for a double course); returns the strings used. */
function pluck(
  engine: Engine,
  voice: PluckVoiceId,
  pitch: Pitch,
  seconds: number,
  when: number,
): PluckSynth[] {
  const spec = VOICES[voice]
  const pool = engine.pools[voice]
  const frequency = toFrequency(pitch)
  const detunes =
    spec.courseDetuneCents > 0 ? [-spec.courseDetuneCents / 2, spec.courseDetuneCents / 2] : [0]
  return detunes.flatMap((cents) => {
    const synth = pool.synths[pool.next]
    pool.next = (pool.next + 1) % pool.synths.length
    if (!synth) return []
    synth.triggerAttackRelease(frequency * 2 ** (cents / 1200), seconds, when)
    return [synth]
  })
}

/** Order in which a strum hits the strings: down = low to high, up = high to low. */
export function strumOrder(pitches: readonly Pitch[], strum: 'down' | 'up'): Pitch[] {
  const low = [...pitches].sort((a, b) => toMidi(a) - toMidi(b))
  return strum === 'down' ? low : low.reverse()
}

export interface PlayOptions {
  voice?: VoiceId
  /** Tempo used when the duration is a note value. Default 80. */
  bpm?: number
}

const seconds = (duration: Duration | number, bpm = 80) =>
  typeof duration === 'number' ? duration : toSeconds(duration, bpm)

/** Plays one note now. Duration in seconds or as a note value. */
export async function playNote(
  pitch: Pitch,
  duration: Duration | number = 1,
  options: PlayOptions = {},
): Promise<void> {
  const engine = await loadEngine().catch(() => undefined)
  if (!engine) return
  const resolved = await resolveVoice(engine, options.voice ?? defaultVoice)
  strike(
    engine,
    resolved,
    pitch,
    seconds(duration, options.bpm),
    engine.context.currentTime + START_DELAY,
  )
}

export interface ChordOptions extends PlayOptions {
  strum?: 'down' | 'up'
  /** Time between strings, in ms. Default 35 (piano: 12, almost together). */
  spreadMs?: number
  /** How long the chord rings. Default 2 s. */
  duration?: Duration | number
}

/** Strums a chord now: down = low string first. */
export async function playChord(
  pitches: readonly Pitch[],
  options: ChordOptions = {},
): Promise<void> {
  const engine = await loadEngine().catch(() => undefined)
  if (!engine) return
  const resolved = await resolveVoice(engine, options.voice ?? defaultVoice)
  const { strum = 'down', duration = 2 } = options
  const spreadMs = options.spreadMs ?? (resolved.voice === 'piano' ? PIANO.chordSpreadMs : 35)
  const start = engine.context.currentTime + START_DELAY
  strumOrder(pitches, strum).forEach((p, i) =>
    strike(engine, resolved, p, seconds(duration, options.bpm), start + (i * spreadMs) / 1000),
  )
}

export interface SequenceOptions {
  voice?: VoiceId
  /** Note value that `bpm` counts. Default quarter. */
  beatUnit?: Duration
  /** Spread for chord events (down strum), in ms. Default 12. */
  strumSpreadMs?: number
  /**
   * Audio-clock time of the first event, e.g. the downbeat after a metronome
   * count-in. Default: right away. A time already past starts right away.
   */
  startAt?: number
  /**
   * Called as each event is heard, rests and tie continuations included. Uses a
   * timer (never dropped, unlike frame callbacks) delayed by the output latency,
   * so the highlight matches what the child hears, even on Bluetooth headphones.
   */
  onEvent?: (index: number) => void
  /** Injected for tests. */
  timers?: SequenceTimers
}

export interface SequenceTimers extends Timers {
  setTimeout: (fn: () => void, ms: number) => unknown
  clearTimeout: (id: unknown) => void
}

const browserSequenceTimers: SequenceTimers = {
  setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
  clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
  setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof setTimeout>),
}

/** Metronome click level against the piano. */
export const CLICK_LEVEL = 0.7

function clickOutput(engine: Engine) {
  const ctx = engine.context
  if (!engine.clicks) {
    const bus = ctx.createGain()
    bus.gain.value = CLICK_LEVEL
    engine.tone.connect(bus, engine.master)
    engine.clicks = { bus, buffers: {} }
  }
  const clicks = engine.clicks
  const buffersFor = (sound: ClickSound) => {
    const make = (kind: ClickKind) => {
      const samples = renderClick(ctx.sampleRate, kind, sound)
      const b = ctx.createBuffer(1, samples.length, ctx.sampleRate)
      b.getChannelData(0).set(samples)
      return b
    }
    return (clicks.buffers[sound] ??= { accent: make('accent'), normal: make('normal') })
  }
  return { bus: clicks.bus, buffersFor }
}

/** Metronome voice used from the next click on (settings). */
export function setClickSound(sound: ClickSound) {
  clickSound = sound
}

export function getClickSound(): ClickSound {
  return clickSound
}

/** Plays one accented click of `sound` now (settings preview). */
export async function previewClick(sound: ClickSound = clickSound): Promise<void> {
  const engine = await loadEngine().catch(() => undefined)
  if (!engine) return
  const { bus, buffersFor } = clickOutput(engine)
  const source = engine.context.createBufferSource()
  source.buffer = buffersFor(sound).accent
  source.connect(bus)
  source.start(engine.context.currentTime + START_DELAY)
}

/** The audio clock and click sound the metronome (E4-05) runs on; undefined without Web Audio. */
export async function getMetronomeOutput(): Promise<MetronomeOutput | undefined> {
  const engine = await loadEngine().catch(() => undefined)
  if (!engine) return undefined
  const ctx = engine.context
  return {
    now: () => ctx.currentTime,
    latency: () => outputLatency(ctx),
    click(kind, when) {
      const { bus, buffersFor } = clickOutput(engine)
      const source = ctx.createBufferSource()
      source.buffer = buffersFor(clickSound)[kind]
      source.connect(bus)
      source.start(Math.max(when, ctx.currentTime))
    },
  }
}

/** Seconds between scheduling a sound and hearing it (output buffer, Bluetooth…). */
function outputLatency(ctx: AudioContext): number {
  const latency = ctx.outputLatency || ctx.baseLatency
  return Number.isFinite(latency) && latency > 0 ? latency : 0
}

export interface PlaybackHandle {
  /** Stops now: nothing else is scheduled and ringing strings are damped. */
  stop(): void
  /** Resolves when the sequence ends or is stopped. */
  finished: Promise<void>
}

/** Plays events (E3-02 model) at a tempo. Ties sound as one note; rests are silent. */
export function playSequence(
  events: readonly MusicEvent[],
  bpm: number,
  options: SequenceOptions = {},
): PlaybackHandle {
  const timeline = scheduleEvents(events, bpm, options.beatUnit ?? dur('q')).map((item) => ({
    index: item.index,
    start: item.start,
    duration: item.duration,
    attack: item.attack,
    sounding: item.sounding,
    pitches: item.event.kind === 'note' ? item.event.pitches : [],
  }))
  return playTimeline(timeline, options)
}

/** One sound (or rest) on an absolute timeline, in seconds from the start. */
export interface TimelineItem {
  /** Reported to `onEvent` when the item is heard. */
  index: number
  start: number
  duration: number
  /** False for a tie continuation or a rest: nothing is struck. */
  attack: boolean
  /** How long the attack rings (tied continuations included). */
  sounding: number
  pitches: readonly Pitch[]
}

/**
 * Plays a prebuilt timeline (the score player builds its own from MusicXML, where
 * durations are not always note values). Same clock, ties and stop() as playSequence.
 */
export function playTimeline(
  timeline: readonly TimelineItem[],
  options: SequenceOptions = {},
): PlaybackHandle {
  const voice = options.voice ?? defaultVoice
  const spread = (options.strumSpreadMs ?? 12) / 1000
  const total = timeline.reduce((end, e) => Math.max(end, e.start + e.duration), 0)

  let stopped = false
  let scheduler: LookaheadScheduler | undefined
  let engineRef: Engine | undefined
  let resolvedRef: ResolvedVoice | undefined
  /** Notes handed to the audio clock, so stop() can damp the ones not started yet. */
  const queued: { release: Release; when: number }[] = []
  const timers = options.timers ?? browserSequenceTimers
  const visualTimers = new Set<unknown>()
  // Finished means heard: the last note is scheduled AND every highlight has fired,
  // so a UI that resets on `finished` is not lit up again by a late callback.
  let audioDone = false
  const maybeFinish = () => {
    if (audioDone && visualTimers.size === 0) resolveFinished()
  }
  let resolveFinished: () => void = () => undefined
  const finished = new Promise<void>((resolve) => {
    resolveFinished = resolve
  })

  void loadEngine().then(
    async (engine) => {
      const resolved = await resolveVoice(engine, voice)
      if (stopped) return
      engineRef = engine
      resolvedRef = resolved
      const latency = outputLatency(engine.context)
      const earliest = engine.context.currentTime + SEQUENCE_DELAY
      const startAt = Math.max(earliest, options.startAt ?? earliest)
      scheduler = createLookaheadScheduler({
        startAt,
        endAt: startAt + total,
        now: () => engine.context.currentTime,
        timers,
        onDone: () => {
          audioDone = true
          maybeFinish()
        },
        items: timeline.map((item) => ({
          at: item.start,
          run: (when) => {
            if (item.attack && item.pitches.length > 0) {
              strumOrder(item.pitches, 'down').forEach((p, i) => {
                const at = when + i * spread
                for (const release of strike(engine, resolved, p, item.sounding, at)) {
                  queued.push({ release, when: at })
                }
              })
            }
            const onEvent = options.onEvent
            if (onEvent) {
              const delay = Math.max(0, (when + latency - engine.context.currentTime) * 1000)
              const id = timers.setTimeout(() => {
                visualTimers.delete(id)
                onEvent(item.index)
                maybeFinish()
              }, delay)
              visualTimers.add(id)
            }
          },
        })),
      })
      scheduler.start()
    },
    () => resolveFinished(),
  )

  return {
    stop() {
      if (stopped) return
      stopped = true
      scheduler?.stop()
      visualTimers.forEach((t) => timers.clearTimeout(t))
      visualTimers.clear()
      if (engineRef && resolvedRef) {
        const now = engineRef.context.currentTime
        const { voice: used, piano } = resolvedRef
        if (used === 'piano' || isSampled(used)) piano?.releaseAll(now)
        else engineRef.pools[used as PluckVoiceId].synths.forEach((s) => s.triggerRelease(now))
        // Already queued but not started yet (at most one look-ahead window): release right away.
        for (const q of queued) if (q.when > now) q.release(q.when)
      }
      resolveFinished()
    },
    finished,
  }
}
