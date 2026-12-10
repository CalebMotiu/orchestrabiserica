import type { InstrumentId } from '@/i18n/ro'

export interface InstrumentProgress {
  lessonsDone: number
  stars: number
}

export interface ProgressSummary {
  xp: number
  streakDays: number
  byInstrument: Partial<Record<InstrumentId, InstrumentProgress>>
}

const EMPTY: ProgressSummary = { xp: 0, streakDays: 0, byInstrument: {} }

/**
 * Progress shown in the top bar and on the home cards.
 * Placeholder until E5 connects the Dexie database and Zustand stores.
 */
export function useProgressSummary(): ProgressSummary {
  return EMPTY
}
