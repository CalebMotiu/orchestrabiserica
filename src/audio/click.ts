/**
 * E4-05 — Metronome click: a soft wood-block "tock", rendered once into a buffer.
 *
 * Two damped partials (wood blocks ring at about 1 and 2.76 times the
 * fundamental) plus a 2 ms burst of filtered noise for the stick, with a 1 ms
 * fade-in and a fade-out so it never pops. Low, rounded pitches keep it warm
 * rather than electronic. The accent is higher and louder.
 */

export type ClickKind = 'accent' | 'normal'

/**
 * Metronome voices (E5-06 settings): 'wood' is the default wood-block tock below;
 * 'click' a short, soft tick; 'bell' a small rounded bell. All are sine-based and
 * gently enveloped so they stay warm next to the piano.
 */
export type ClickSound = 'click' | 'wood' | 'bell'
export const CLICK_SOUND_IDS: readonly ClickSound[] = ['click', 'wood', 'bell']

export const CLICK_SOUNDS: Record<ClickKind, { frequency: number; gain: number }> = {
  accent: { frequency: 1180, gain: 0.9 },
  normal: { frequency: 790, gain: 0.6 },
}

export const CLICK_SECONDS = 0.09

/** Deterministic noise (same click every time, testable). */
function noise(seed: number) {
  let x = seed
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296
    return x / 2147483648 - 1
  }
}

function renderWood(sampleRate: number, kind: ClickKind): Float32Array {
  const { frequency, gain } = CLICK_SOUNDS[kind]
  const n = Math.round(sampleRate * CLICK_SECONDS)
  const out = new Float32Array(n)
  const rand = noise(12345)
  const attack = 0.001
  const fade = 0.012
  let lowpassed = 0
  let peak = 0
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    const body =
      Math.sin(2 * Math.PI * frequency * t) * Math.exp(-t / 0.022) +
      0.35 * Math.sin(2 * Math.PI * frequency * 2.76 * t) * Math.exp(-t / 0.008)
    lowpassed += 0.25 * (rand() - lowpassed)
    const stick = 0.6 * lowpassed * Math.exp(-t / 0.002)
    const inEnv = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1
    const left = CLICK_SECONDS - t
    const outEnv = left < fade ? 0.5 - 0.5 * Math.cos((Math.PI * Math.max(0, left)) / fade) : 1
    const v = (body + stick) * inEnv * outEnv
    out[i] = v
    peak = Math.max(peak, Math.abs(v))
  }
  const scale = peak > 0 ? gain / peak : 0
  for (let i = 0; i < n; i++) out[i] = (out[i] ?? 0) * scale
  return out
}

interface AdditiveVoice {
  seconds: number
  frequency: Record<ClickKind, number>
  gain: Record<ClickKind, number>
  /** Partials as [ratio to the fundamental, level, decay time constant in s]. */
  partials: readonly (readonly [number, number, number])[]
  /** Level and decay of the filtered-noise attack. */
  stick: readonly [number, number]
  attack: number
  fade: number
}

export const ADDITIVE_VOICES: Record<'click' | 'bell', AdditiveVoice> = {
  click: {
    seconds: 0.05,
    frequency: { accent: 1760, normal: 1320 },
    gain: { accent: 0.8, normal: 0.55 },
    partials: [
      [1, 1, 0.006],
      [2.2, 0.25, 0.003],
    ],
    stick: [0.5, 0.0015],
    attack: 0.0008,
    fade: 0.008,
  },
  bell: {
    seconds: 0.4,
    frequency: { accent: 1046.5, normal: 784 },
    gain: { accent: 0.7, normal: 0.5 },
    partials: [
      [1, 1, 0.16],
      [2, 0.35, 0.09],
      [3.01, 0.18, 0.05],
      [4.2, 0.08, 0.03],
    ],
    stick: [0.12, 0.001],
    attack: 0.002,
    fade: 0.05,
  },
}

function renderAdditive(sampleRate: number, kind: ClickKind, voice: AdditiveVoice) {
  const n = Math.round(sampleRate * voice.seconds)
  const out = new Float32Array(n)
  const rand = noise(54321)
  const f = voice.frequency[kind]
  let lowpassed = 0
  let peak = 0
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate
    let v = 0
    for (const [ratio, level, decay] of voice.partials) {
      v += level * Math.sin(2 * Math.PI * f * ratio * t) * Math.exp(-t / decay)
    }
    lowpassed += 0.25 * (rand() - lowpassed)
    v += voice.stick[0] * lowpassed * Math.exp(-t / voice.stick[1])
    const inEnv = t < voice.attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / voice.attack) : 1
    const left = voice.seconds - t
    const outEnv =
      left < voice.fade ? 0.5 - 0.5 * Math.cos((Math.PI * Math.max(0, left)) / voice.fade) : 1
    v *= inEnv * outEnv
    out[i] = v
    peak = Math.max(peak, Math.abs(v))
  }
  const scale = peak > 0 ? voice.gain[kind] / peak : 0
  for (let i = 0; i < n; i++) out[i] = (out[i] ?? 0) * scale
  return out
}

/** One metronome click, as mono samples. */
export function renderClick(
  sampleRate: number,
  kind: ClickKind,
  sound: ClickSound = 'wood',
): Float32Array {
  return sound === 'wood'
    ? renderWood(sampleRate, kind)
    : renderAdditive(sampleRate, kind, ADDITIVE_VOICES[sound])
}
