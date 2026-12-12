/**
 * E3-01 — Pitch model. Pure TypeScript, no React.
 *
 * A Pitch is a spelled note: letter step + accidental + octave (scientific pitch
 * notation, so C4 is middle C and A4 = 440 Hz). Spelling matters: F#4 and Gb4 are
 * different Pitch values that sound the same (they are enharmonic).
 */
import { ro } from '../i18n/ro'

export type Step = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B'
/** -2 = double flat, -1 = flat, 0 = natural, 1 = sharp, 2 = double sharp. */
export type Alter = -2 | -1 | 0 | 1 | 2

export interface Pitch {
  step: Step
  alter: Alter
  octave: number
}

export const STEPS: readonly Step[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

/** Semitones of each natural step above C. */
const STEP_SEMITONES: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** Spelling of the 12 pitch classes, by preference. */
const SHARP_SPELLING: readonly [Step, Alter][] = [
  ['C', 0],
  ['C', 1],
  ['D', 0],
  ['D', 1],
  ['E', 0],
  ['F', 0],
  ['F', 1],
  ['G', 0],
  ['G', 1],
  ['A', 0],
  ['A', 1],
  ['B', 0],
]
const FLAT_SPELLING: readonly [Step, Alter][] = [
  ['C', 0],
  ['D', -1],
  ['D', 0],
  ['E', -1],
  ['E', 0],
  ['F', 0],
  ['G', -1],
  ['G', 0],
  ['A', -1],
  ['A', 0],
  ['B', -1],
  ['B', 0],
]

export const A4_FREQUENCY = 440
export const A4_MIDI = 69

const mod = (n: number, m: number) => ((n % m) + m) % m

/** MIDI note number (C4 = 60, A4 = 69). B#3 → 60, Cb4 → 59. */
export function toMidi(pitch: Pitch): number {
  return (pitch.octave + 1) * 12 + STEP_SEMITONES[pitch.step] + pitch.alter
}

/** Pitch for a MIDI number, spelled with sharps (default) or flats. */
export function fromMidi(midi: number, preferSharps = true): Pitch {
  if (!Number.isInteger(midi)) throw new RangeError(`MIDI number must be an integer: ${midi}`)
  const table = preferSharps ? SHARP_SPELLING : FLAT_SPELLING
  // mod() always yields 0–11, so the index is in range.
  const [step, alter] = table[mod(midi, 12)] as [Step, Alter]
  return { step, alter, octave: Math.floor(midi / 12) - 1 }
}

/** Equal-tempered frequency in Hz, A4 = 440 Hz. */
export function toFrequency(pitch: Pitch): number {
  return A4_FREQUENCY * 2 ** ((toMidi(pitch) - A4_MIDI) / 12)
}

export interface FrequencyMatch {
  pitch: Pitch
  /** How far the input is from `pitch`, in cents (-50 … +50). Positive = sharp. */
  cents: number
}

/** Nearest equal-tempered pitch to a frequency, plus the offset in cents. */
export function fromFrequency(hz: number, preferSharps = true): FrequencyMatch {
  if (!(hz > 0) || !Number.isFinite(hz)) throw new RangeError(`Frequency must be > 0: ${hz}`)
  const exact = A4_MIDI + 12 * Math.log2(hz / A4_FREQUENCY)
  const nearest = Math.round(exact)
  return { pitch: fromMidi(nearest, preferSharps), cents: (exact - nearest) * 100 }
}

/** True when both pitches sound the same (e.g. F#4 and Gb4). */
export function isEnharmonic(a: Pitch, b: Pitch): boolean {
  return toMidi(a) === toMidi(b)
}

/** True when both pitches are spelled identically. */
export function samePitch(a: Pitch, b: Pitch): boolean {
  return a.step === b.step && a.alter === b.alter && a.octave === b.octave
}

/**
 * Moves a pitch by a number of semitones. The result is spelled with sharps,
 * unless `preferSharps` is false or (by default) the input itself is flat.
 */
export function transpose(pitch: Pitch, semitones: number, preferSharps = pitch.alter >= 0): Pitch {
  return fromMidi(toMidi(pitch) + semitones, preferSharps)
}

const ACCIDENTAL_INPUT: Record<string, Alter> = {
  '': 0,
  '#': 1,
  '♯': 1,
  '##': 2,
  '♯♯': 2,
  x: 2,
  '𝄪': 2,
  b: -1,
  '♭': -1,
  bb: -2,
  '♭♭': -2,
  '𝄫': -2,
}

const PITCH_RE = /^([A-Ga-g])(##|#|bb|b|♯♯|♯|♭♭|♭|x|𝄪|𝄫)?(-?\d+)$/u

/** Parses scientific pitch notation: 'C4', 'F#4', 'Bb3', 'C##5', 'Ebb2'. Throws on invalid input. */
export function parse(text: string): Pitch {
  const match = PITCH_RE.exec(text.trim())
  if (!match) throw new SyntaxError(`Invalid pitch: "${text}"`)
  // The regex guarantees the letter and octave groups exist and the accidental is a known key.
  const [, letter = 'C', accidental = '', octave = '4'] = match
  return {
    step: letter.toUpperCase() as Step,
    alter: ACCIDENTAL_INPUT[accidental] ?? 0,
    octave: Number(octave),
  }
}

const LETTER_ACCIDENTAL: Record<Alter, string> = { [-2]: 'bb', [-1]: 'b', 0: '', 1: '#', 2: '##' }
const SYMBOL_ACCIDENTAL: Record<Alter, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' }

/** Inverse of parse: { F, 1, 4 } → 'F#4'. */
export function format(pitch: Pitch): string {
  return `${pitch.step}${LETTER_ACCIDENTAL[pitch.alter]}${pitch.octave}`
}

/** Letter name without octave, as used in chord symbols: 'F#', 'Bb', 'C'. */
export function nameLetter(pitch: Pitch): string {
  return `${pitch.step}${LETTER_ACCIDENTAL[pitch.alter]}`
}

/** Romanian solfège name without octave: 'Fa♯', 'Si♭', 'Do'. */
export function nameRo(pitch: Pitch): string {
  return `${ro.notes[pitch.step]}${SYMBOL_ACCIDENTAL[pitch.alter]}`
}
