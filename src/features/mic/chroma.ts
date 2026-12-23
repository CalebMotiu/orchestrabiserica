/**
 * E7-06 — Approximate chord detection: does a strummed guitar chord sound
 * roughly right?
 *
 * - Chroma: the energy of each of the 12 pitch classes (C, C♯ … B). Spectral
 *   peaks (4096-sample window, parabolic interpolation, so the low E string is
 *   placed correctly) are folded into pitch classes.
 * - Averaged over the first 300 ms after a strum's onset (ChordListener).
 * - Compared (cosine similarity) with templates of the expected chord and the
 *   chords it is most often confused with: same root other quality, relative
 *   major/minor, and the neighbouring chords of the key. A template counts the
 *   strings' overtones too (the 3rd harmonic of C is a G), which is what makes
 *   G and Em, or C and Am, tell apart.
 * - Tolerant by design: the expected chord passes when it is the best match or
 *   within MATCH_TOLERANCE of it.
 */
import { chordTones, formatChordSymbol, type Chord, type ChordQuality } from '@/core/chords'
import { toMidi } from '@/core/pitch'
import type { PitchClass } from '@/core/scales'

/** Frequencies folded into the chroma: guitar low E (82 Hz) up to the 6th fret of the high E. */
const MIN_HZ = 70
const MAX_HZ = 1800
/** A peak smaller than this share of the loudest one is ignored. */
const PEAK_FLOOR = 0.02
/** Seconds of sound after a strum's onset that make its chroma. */
export const STRUM_WINDOW = 0.3
/** The expected chord passes when its score is within this of the best one. */
export const MATCH_TOLERANCE = 0.02
/** Below this similarity nothing is recognised (noise…). */
export const MIN_SIMILARITY = 0.55

export interface ChromaExtractor {
  /** 12 values (C … B), max 1; a new array each call. */
  extract(magnitudes: Float32Array): Float32Array
}

export function createChromaExtractor(sampleRate: number, fftSize: number): ChromaExtractor {
  const binHz = sampleRate / fftSize
  const lo = Math.max(2, Math.floor(MIN_HZ / binHz))
  const hi = Math.min(fftSize / 2 - 2, Math.ceil(MAX_HZ / binHz))
  return {
    extract(mag) {
      const chroma = new Float32Array(12)
      let max = 0
      for (let k = lo; k <= hi; k++) max = Math.max(max, mag[k] ?? 0)
      if (max <= 0) return chroma
      for (let k = lo; k <= hi; k++) {
        const m = mag[k] ?? 0
        if (m < max * PEAK_FLOOR || m < (mag[k - 1] ?? 0) || m <= (mag[k + 1] ?? 0)) continue
        // Parabolic interpolation on log magnitudes: the peak's true frequency.
        const a = Math.log(mag[k - 1] || 1e-12)
        const b = Math.log(m)
        const c = Math.log(mag[k + 1] || 1e-12)
        const denom = a - 2 * b + c
        const offset = denom === 0 ? 0 : (0.5 * (a - c)) / denom
        const hz = (k + offset) * binHz
        const midi = 69 + 12 * Math.log2(hz / 440)
        const nearest = Math.round(midi)
        // Between two semitones: belongs to neither.
        const weight = Math.max(0, 1 - 2.5 * Math.abs(midi - nearest))
        const pc = ((nearest % 12) + 12) % 12
        // Square root: loud strings do not hide quiet ones.
        chroma[pc] = (chroma[pc] ?? 0) + weight * Math.sqrt(m)
      }
      let top = 0
      for (const v of chroma) top = Math.max(top, v)
      if (top > 0) for (let i = 0; i < 12; i++) chroma[i] = (chroma[i] ?? 0) / top
      return chroma
    },
  }
}

/** Overtones a plucked string adds, as [semitones above the note, weight]. */
const HARMONICS: readonly [number, number][] = [
  [0, 1],
  [12, 0.6],
  [19, 0.4],
  [24, 0.25],
  [28, 0.15],
  [31, 0.1],
]

const pitchClassNumber = (chord: Chord) => toMidi({ ...chord.root, octave: 4 }) % 12

/** Unit-length template of some pitch classes with their overtones; `strong` weighs 1.3. */
function template(pitchClasses: readonly number[], strong: number): Float32Array {
  const out = new Float32Array(12)
  for (const tone of pitchClasses) {
    // The root is usually the bass note and doubled: a little stronger.
    const level = tone === strong ? 1.3 : 1
    for (const [semitones, weight] of HARMONICS) {
      const pc = (tone + semitones) % 12
      out[pc] = (out[pc] ?? 0) + level * weight
    }
  }
  const norm = Math.hypot(...out)
  for (let i = 0; i < 12; i++) out[i] = (out[i] ?? 0) / norm
  return out
}

