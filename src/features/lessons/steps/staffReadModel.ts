/**
 * E6-07 — Pure rules of the staff-reading drill: the run of notes, which answer
 * buttons it needs, how an answer is judged, and the score (with notes per minute
 * in timer mode).
 */
import { STEPS, nameRo, type Alter, type Pitch, type Step } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import type { StepOutcome } from '../player/session'

/** Notes shown on the staff at once: one 4/4 measure of quarter notes. */
export const GROUP_SIZE = 4

/** Read at least this share right and the step counts as passed (no retry). */
export const PASS_SCORE = 0.8

/**
 * `count` notes drawn from the pool, never the same note twice in a row when the
 * pool has more than one (a repeat looks like the app did not move on).
 */
export function makeRun(
  pool: readonly Pitch[],
  count: number,
  random: () => number = Math.random,
): Pitch[] {
  const run: Pitch[] = []
  for (let i = 0; i < count; i++) {
    const previous = run.at(-1)
    const choices = pool.length > 1 && previous ? pool.filter((p) => !samePitch(p, previous)) : pool
    const pick = choices[Math.floor(random() * choices.length)] ?? pool[0]
    if (pick) run.push(pick)
  }
  return run
}

const samePitch = (a: Pitch, b: Pitch) =>
  a.step === b.step && a.alter === b.alter && a.octave === b.octave

/** The group of notes on the staff while note `index` is being read. */
export function groupOf<T>(run: readonly T[], index: number): { notes: T[]; offset: number } {
  const offset = Math.floor(index / GROUP_SIZE) * GROUP_SIZE
  return { notes: run.slice(offset, offset + GROUP_SIZE), offset }
}

/** ♯/♭ buttons are shown when the step asks for them or a note of the pool needs one. */
export function needsAccidentals(pool: readonly Pitch[], asked: boolean): boolean {
  return asked || pool.some((p) => p.alter !== 0)
}

export interface NameAnswer {
  step: Step
  alter: Alter
}

/**
 * The name is judged as written: in Re major the note on the Fa line is Fa♯, and
 * "Fa" is wrong. Octaves do not matter, the name does.
 */
export function isRightName(note: Pitch, answer: NameAnswer): boolean {
  return note.step === answer.step && note.alter === answer.alter
}

export const answerName = (answer: NameAnswer) => nameRo({ ...answer, octave: 4 })

export const NOTE_BUTTONS: readonly Step[] = STEPS

/**
 * The outcome of a drill. `elapsedMs` is the time from the start to the last answer
 * (or to the end of the timer); notes per minute counts the right answers.
 */
export function scoreRun({
  results,
  total,
  elapsedMs,
  timed,
  timedOut,
}: {
  results: readonly boolean[]
  total: number
  elapsedMs?: number
  timed: boolean
  timedOut?: boolean
}): StepOutcome & { notesPerMinute?: number } {
  const right = results.filter(Boolean).length
  const score = total > 0 ? right / total : 0
  const parts = [ro.staffRead.summary(right, total)]
  let notesPerMinute: number | undefined
  if (timed) {
    if (timedOut) parts.unshift(ro.staffRead.timeUp)
    const minutes = Math.max(elapsedMs ?? 0, 1000) / 60000
    notesPerMinute = Math.round(right / minutes)
    parts.push(ro.staffRead.rate(notesPerMinute))
  }
  return {
    correct: score >= PASS_SCORE && !timedOut,
    score,
    accuracy: score,
    message: parts.join(' '),
    ...(notesPerMinute !== undefined ? { notesPerMinute } : {}),
  }
}
