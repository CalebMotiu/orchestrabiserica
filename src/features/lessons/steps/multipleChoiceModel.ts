/**
 * E6-05 — Pure helpers for the multiple-choice step: the shuffled answer order,
 * a spoken label for each answer, and the slow version of a sound prompt.
 */
import { chordNameRo, displayChordSymbol } from '@/core/chords'
import { nameRo } from '@/core/pitch'
import type { Sound, StepOf } from '../schema'
import { plainText } from './richText'

export type Answer = StepOf<'multipleChoice'>['answers'][number]

/**
 * A random order of the indexes 0…n-1 (Fisher-Yates). The step draws it once when
 * it is shown, so the order stays put until the question comes back as a retry.
 */
export function shuffledOrder(n: number, random: () => number = Math.random): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const swap = order[i] as number
    order[i] = order[j] as number
    order[j] = swap
  }
  return order
}

/** What a screen reader says for an answer, whatever it shows. */
export function answerLabel(answer: Answer): string {
  if ('textRo' in answer) return plainText(answer.textRo)
  if ('note' in answer) return nameRo(answer.note)
  return `${displayChordSymbol(answer.chord)}, ${chordNameRo(answer.chord)}`
}

/** Slow playback: sequences at 60 % of the tempo, chords as notes one by one. */
export const SLOW_TEMPO = 0.6
export const SLOW_SPREAD_MS = 250

/** Whether "slow" sounds any different: a single note does not. */
export function hasSlowVersion(sound: Sound): boolean {
  return sound.kind !== 'note'
}