/** 12-value template of a chord, overtones included, unit length. */
export function chordTemplate(chord: Chord): Float32Array {
  const tones = chordTones(chord).map((pc) => toMidi({ ...pc, octave: 4 }) % 12)
  return template(tones, pitchClassNumber(chord))
}

/**
 * Templates of single notes (one string with its overtones): a lone G looks
 * like a thin G major chord, so a chord must also beat every single note.
 */
const NOTE_TEMPLATES = Array.from({ length: 12 }, (_, pc) => template([pc], pc))

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < 12; i++) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    dot += x * y
    na += x * x
    nb += y * y
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

const STEPS_FROM_C: readonly PitchClass[] = [
  { step: 'C', alter: 0 },
  { step: 'C', alter: 1 },
  { step: 'D', alter: 0 },
  { step: 'E', alter: -1 },
  { step: 'E', alter: 0 },
  { step: 'F', alter: 0 },
  { step: 'F', alter: 1 },
  { step: 'G', alter: 0 },
  { step: 'A', alter: -1 },
  { step: 'A', alter: 0 },
  { step: 'B', alter: -1 },
  { step: 'B', alter: 0 },
]

const chordAt = (pc: number, quality: ChordQuality): Chord => ({
  root: { ...(STEPS_FROM_C[((pc % 12) + 12) % 12] ?? { step: 'C', alter: 0 }) },
  quality,
})

/**
 * Chords a kid is likely to play instead of `expected`: same root with another
 * quality; relative minor / major; the chords a fourth and a fifth away; a tone
 * above and below (a finger on the wrong fret).
 */
export function confusionsOf(expected: Chord): Chord[] {
  const r = pitchClassNumber(expected)
  const minorish = expected.quality === 'min' || expected.quality === 'm7'
  const triad: ChordQuality = minorish ? 'min' : 'maj'
  const other: ChordQuality = minorish ? 'maj' : 'min'
  const list: Chord[] = [
    chordAt(r, other),
    chordAt(r, expected.quality === '7' ? 'maj' : '7'),
    minorish ? chordAt(r + 3, 'maj') : chordAt(r + 9, 'min'),
    chordAt(r + 5, triad),
    chordAt(r + 7, triad),
    chordAt(r + 7, '7'),
    chordAt(r + 2, triad),
    chordAt(r - 2, triad),
    chordAt(r + 2, other),
    chordAt(r - 2, other),
  ]
  const key = formatChordSymbol(expected)
  const seen = new Set([key])
  return list.filter((c) => {
    const k = formatChordSymbol(c)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export interface ChordMatch {
  /** True when what was heard is (close enough to) the expected chord. */
  matches: boolean
  /** The best-matching chord. */
  root: Chord['root']
  quality: ChordQuality
  symbol: string
  /** Similarity of the expected chord, 0–1. */
  confidence: number
}

/** Compares a chroma with the expected chord and its usual confusions. */
export function matchChord(chroma: ArrayLike<number>, expected: Chord): ChordMatch {
  const candidates = [expected, ...confusionsOf(expected)]
  const scores = candidates.map((c) => cosine(chroma, chordTemplate(c)))
  const expectedScore = scores[0] ?? 0
  let best = 0
  scores.forEach((s, i) => {
    if (s > (scores[best] ?? 0)) best = i
  })
  const bestChord = candidates[best] ?? expected
  const bestScore = scores[best] ?? 0
  const singleNote = Math.max(...NOTE_TEMPLATES.map((t) => cosine(chroma, t)))
  const matches =
    singleNote < expectedScore &&
    expectedScore >= MIN_SIMILARITY &&
    expectedScore >= bestScore - MATCH_TOLERANCE
  const shown = matches ? expected : bestChord
  return {
    matches,
    root: shown.root,
    quality: shown.quality,
    symbol: formatChordSymbol(shown),
    confidence: expectedScore,
  }
}

/** Average of chroma vectors (null entries skipped); null when there are none. */
export function averageChroma(vectors: readonly (ArrayLike<number> | null)[]): Float32Array | null {
  const sum = new Float32Array(12)
  let n = 0
  for (const v of vectors) {
    if (!v) continue
    for (let i = 0; i < 12; i++) sum[i] = (sum[i] ?? 0) + (v[i] ?? 0)
    n++
  }
  if (n === 0) return null
  for (let i = 0; i < 12; i++) sum[i] = (sum[i] ?? 0) / n
  return sum
}
