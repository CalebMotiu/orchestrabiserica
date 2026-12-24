/**
 * Small authoring helpers for lesson content files (docs/content-rules.md):
 * they return plain step objects, so a unit file reads like the lesson plan.
 * Music helpers build the compact event strings from src/core (no hand-typed scales).
 */
import { format, parse, type Pitch } from '@/core/pitch'
import { buildScale, parseKey, scaleOfKey, type ScaleType } from '@/core/scales'
import type { StepInput } from '@/features/lessons/schema'

type Of<T extends StepInput['type']> = Extract<StepInput, { type: T }>

/** An explanation step. */
export const explain = (
  textRo: string,
  extra: Partial<Omit<Of<'explain'>, 'type' | 'textRo'>> = {},
): StepInput => ({ type: 'explain', textRo, ...extra })

/** A multiple-choice question; `answers[correct]` is the right one. */
export const choice = (
  promptRo: string,
  answers: readonly string[],
  correct: number,
  explanationRo: string,
  extra: Partial<Omit<Of<'multipleChoice'>, 'type' | 'promptRo' | 'answers' | 'correct'>> = {},
): StepInput => ({
  type: 'multipleChoice',
  promptRo,
  answers: answers.map((textRo) => ({ textRo })),
  correct,
  explanationRo,
  ...extra,
})

/** Tap a note on the fretboard (any position, or the one given). */
export const tapNote = (
  promptRo: string,
  note: string,
  position?: { string: number; fret: number },
  extra: Partial<Omit<Of<'fretboardTap'>, 'type' | 'promptRo' | 'target'>> = {},
): StepInput => ({
  type: 'fretboardTap',
  promptRo,
  target: { kind: 'note', note, ...(position ? { position } : {}) },
  ...extra,
})

/** Read random notes from a pool off the staff. */
export const readNotes = (
  promptRo: string,
  notePool: readonly string[],
  count: number,
  extra: Partial<Omit<Of<'staffRead'>, 'type' | 'promptRo' | 'notePool' | 'count'>> = {},
): StepInput => ({ type: 'staffRead', promptRo, notePool: [...notePool], count, ...extra })

/** Tap a rhythm. */
export const tapRhythm = (
  promptRo: string,
  events: string,
  bpm: number,
  timeSig: Of<'rhythmTap'>['timeSig'] = '4/4',
  extra: Partial<Omit<Of<'rhythmTap'>, 'type' | 'promptRo' | 'events' | 'bpm' | 'timeSig'>> = {},
): StepInput => ({ type: 'rhythmTap', promptRo, events, timeSig, bpm, ...extra })

/** The end-of-lesson "play the notes" exercise. */
export const playNotes = (
  promptRo: string,
  events: string,
  bpm: number,
  timeSig: Of<'micNotes'>['timeSig'] = '4/4',
  extra: Partial<Omit<Of<'micNotes'>, 'type' | 'promptRo' | 'events' | 'bpm' | 'timeSig'>> = {},
) => ({ type: 'micNotes' as const, promptRo, events, timeSig, bpm, ...extra })

/** 'A4:q B4:q …' from notes and one duration. */
export const line = (notes: readonly string[], duration: string): string =>
  notes.map((n) => `${n}:${duration}`).join(' ')

/** The notes of a scale from `tonic` (e.g. 'C5'), one octave up, from E3-03. */
export function scaleNotes(tonic: string, type: ScaleType = 'major'): string[] {
  return buildScale(parse(tonic), type).map(format)
}

/** A scale up, optionally back down, as an event string with one duration. */
export function scaleLine(
  tonic: string,
  duration: string,
  { type = 'major', down = false }: { type?: ScaleType; down?: boolean } = {},
): string {
  const up = scaleNotes(tonic, type)
  return line(down ? [...up, ...up.slice(0, -1).reverse()] : up, duration)
}

/**
 * A run up the given notes and back down, in quarters: up all, down without the
 * top note, ending on the first note as a half note (n = 8 fills 4 measures of 4/4).
 */
export function upDown(notes: readonly string[], duration = 'q'): string {
  const down = notes.slice(1, -1).reverse()
  return `${line(notes, duration)} ${line(down, duration)} ${notes[0]}:h`
}

/** Fretboard markers for one string: `frets` on `string`, with the finger numbers if given. */
export const onString = (
  string: number,
  frets: readonly number[],
  fingers: readonly number[] = [],
) => frets.map((fret, i) => ({ string, fret, ...(fingers[i] ? { finger: fingers[i] } : {}) }))

/** Notes of a key's scale from the tonic at `octave` (spelled by the key signature). */
export const keyScale = (key: string, octave: number): string[] =>
  scaleOfKey(parseKey(key), octave).map(format)

export type { Pitch }
