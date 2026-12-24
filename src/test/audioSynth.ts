/**
 * Synthetic audio for the mic tests (E7): sines, Karplus-Strong plucked strings,
 * pluck trains, tremolo, strummed chords and background noise. Deterministic:
 * every random choice comes from a seeded generator.
 */

export const SAMPLE_RATE = 48000

/** Small seeded PRNG (mulberry32): same seed, same numbers. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function sine(hz: number, seconds: number, amp = 0.5, sampleRate = SAMPLE_RATE) {
  const out = new Float32Array(Math.round(seconds * sampleRate))
  for (let i = 0; i < out.length; i++) out[i] = amp * Math.sin((2 * Math.PI * hz * i) / sampleRate)
  return out
}

export interface PluckOptions {
  amp?: number
  /** Loop gain per period, < 1: lower = shorter ring. Default 0.996. */
  decay?: number
  seed?: number
  sampleRate?: number
}

/**
 * Karplus-Strong plucked string with a first-order all-pass fractional delay, so
 * its pitch is exact (an integer delay line is up to ±20 cents off at E6).
 */
export function pluck(hz: number, seconds: number, options: PluckOptions = {}): Float32Array {
  const { amp = 0.5, decay = 0.996, seed = 1, sampleRate = SAMPLE_RATE } = options
  const random = rng(seed)
  const out = new Float32Array(Math.round(seconds * sampleRate))
  // Loop delay = N (delay line) + 0.5 (two-point average) + d (all-pass).
  const period = sampleRate / hz
  const n = Math.max(2, Math.floor(period - 0.5 - 0.1))
  const d = period - 0.5 - n
  const c = (1 - d) / (1 + d)
  const line = new Float32Array(n)
  for (let i = 0; i < n; i++) line[i] = random() * 2 - 1
  // Remove the DC of the noise burst.
  const mean = line.reduce((a, b) => a + b, 0) / n
  for (let i = 0; i < n; i++) line[i] = (line[i] ?? 0) - mean
  let prev = 0
  let apIn = 0
  let apOut = 0
  let idx = 0
  for (let i = 0; i < out.length; i++) {
    const y = line[idx] ?? 0
    out[i] = amp * y
    const avg = decay * 0.5 * (y + prev)
    prev = y
    const ap = c * avg + apIn - c * apOut
    apIn = avg
    apOut = ap
    line[idx] = ap
    idx = (idx + 1) % n
  }
  return out
}

/** Adds `src` into `dst` starting at sample `at` (clipped at the end). */
export function mixInto(dst: Float32Array, src: Float32Array, at: number, gain = 1) {
  const start = Math.max(0, Math.round(at))
  for (let i = 0; i < src.length && start + i < dst.length; i++) {
    dst[start + i] = (dst[start + i] ?? 0) + gain * (src[i] ?? 0)
  }
}

/** White noise at an RMS level. */
export function noise(seconds: number, rms: number, seed = 7, sampleRate = SAMPLE_RATE) {
  const random = rng(seed)
  const out = new Float32Array(Math.round(seconds * sampleRate))
  // Uniform in [-a, a] has RMS a/√3.
  const a = rms * Math.sqrt(3)
  for (let i = 0; i < out.length; i++) out[i] = (random() * 2 - 1) * a
  return out
}

export interface TrainNote {
  /** Seconds from the start. */
  at: number
  hz: number
  amp?: number
}

/**
 * A row of plucks. A new pluck damps the one before it quickly, like a pick
 * hitting a ringing string (or a finger moving to the next note).
 */
export function pluckTrain(
  notes: readonly TrainNote[],
  seconds: number,
  options: { seed?: number; decay?: number; sampleRate?: number } = {},
): Float32Array {
  const { seed = 3, decay = 0.997, sampleRate = SAMPLE_RATE } = options
  const out = new Float32Array(Math.round(seconds * sampleRate))
  notes.forEach((note, i) => {
    const next = notes[i + 1]
    const length = (next ? next.at - note.at : seconds - note.at) + 0.05
    const tone = pluck(note.hz, Math.max(0.01, length), {
      amp: note.amp ?? 0.4,
      decay,
      seed: seed + i * 17,
      sampleRate,
    })
    // 50 ms fade where the next pluck takes over.
    const fade = Math.round(0.05 * sampleRate)
    for (let k = 0; k < fade && tone.length - 1 - k >= 0; k++) {
      const j = tone.length - 1 - k
      tone[j] = (tone[j] ?? 0) * (k / fade)
    }
    mixInto(out, tone, note.at * sampleRate)
  })
  return out
}

/**
 * A strummed chord: one pluck per string, `spreadMs` apart (down = low to high),
 * slightly different loudness per string.
 */
export function strum(
  frequencies: readonly number[],
  seconds: number,
  options: { spreadMs?: number; seed?: number; amp?: number; sampleRate?: number } = {},
): Float32Array {
  const { spreadMs = 25, seed = 11, amp = 0.25, sampleRate = SAMPLE_RATE } = options
  const random = rng(seed)
  const out = new Float32Array(Math.round(seconds * sampleRate))
  frequencies.forEach((hz, i) => {
    const tone = pluck(hz, seconds, {
      amp: amp * (0.7 + 0.6 * random()),
      decay: 0.997,
      seed: seed * 31 + i,
      sampleRate,
    })
    mixInto(out, tone, ((i * spreadMs) / 1000) * sampleRate)
  })
  return out
}

/** Splits a signal into consecutive chunks (as the audio worklet delivers them). */
export function* chunks(signal: Float32Array, size: number): Generator<Float32Array> {
  for (let i = 0; i + size <= signal.length; i += size) yield signal.subarray(i, i + size)
}
