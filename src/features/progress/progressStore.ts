/**
 * E5-02 — Per-lesson progress (Zustand), hydrated from Dexie and written through.
 *
 * Screens read from here, never from the database, so finishing a lesson updates
 * the home cards and the lesson map at once. Writes go to IndexedDB first; if the
 * database is unavailable (private mode, quota) the same rule runs in memory so
 * the session still works.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import type { InstrumentId } from '@/i18n/ro'
import { db as defaultDb, type AppDB, type LessonProgress, type Stars } from '@/db/db'
import * as repo from '@/db/repo'

export type LessonKey = `${InstrumentId}:${string}`

export function lessonKey(instrument: InstrumentId, lessonId: string): LessonKey {
  return `${instrument}:${lessonId}`
}

export interface InstrumentTotals {
  /** Lessons with at least one star. */
  lessonsDone: number
  /** Sum of best stars. */
  stars: number
}

export interface ProgressState {
  hydrated: boolean
  lessons: Partial<Record<LessonKey, LessonProgress>>
  /** Loads from the database once; later calls return the same promise. */
  hydrate(): Promise<void>
  /** Re-reads the database (after import or reset). */
  reload(): Promise<void>
  recordLessonAttempt(attempt: repo.LessonAttempt): Promise<repo.LessonAttemptOutcome>
}

export type ProgressStore = UseBoundStore<StoreApi<ProgressState>>

export function createProgressStore(database: AppDB = defaultDb): ProgressStore {
  let hydration: Promise<void> | undefined
  return create<ProgressState>()((set, get) => ({
    hydrated: false,
    lessons: {},

    hydrate() {
      hydration ??= repo
        .listLessonProgress(undefined, database)
        .then((rows) => {
          const lessons: ProgressState['lessons'] = {}
          for (const row of rows) lessons[lessonKey(row.instrument, row.lessonId)] = row
          set({ lessons, hydrated: true })
        })
        .catch((error: unknown) => {
          console.warn('Progress not loaded from IndexedDB', error)
          set({ hydrated: true })
        })
      return hydration
    },

    reload() {
      hydration = undefined
      return get().hydrate()
    },

    async recordLessonAttempt(attempt) {
      await get().hydrate()
      const key = lessonKey(attempt.instrument, attempt.lessonId)
      let outcome: repo.LessonAttemptOutcome
      try {
        outcome = await repo.recordLessonAttempt(attempt, database)
      } catch (error) {
        console.warn('Progress not saved to IndexedDB', error)
        outcome = repo.applyLessonAttempt(get().lessons[key], attempt)
      }
      set((s) => ({ lessons: { ...s.lessons, [key]: outcome.progress } }))
      return outcome
    },
  }))
}

export const useProgressStore = createProgressStore()

// ---------- Selectors (pure, also used outside React) ----------

export function bestStarsOf(
  lessons: ProgressState['lessons'],
  instrument: InstrumentId,
  lessonId: string,
): Stars {
  return lessons[lessonKey(instrument, lessonId)]?.bestStars ?? 0
}

export function totalsOf(
  lessons: ProgressState['lessons'],
  instrument: InstrumentId,
): InstrumentTotals {
  let lessonsDone = 0
  let stars = 0
  for (const row of Object.values(lessons)) {
    if (!row || row.instrument !== instrument) continue
    if (row.completedAt !== null) lessonsDone++
    stars += row.bestStars
  }
  return { lessonsDone, stars }
}

/** Best stars of one lesson (re-renders only when that number changes). */
export function useBestStars(instrument: InstrumentId, lessonId: string): Stars {
  return useProgressStore((s) => bestStarsOf(s.lessons, instrument, lessonId))
}
