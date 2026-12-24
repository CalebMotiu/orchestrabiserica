/**
 * E6-09 — Pure rules of the "build" exercise, on top of the E3 theory
 * (scales.ts, chords.ts): what the child may choose from, and how each mode is
 * checked. (a) a scale, note by note; (b) the notes of a chord; (c) the degree
 * of each chord in a key; (d) the same chords moved to another key.
 */
import {
  chordNameRo,
  chordTones,
  diatonicChords,
  displayChordSymbol,
  formatChordSymbol,
  romanNumeral,
  transposeChord,
  type Chord,
} from '@/core/chords'
import { positionsOf, type InstrumentConfig } from '@/core/instruments'
import { STEPS, fromMidi, nameRo, toMidi, type Pitch } from '@/core/pitch'
import {
  buildScale,
  degreeOf,
  keyNameRo,
  stepPattern,
  type Key,
  type PitchClass,
  type ScaleType,
} from '@/core/scales'
import { ro } from '@/i18n/ro'
import type { StepOutcome } from '../player/session'

const pcName = (pc: PitchClass) => nameRo({ ...pc, octave: 4 })
const samePc = (a: PitchClass, b: PitchClass) => a.step === b.step && a.alter === b.alter
const mod12 = (n: number) => ((n % 12) + 12) % 12

/** Fisher-Yates on a copy. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j] as T, out[i] as T]
  }
  return out
}

/** Every slot right, and which ones are. */
export interface SlotCheck {
  correct: boolean
  slots: boolean[]
}

const slotOutcome = (check: SlotCheck, message: string): StepOutcome => ({
  correct: check.correct,
  score: check.slots.length ? check.slots.filter(Boolean).length / check.slots.length : 0,
  ...(check.correct ? {} : { message }),
})

// ---------------------------------------------------------------- (a) scale

/** The scale to build: eight notes, tonic to tonic. */
export function scaleTarget(tonic: Pitch, scale: ScaleType): Pitch[] {
  return buildScale(tonic, scale)
}

export interface NoteButton {
  id: number
  note: PitchClass
}

/**
 * Note buttons for building a scale with buttons: the scale's eight notes, plus
 * the natural of each altered note (Fa next to Fa♯ in Sol major), shuffled.
 */
export function scaleButtons(target: readonly Pitch[], random?: () => number): NoteButton[] {
  const notes: PitchClass[] = target.map(({ step, alter }) => ({ step, alter }))
  for (const p of target) {
    const natural = { step: p.step, alter: 0 as const }
    if (p.alter !== 0 && !notes.some((n) => samePc(n, natural))) notes.push(natural)
  }
  return shuffle(
    notes.map((note, id) => ({ id, note })),
    random,
  )
}

/** Notes picked with buttons, in order: each slot must be the scale's note, as spelled. */
export function checkScaleNotes(
  target: readonly Pitch[],
  answer: readonly PitchClass[],
): SlotCheck {
  const slots = target.map((p, i) => {
    const a = answer[i]
    return a !== undefined && samePc(a, p)
  })
  return { correct: slots.every(Boolean), slots }
}

/** Semitones of each degree above the tonic: major = 0 2 4 5 7 9 11 12. */
export function scaleOffsets(tonic: Pitch, scale: ScaleType): number[] {
  const base = toMidi(tonic)
  return scaleTarget(tonic, scale).map((p) => toMidi(p) - base)
}

/**
 * Notes tapped on the fretboard, in order (as MIDI numbers): the first must be
 * the tonic (any octave), and each next note the right distance above it.
 */
export function checkScaleMidis(
  tonic: Pitch,
  scale: ScaleType,
  midis: readonly number[],
): SlotCheck {
  const offsets = scaleOffsets(tonic, scale)
  const first = midis[0]
  const startsOnTonic = first !== undefined && mod12(first - toMidi(tonic)) === 0
  const slots = offsets.map((offset, i) => {
    const m = midis[i]
    return startsOnTonic && m !== undefined && first !== undefined && m - first === offset
  })
  return { correct: slots.every(Boolean), slots }
}

