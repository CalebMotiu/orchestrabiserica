/**
 * E3-03 — Intervals, scales and key signatures. Pure TypeScript, no React.
 *
 * Spelling rule: every interval moves by a fixed number of letters, then the
 * accidental is chosen to get the right number of semitones. Scales therefore
 * always use each letter once (F major has B♭, never A♯).
 */
import { ro } from '../i18n/ro'
import { nameLetter, nameRo, STEPS, toMidi, type Alter, type Pitch, type Step } from './pitch'

// ---------------------------------------------------------------- intervals

/** Interval number (1 = unison … 8 = octave) and size in semitones. */
export const INTERVALS = {
  P1: { number: 1, semitones: 0 },
  m2: { number: 2, semitones: 1 },
  M2: { number: 2, semitones: 2 },
  m3: { number: 3, semitones: 3 },
  M3: { number: 3, semitones: 4 },
  P4: { number: 4, semitones: 5 },
  A4: { number: 4, semitones: 6 },
  d5: { number: 5, semitones: 6 },
  P5: { number: 5, semitones: 7 },
  m6: { number: 6, semitones: 8 },
  M6: { number: 6, semitones: 9 },
  m7: { number: 7, semitones: 10 },
  M7: { number: 7, semitones: 11 },
  P8: { number: 8, semitones: 12 },
} as const satisfies Record<string, { number: number; semitones: number }>

export type IntervalName = keyof typeof INTERVALS
export const INTERVAL_NAMES = Object.keys(INTERVALS) as IntervalName[]

/** A semitone (S) is a minor second; a tone (T) is a major second. */
export const SEMITONE: IntervalName = 'm2'
export const TONE: IntervalName = 'M2'

const isAlter = (n: number): n is Alter => Number.isInteger(n) && n >= -2 && n <= 2

/** The pitch an interval above `pitch`, correctly spelled: addInterval(E4, 'm2') = F4, not E#4. */
export function addInterval(pitch: Pitch, interval: IntervalName): Pitch {
  const { number, semitones } = INTERVALS[interval]
  const letterIndex = STEPS.indexOf(pitch.step) + number - 1
  const step = STEPS[letterIndex % 7] as Step
  const octave = pitch.octave + Math.floor(letterIndex / 7)
  const alter = toMidi(pitch) + semitones - toMidi({ step, alter: 0, octave })
  if (!isAlter(alter)) throw new RangeError(`Cannot spell ${interval} above ${nameLetter(pitch)}`)
  return { step, alter, octave }
}

/**
 * Named interval from `low` up to `high` (within one octave), or null when the
 * pair has no name in our list (e.g. an augmented second) or is out of range.
 */
export function intervalBetween(low: Pitch, high: Pitch): IntervalName | null {
  const letters =
    STEPS.indexOf(high.step) - STEPS.indexOf(low.step) + 7 * (high.octave - low.octave)
  const semitones = toMidi(high) - toMidi(low)
  return (
    INTERVAL_NAMES.find(
      (name) => INTERVALS[name].number === letters + 1 && INTERVALS[name].semitones === semitones,
    ) ?? null
  )
}

/** Romanian interval name: 'terță mare'. */
export function intervalNameRo(interval: IntervalName): string {
  return ro.intervals[interval]
}

// ---------------------------------------------------------------- scales

export type ScaleType = 'major' | 'minor'

/** Intervals from the tonic for each degree (minor = natural minor). */
export const SCALE_FORMULAS: Record<ScaleType, readonly IntervalName[]> = {
  major: ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'M7', 'P8'],
  minor: ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'm7', 'P8'],
}

/** Tone/semitone pattern: major = T-T-S-T-T-T-S, natural minor = T-S-T-T-S-T-T. */
export type StepKind = 'T' | 'S'

/** Eight pitches from tonic up to its octave, one letter per degree. */
export function buildScale(tonic: Pitch, type: ScaleType): Pitch[] {
  return SCALE_FORMULAS[type].map((interval) => addInterval(tonic, interval))
}

/** The tone/semitone steps between consecutive pitches; throws on any other step size. */
export function stepPattern(pitches: readonly Pitch[]): StepKind[] {
  return pitches.slice(1).map((pitch, i) => {
    const size = toMidi(pitch) - toMidi(pitches[i] as Pitch)
    if (size === 1) return 'S'
    if (size === 2) return 'T'
    throw new RangeError(`Step of ${size} semitones is neither a tone nor a semitone`)
  })
}

// ---------------------------------------------------------------- keys

/** A note name without octave, e.g. B♭. */
export interface PitchClass {
  step: Step
  alter: Alter
}

export interface Key {
  tonic: PitchClass
  mode: ScaleType
}

const KEY_RE = /^([A-G])(#|b)?(m?)$/

/** Parses a key symbol in chord-letter style: 'C', 'Bb', 'F#', 'Am', 'F#m'. */
export function parseKey(text: string): Key {
  const match = KEY_RE.exec(text.trim())
  if (!match) throw new SyntaxError(`Invalid key: "${text}"`)
  const [, step = 'C', accidental = '', minor = ''] = match
  return {
    tonic: { step: step as Step, alter: accidental === '#' ? 1 : accidental === 'b' ? -1 : 0 },
    mode: minor ? 'minor' : 'major',
  }
}

/** Inverse of parseKey: 'Bb', 'F#m'. */
export function formatKey(key: Key): string {
  return nameLetter({ ...key.tonic, octave: 4 }) + (key.mode === 'minor' ? 'm' : '')
}

/** Romanian key name: 'Si♭ major', 'La minor'. */
export function keyNameRo(key: Key): string {
  return `${nameRo({ ...key.tonic, octave: 4 })} ${ro.modes[key.mode]}`
}

/** Position of each natural letter on the circle of fifths, relative to C. */
const LETTER_FIFTHS: Record<Step, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 }

/**
 * Number of sharps (positive) or flats (negative) in the key signature.
 * G major = 1, F major = -1, A minor = 0.
 */
export function keyFifths(key: Key): number {
  const major = LETTER_FIFTHS[key.tonic.step] + 7 * key.tonic.alter
  const fifths = key.mode === 'minor' ? major - 3 : major
  if (Math.abs(fifths) > 7) throw new RangeError(`${formatKey(key)} needs more than 7 accidentals`)
  return fifths
}

const SHARP_ORDER: readonly Step[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B']
const FLAT_ORDER: readonly Step[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F']

/** Altered notes of the key signature, in the order they are written: D major → F♯, C♯. */
export function keySignature(key: Key): PitchClass[] {
  const fifths = keyFifths(key)
  return fifths >= 0
    ? SHARP_ORDER.slice(0, fifths).map((step) => ({ step, alter: 1 }))
    : FLAT_ORDER.slice(0, -fifths).map((step) => ({ step, alter: -1 }))
}

/** The key's scale starting at the tonic in a given octave. */
export function scaleOfKey(key: Key, octave = 4): Pitch[] {
  return buildScale({ ...key.tonic, octave }, key.mode)
}

/**
 * Scale degree (1–7) of a pitch in a key, by spelling and ignoring octave;
 * null when the note is not in the key (G♭ is not in D major even though F♯ is).
 */
export function degreeOf(pitch: Pitch, key: Key): number | null {
  const index = scaleOfKey(key)
    .slice(0, 7)
    .findIndex((p) => p.step === pitch.step && p.alter === pitch.alter)
  return index === -1 ? null : index + 1
}
