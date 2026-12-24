/**
 * E6-10 — Chooses the reviews for a lesson about to start: the course's
 * earlier lessons and the child's saved results (IndexedDB), then pickReviews.
 * A failure means no reviews, never a lesson that does not start.
 */
import { getInstrument } from '@/content/instruments'
import * as repo from '@/db/repo'
import type { InstrumentId } from '@/i18n/ro'
import type { Lesson } from '../schema'
import {
  pickReviews,
  reviewCandidates,
  reviewCount,
  type ReviewHistoryRow,
  type ReviewItem,
} from './review'

export interface ReviewSources {
  /** Saved results of the course. */
  history(lessonPrefix: string): Promise<readonly ReviewHistoryRow[]>
  now(): number
  random(): number
}

const appSources: ReviewSources = {
  history: (prefix) => repo.listCourseExerciseResults(prefix),
  now: () => Date.now(),
  random: () => Math.random(),
}

export async function loadReviews(
  instrument: InstrumentId,
  lesson: Lesson,
  units: readonly { lessons: readonly Lesson[] }[],
  sources: ReviewSources = appSources,
): Promise<ReviewItem[]> {
  const prefix = getInstrument(instrument)?.lessonPrefix
  if (!prefix) return []
  const candidates = reviewCandidates(
    units.flatMap((u) => u.lessons),
    lesson,
  )
  if (candidates.length === 0) return []
  const history = await sources.history(prefix).catch((error: unknown) => {
    console.warn('Exercise history not loaded; reviews are chosen without it', error)
    return []
  })
  return pickReviews({
    candidates,
    history,
    count: reviewCount(lesson),
    now: sources.now(),
    random: sources.random,
  })
}
