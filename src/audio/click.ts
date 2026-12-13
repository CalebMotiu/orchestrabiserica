/**
 * E4-05 — Metronome click: a soft wood-block "tock", rendered once into a buffer.
 *
 * Two damped partials (wood blocks ring at about 1 and 2.76 times the
 * fundamental) plus a 2 ms burst of filtered noise for the stick, with a 1 ms
 * fade-in and a fade-out so it never pops. Low, rounded pitches keep it warm
 * rather than electronic. The accent is higher and louder.
 */

export type ClickKind = 'accent' | 'normal'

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

export function renderClick(sampleRate: number, kind: ClickKind): Float32Array {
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
