/**
 * E5-03 — What happens when a lesson ends: score it, save the attempt (best stars
 * kept), add the XP and count the day for the streak. The result screen shows the returned LessonResult.
 */
import type { Stars } from '@/db/db'
import type { InstrumentId } from '@/i18n/ro'
import { useProgressStore, type ProgressStore } from './progressStore'
import { lessonStars, lessonXp, resultAccuracy, type XpBreakdown } from './scoring'
import { useStatsStore, type StatsStore } from './statsStore'
import type { StreakUpdate } from './streak'

export interface FinishedLesson {
  instrument: InstrumentId
  lessonId: string
  /** Mic exercise stars (0–3), or null when the lesson has no mic exercise. */
  micStars?: number | null
  /** Mic exercise accuracy 0–1, if any. */
  micAccuracy?: number | null
  /** Share of interactive steps answered right, 0–1. */
  interactiveAccuracy: number
  /** Epoch ms; defaults to now. */
  at?: number
}

export interface LessonResult {
  instrument: InstrumentId
  lessonId: string
  /** Stars of this play-through. */
  stars: Stars
  previousBest: Stars
  bestStars: Stars
  /** This play-through beat the previous best. */
  improved: boolean
  firstCompletion: boolean
  xp: XpBreakdown
  /** 0–1. */
  accuracy: number
  /** Streak after this lesson (a finished lesson counts the day). */
  streak: StreakUpdate
}

export interface FinishStores {
  progress: ProgressStore
  stats: StatsStore
}

export async function finishLesson(
  input: FinishedLesson,
  stores: FinishStores = { progress: useProgressStore, stats: useStatsStore },
): Promise<LessonResult> {
  const stars = lessonStars(input)
  const outcome = await stores.progress.getState().recordLessonAttempt({
    instrument: input.instrument,
    lessonId: input.lessonId,
    stars,
    at: input.at,
  })
  const xp = lessonXp(stars, outcome.previousBest)
  await stores.stats.getState().addXp(xp.total)
  const streak = await stores.stats.getState().recordActivity(input.at)
  return {
    instrument: input.instrument,
    lessonId: input.lessonId,
    stars,
    previousBest: outcome.previousBest,
    bestStars: outcome.progress.bestStars,
    improved: outcome.improved,
    firstCompletion: outcome.firstCompletion,
    xp,
    accuracy: resultAccuracy(input.interactiveAccuracy, input.micAccuracy),
    streak,
  }
}
