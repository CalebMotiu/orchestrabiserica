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

// ---------------------------------------------------------------------------
// Guitar helpers (E9).

/** Bass note of the open chords of the course (sounding pitch), for the rhythm staff. */
export const CHORD_ROOT: Record<string, string> = {
  Em: 'E2',
  Am: 'A2',
  E: 'E2',
  A: 'A2',
  Dm: 'D3',
  D: 'D3',
  G: 'G2',
  C: 'C3',
  G7: 'G2',
  A7: 'A2',
  D7: 'D3',
  E7: 'E2',
  C7: 'C3',
  F: 'F2',
  Bm: 'B2',
}

/**
 * A rhythm staff: one measure of four down-strokes per chord, the chord symbol
 * above the first stroke and ↓ arrows (E9: rhythm lessons show melody line,
 * chord above, arrows). The line is the chord's bass note.
 */
export function strumStaff(chords: readonly string[]) {
  const root = (chord: string) => CHORD_ROOT[chord] ?? 'E2'
  return {
    kind: 'staff' as const,
    timeSig: '4/4' as const,
    events: chords.map((c) => line(Array<string>(4).fill(root(c)), 'q')).join(' '),
    chords: chords.flatMap((c) => [c, null, null, null]),
    arrows: chords.flatMap(() => Array<'down'>(4).fill('down')),
  }
}

/** The bass-note rhythm of a chord progression as an event string, `n` quarters a chord. */
export const strumRhythm = (chords: readonly string[], perChord = 4): string =>
  chords.map((c) => line(Array<string>(perChord).fill(CHORD_ROOT[c] ?? 'E2'), 'q')).join(' ')

/** A "what chord is this diagram?" question with two wrong answers. */
export const diagramQuestion = (
  chord: string,
  wrong: readonly [string] | readonly [string, string],
  variant?: 'open' | 'easy' | 'mini' | 'barre',
  promptRo = 'Ce acord arată diagrama?',
): StepInput =>
  choice(promptRo, [chord, ...wrong], 0, `Diagrama arată acordul ${chord}.`, {
    prompt: { kind: 'chordDiagram', chord, ...(variant ? { variant } : {}) },
  })

/** Tap the fingers of a chord on the fretboard (positions from the chord shape library). */
export const tapChord = (promptRo: string, chord: string): StepInput => ({
  type: 'fretboardTap',
  promptRo,
  target: { kind: 'chord', chord },
})

/** The end-of-lesson "chord changes" exercise, `strum` quarter down-strokes by default. */
export const playChords = (
  promptRo: string,
  measures: readonly string[],
  bpm: number,
  strum: { value: string; pattern: readonly ('down' | 'up' | 'rest' | 'ghost')[] } = {
    value: 'q',
    pattern: ['down', 'down', 'down', 'down'],
  },
  timeSig: TimeSig = '4/4',
) => ({
  type: 'micChords' as const,
  promptRo,
  measures: [...measures],
  timeSig,
  bpm,
  strum: { value: strum.value, pattern: [...strum.pattern] },
})

type TimeSig = '4/4' | '3/4' | '2/4' | '6/8'

type StrumSlot = 'down' | 'up' | 'rest' | 'ghost'

/**
 * A rhythm staff for a strum pattern repeated in every measure (E9): a note per
 * stroke on the chord's bass note, a rest for rests and ghost strokes, the chord
 * above the first stroke and the arrows below (ghost strokes lighter).
 */
export function patternStaff(
  chords: readonly string[],
  value: string,
  pattern: readonly StrumSlot[],
  timeSig: TimeSig = '4/4',
) {
  const root = (c: string) => CHORD_ROOT[c] ?? 'E2'
  const slots = chords.flatMap((chord) =>
    pattern.map((slot, i) => ({ chord: i === 0 ? chord : null, slot, i, root: root(chord) })),
  )
  return {
    kind: 'staff' as const,
    timeSig,
    events: slots
      .map((s) => (s.slot === 'rest' || s.slot === 'ghost' ? `r:${value}` : `${s.root}:${value}`))
      .join(' '),
    chords: slots.map((s) => s.chord),
    arrows: slots.map((s) =>
      s.slot === 'rest'
        ? null
        : s.slot === 'ghost'
          ? s.i % 2 === 0
            ? ('ghostDown' as const)
            : ('ghostUp' as const)
          : s.slot,
    ),
  }
}

/** A fingerpicked "chord changes" exercise: the chord is checked over each whole measure. */
export const pickChords = (
  promptRo: string,
  measures: readonly string[],
  bpm: number,
  timeSig: TimeSig = '4/4',
) => ({
  type: 'micChords' as const,
  promptRo,
  measures: [...measures],
  timeSig,
  bpm,
  technique: 'fingerpicking' as const,
})

/**
 * One exercise that switches mode (E9-04, C20): measure `i` is strummed or
 * picked as `techniques[i]` says; both parts are scored.
 */
export const mixChords = (
  promptRo: string,
  measures: readonly string[],
  techniques: readonly ('strum' | 'fingerpicking')[],
  bpm: number,
  strum: { value: string; pattern: readonly ('down' | 'up' | 'rest' | 'ghost')[] },
  timeSig: TimeSig = '4/4',
) => ({
  ...playChords(promptRo, measures, bpm, strum, timeSig),
  techniques: [...techniques],
})

/** 3/4 strum slots in eighths: ↓ (held) ↓↑ ↓↑ — the hymn rhythm of C26. */
export const WALTZ = ['down', 'rest', 'down', 'up', 'down', 'up'] as const
/** 3/4 with a down-stroke on every beat (C20, before the hymn rhythm is taught). */
export const WALTZ_QUARTERS = ['down', 'down', 'down'] as const
