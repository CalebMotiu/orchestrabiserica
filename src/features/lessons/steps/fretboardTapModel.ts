/**
 * E6-06 — Pure rules of the fretboard-tap step: which taps are right, where the
 * right spot is shown after a wrong tap, and what the feedback says.
 */
import { displayChordSymbol } from '@/core/chords'
import {
  pitchAt,
  positionsOf,
  stringLabelRo,
  type FretPosition,
  type InstrumentConfig,
} from '@/core/instruments'
import { nameRo, toMidi } from '@/core/pitch'
import { ro, type InstrumentId } from '@/i18n/ro'
import type { StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { chordShapeOf } from './explainModel'

type Target = StepOf<'fretboardTap'>['target']
export type NoteTarget = Extract<Target, { kind: 'note' }>
export type ChordTarget = Extract<Target, { kind: 'chord' }>

export const samePosition = (a: FretPosition, b: FretPosition) =>
  a.string === b.string && a.fret === b.fret

/**
 * The dots of a chord: the step's own positions, else the fretted notes of the
 * guitar shape (E3-06). Open strings are not tapped. Empty when there is no shape.
 */
export function chordTargetPositions(
  target: ChordTarget,
  instrument: InstrumentId,
): FretPosition[] {
  if (target.positions) return target.positions.map(({ string, fret }) => ({ string, fret }))
  const shape = chordShapeOf(target.chord, instrument)
  if (!shape) return []
  return shape.frets.flatMap((fret, string) =>
    typeof fret === 'number' && fret > 0 ? [{ string, fret }] : [],
  )
}

/** Right when the tap sounds the note (any octave-exact position), or is the required one. */
export function isNoteTapCorrect(
  target: NoteTarget,
  tap: FretPosition,
  config: InstrumentConfig,
): boolean {
  if (target.position) return samePosition(tap, target.position)
  return toMidi(pitchAt(tap.string, tap.fret, config)) === toMidi(target.note)
}

/**
 * The spot shown after a wrong tap: the required position; otherwise a place of
 * the note on the board, on the tapped string if it has one, else the lowest fret.
 */
export function revealPosition(
  target: NoteTarget,
  tap: FretPosition | undefined,
  config: InstrumentConfig,
  fretRange: readonly [number, number],
): FretPosition | undefined {
  if (target.position) return target.position
  const shown = positionsOf(target.note, config).filter(
    (p) => p.fret === 0 || (p.fret >= fretRange[0] && p.fret <= fretRange[1]),
  )
  return shown.find((p) => p.string === tap?.string) ?? shown[0]
}

/** "la căsuța 3 pe coarda Mi" or "pe coarda Re liberă". */
export function describePosition(p: FretPosition, config: InstrumentConfig): string {
  return ro.fretboardTap.where(stringLabelRo(p.string, config), p.fret)
}

export function checkNoteTap(
  target: NoteTarget,
  tap: FretPosition,
  config: InstrumentConfig,
  fretRange: readonly [number, number],
): StepOutcome {
  if (isNoteTapCorrect(target, tap, config)) return { correct: true }
  const note = nameRo(target.note)
  const tapped = pitchAt(tap.string, tap.fret, config)
  const sameNote = toMidi(tapped) === toMidi(target.note)
  const expected = revealPosition(target, tap, config, fretRange)
  return {
    correct: false,
    message: sameNote
      ? ro.fretboardTap.wrongPlace(note, expected ? describePosition(expected, config) : '')
      : ro.fretboardTap.wrongNote(
          note,
          expected ? describePosition(expected, config) : undefined,
          nameRo(tapped),
          describePosition(tap, config),
        ),
  }
}

export interface ChordCheck {
  hits: FretPosition[]
  extra: FretPosition[]
  missed: FretPosition[]
}

export function compareChordTaps(
  expected: readonly FretPosition[],
  taps: readonly FretPosition[],
): ChordCheck {
  return {
    hits: taps.filter((t) => expected.some((e) => samePosition(e, t))),
    extra: taps.filter((t) => !expected.some((e) => samePosition(e, t))),
    missed: expected.filter((e) => !taps.some((t) => samePosition(e, t))),
  }
}

/**
 * All dots and nothing else is right. The score gives partial credit for the
 * dots placed, minus the extra ones.
 */
export function checkChordTaps(
  target: ChordTarget,
  expected: readonly FretPosition[],
  taps: readonly FretPosition[],
): StepOutcome {
  const { hits, extra, missed } = compareChordTaps(expected, taps)
  const correct = missed.length === 0 && extra.length === 0
  if (correct) return { correct }
  const score = Math.max(0, (hits.length - extra.length) / Math.max(1, expected.length))
  return {
    correct,
    score,
    message: ro.fretboardTap.chordWrong(
      displayChordSymbol(target.chord),
      hits.length,
      expected.length,
      extra.length,
    ),
  }
}

/** Toggles a dot: a second tap on it takes it away. */
export function toggleTap(taps: readonly FretPosition[], tap: FretPosition): FretPosition[] {
  return taps.some((t) => samePosition(t, tap))
    ? taps.filter((t) => !samePosition(t, tap))
    : [...taps, tap]
}