/** "Do Re Mi Fa Sol La Si Do" and its tone/semitone formula, for the feedback. */
export function scaleMessage(tonic: Pitch, scale: ScaleType): string {
  const target = scaleTarget(tonic, scale)
  const formula = stepPattern(target)
    .map((k) => (k === 'T' ? ro.build.tone : ro.build.semitone))
    .join('-')
  return ro.build.scaleAnswer(
    keyNameRo({ tonic: { step: tonic.step, alter: tonic.alter }, mode: scale }),
    target.map(pcName).join(' '),
    formula,
  )
}

export function scaleOutcome(check: SlotCheck, tonic: Pitch, scale: ScaleType): StepOutcome {
  return slotOutcome(check, scaleMessage(tonic, scale))
}

// ---------------------------------------------------------------- (b) chord

/** The seven naturals, plus the chord's altered notes (so Fa and Fa♯ are both offered for D). */
export function chordOptions(chord: Chord): PitchClass[] {
  const options: PitchClass[] = STEPS.map((step) => ({ step, alter: 0 }))
  for (const tone of chordTones(chord)) {
    if (!options.some((o) => samePc(o, tone))) options.push(tone)
  }
  // Each altered note right after its natural.
  return options.sort((a, b) => STEPS.indexOf(a.step) - STEPS.indexOf(b.step) || a.alter - b.alter)
}

export interface ChordCheck {
  correct: boolean
  /** Picked and in the chord. */
  hits: PitchClass[]
  /** Picked but not in the chord. */
  extra: PitchClass[]
  /** In the chord but not picked. */
  missed: PitchClass[]
}

/** The notes picked, order free, against the chord's notes as spelled. */
export function checkChordNotes(chord: Chord, picked: readonly PitchClass[]): ChordCheck {
  const tones = chordTones(chord)
  const hits = picked.filter((p) => tones.some((t) => samePc(t, p)))
  const extra = picked.filter((p) => !tones.some((t) => samePc(t, p)))
  const missed = tones.filter((t) => !picked.some((p) => samePc(t, p)))
  return { correct: extra.length === 0 && missed.length === 0, hits, extra, missed }
}

export function chordOutcome(chord: Chord, check: ChordCheck): StepOutcome {
  const n = chordTones(chord).length
  const score = Math.max(0, (check.hits.length - check.extra.length) / n)
  if (check.correct) return { correct: true, score: 1 }
  return {
    correct: false,
    score,
    message: ro.build.chordAnswer(
      displayChordSymbol(chord),
      chordNameRo(chord),
      chordTones(chord).map(pcName).join(', '),
    ),
  }
}

// ---------------------------------------------------------------- (c) degrees

export interface DegreeOption {
  degree: number
  /** As written for the key: I ii iii IV V vi vii° in a major key. */
  roman: string
}

/** The seven degree buttons of the key. */
export function degreeOptions(key: Key): DegreeOption[] {
  return diatonicChords(key).map(({ degree, roman }) => ({ degree, roman }))
}

/** Degree of each chord's root in the key (null when the root is not in it). */
export function chordDegrees(key: Key, chords: readonly Chord[]): (number | null)[] {
  return chords.map((c) => degreeOf({ ...c.root, octave: 4 }, key))
}

export function checkDegrees(
  key: Key,
  chords: readonly Chord[],
  answer: readonly (number | undefined)[],
): SlotCheck {
  const slots = chordDegrees(key, chords).map((d, i) => d !== null && answer[i] === d)
  return { correct: slots.every(Boolean), slots }
}

/** The right numeral under each chord: "C = I, F = IV, G = V". */
export function degreesMessage(key: Key, chords: readonly Chord[]): string {
  const pairs = chords.map((c) => `${displayChordSymbol(c)} = ${romanNumeral(c, key) ?? '?'}`)
  return ro.build.degreesAnswer(keyNameRo(key), pairs.join(', '))
}

