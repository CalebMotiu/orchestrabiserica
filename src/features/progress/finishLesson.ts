/**
 * E5-03 — What happens when a lesson ends: score it, save the attempt (best stars
 * kept), add the XP and count the day for the streak, and award badges. The result screen shows the returned LessonResult.
 */
import type { Stars } from '@/db/db'
import * as repo from '@/db/repo'
import type { InstrumentId } from '@/i18n/ro'
import { useProgressStore, type ProgressStore } from './progressStore'
import { lessonStars, lessonXp, resultAccuracy, type XpBreakdown } from './scoring'
import { useStatsStore, type StatsStore } from './statsStore'
import type { StreakUpdate } from './streak'
import type { BadgeId } from './badges'
import { useBadgesStore, type BadgesStore } from './badgesStore'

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
  /** Per-step results, saved for reviews (E6-10). A review names the lesson it comes from. */
  exercises?: readonly {
    exerciseId: string
    stars: number
    accuracy: number
    lessonId?: string
    review?: boolean
  }[]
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
  /** Badges earned by this play-through (each only ever once). */
  newBadges: BadgeId[]
}

export interface FinishStores {
  progress: ProgressStore
  stats: StatsStore
  badges: BadgesStore
  /** Where exercise results go; the app database by default. */
  saveExercise?: (result: repo.NewExerciseResult) => Promise<unknown>
}

export async function finishLesson(
  input: FinishedLesson,
  stores: FinishStores = {
    progress: useProgressStore,
    stats: useStatsStore,
    badges: useBadgesStore,
  },
): Promise<LessonResult> {
  const stars = lessonStars(input)
  const outcome = await stores.progress.getState().recordLessonAttempt({
    instrument: input.instrument,
    lessonId: input.lessonId,
    stars,
    at: input.at,
  })
  const saveExercise = stores.saveExercise ?? ((r) => repo.addExerciseResult(r))
  // One time for the whole lesson: a review session is recognised by it (E6-10).
  const createdAt = input.at ?? Date.now()
  try {
    for (const e of input.exercises ?? []) {
      await saveExercise({ ...e, lessonId: e.lessonId ?? input.lessonId, createdAt })
    }
  } catch (error) {
    // The lesson result matters more than the per-step history: keep going.
    console.warn('Exercise results not saved', error)
  }
  const xp = lessonXp(stars, outcome.previousBest)
  await stores.stats.getState().addXp(xp.total)
  const streak = await stores.stats.getState().recordActivity(input.at)
  const newBadges = await stores.badges
    .getState()
    .check(
      { streakBest: streak.streakBest, lessons: stores.progress.getState().lessons },
      { at: input.at },
    )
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
    newBadges,
  }
}