export function degreesOutcome(check: SlotCheck, key: Key, chords: readonly Chord[]): StepOutcome {
  return slotOutcome(check, degreesMessage(key, chords))
}

// ---------------------------------------------------------------- (d) transpose

export function transposed(fromKey: Key, toKey: Key, chords: readonly Chord[]): Chord[] {
  return chords.map((c) => transposeChord(c, fromKey, toKey))
}

/**
 * Chord buttons in the new key: its seven chords (in degree order), plus any
 * answer that is not one of them (D7 when G7 moves from Do to Sol).
 */
export function transposeOptions(fromKey: Key, toKey: Key, chords: readonly Chord[]): Chord[] {
  const options = diatonicChords(toKey).map((d) => d.chord)
  for (const answer of transposed(fromKey, toKey, chords)) {
    if (!options.some((o) => sameChord(o, answer))) options.push(answer)
  }
  return options
}

export const sameChord = (a: Chord, b: Chord) => formatChordSymbol(a) === formatChordSymbol(b)

export function checkTranspose(
  fromKey: Key,
  toKey: Key,
  chords: readonly Chord[],
  answer: readonly (Chord | undefined)[],
): SlotCheck {
  const slots = transposed(fromKey, toKey, chords).map((c, i) => {
    const a = answer[i]
    return a !== undefined && sameChord(a, c)
  })
  return { correct: slots.every(Boolean), slots }
}

export function transposeOutcome(
  check: SlotCheck,
  fromKey: Key,
  toKey: Key,
  chords: readonly Chord[],
): StepOutcome {
  const target = transposed(fromKey, toKey, chords).map(displayChordSymbol).join(' ')
  return slotOutcome(check, ro.build.transposeAnswer(keyNameRo(toKey), target))
}

/** A tapped note named as the scale spells it (Fa♯ in Sol major), else with a sharp. */
export function spellInScale(midi: number, target: readonly Pitch[]): PitchClass {
  const inScale = target.find((p) => mod12(toMidi(p) - midi) === 0)
  if (inScale) return { step: inScale.step, alter: inScale.alter }
  const { step, alter } = fromMidi(midi)
  return { step, alter }
}

/** A button's note at the pitch to play it: the first one at or above the tonic. */
export function pitchAbove(note: PitchClass, tonic: Pitch): Pitch {
  let pitch: Pitch = { ...note, octave: tonic.octave - 1 }
  while (toMidi(pitch) < toMidi(tonic)) pitch = { ...pitch, octave: pitch.octave + 1 }
  return pitch
}

/**
 * Where each wrongly tapped scale note should have been, to show after
 * checking: on the string tapped when it fits the frets shown, else the lowest
 * place that does. Counted from the first tap when it was the tonic, else from
 * the step's tonic.
 */
export function scaleFixes(
  tonic: Pitch,
  scale: ScaleType,
  taps: readonly { string: number; fret: number; midi: number }[],
  config: InstrumentConfig,
  frets: readonly [number, number],
): { slot: number; string: number; fret: number }[] {
  const check = checkScaleMidis(
    tonic,
    scale,
    taps.map((t) => t.midi),
  )
  const first = taps[0]
  const base = first && mod12(first.midi - toMidi(tonic)) === 0 ? first.midi : toMidi(tonic)
  const offsets = scaleOffsets(tonic, scale)
  const [low, high] = frets
  const fits = (fret: number) => fret >= low && fret <= high
  return check.slots.flatMap((right, slot) => {
    const tap = taps[slot]
    if (right || !tap) return []
    const midi = base + (offsets[slot] ?? 0)
    const sameString = midi - toMidi(config.strings[tap.string] as Pitch)
    if (fits(sameString)) return [{ slot, string: tap.string, fret: sameString }]
    const other = positionsOf(fromMidi(midi), config).find((p) => fits(p.fret))
    return other ? [{ slot, ...other }] : []
  })
}
