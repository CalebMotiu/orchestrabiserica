/**
 * E5-03 — Scoring rules: lesson stars and XP. Pure functions, no storage.
 *
 * Stars
 * - With a mic exercise: the mic exercise's stars, capped by the interactive steps:
 *   under 60 % interactive accuracy the lesson earns at most 1 star.
 * - Without one (theory lessons): stars from interactive accuracy
 *   (≥ 90 % → 3, ≥ 75 % → 2, otherwise 1).
 * - A finished lesson always earns at least 1 star: finishing is itself progress.
 *
 * XP per finished play-through: 10 + 5 per star, plus a one-time 5 bonus the
 * first time the lesson reaches 3 stars. Best stars are kept; replays are allowed
 * and earn XP again.
 */
import type { MascotMood } from '@/components/ui/Mascot'
import type { Stars } from '@/db/db'
import { clampProgress, clampStars } from '@/lib/clamp'

/** Below this interactive accuracy a lesson earns at most 1 star. */
export const LOW_ACCURACY = 0.6
/** Accuracy needed for 3 / 2 stars when a lesson has no mic exercise. */
export const THREE_STAR_ACCURACY = 0.9
export const TWO_STAR_ACCURACY = 0.75

export const XP_PER_LESSON = 10
export const XP_PER_STAR = 5
export const XP_FIRST_THREE_STARS_BONUS = 5

export interface LessonScoreInput {
  /** Stars from the mic exercise (0–3), or null/undefined if the lesson has none. */
  micStars?: number | null
  /** Share of interactive steps answered right, 0–1. */
  interactiveAccuracy: number
}

/** Stars for an interactive-only lesson. */
export function starsFromAccuracy(accuracy: number): Stars {
  const a = clampProgress(accuracy)
  if (a >= THREE_STAR_ACCURACY) return 3
  if (a >= TWO_STAR_ACCURACY) return 2
  return 1
}

export function lessonStars({ micStars, interactiveAccuracy }: LessonScoreInput): Stars {
  const accuracy = clampProgress(interactiveAccuracy)
  const base = micStars == null ? starsFromAccuracy(accuracy) : clampStars(micStars)
  const capped = accuracy < LOW_ACCURACY ? Math.min(base, 1) : base
  return Math.max(1, capped) as Stars
}

export interface XpBreakdown {
  lesson: number
  stars: number
  bonus: number
  total: number
}

/** XP for one play-through, given the lesson's best stars before it. */
export function lessonXp(stars: number, previousBest: number): XpBreakdown {
  const s = clampStars(stars)
  const lesson = XP_PER_LESSON
  const fromStars = XP_PER_STAR * s
  const bonus = s === 3 && clampStars(previousBest) < 3 ? XP_FIRST_THREE_STARS_BONUS : 0
  return { lesson, stars: fromStars, bonus, total: lesson + fromStars + bonus }
}

/** Accuracy shown on the result screen: the mean of what was measured. */
export function resultAccuracy(interactiveAccuracy: number, micAccuracy?: number | null): number {
  const values = [clampProgress(interactiveAccuracy)]
  if (micAccuracy != null) values.push(clampProgress(micAccuracy))
  return values.reduce((a, b) => a + b, 0) / values.length
}

/** Figaro's mood on the result screen. */
export function mascotMoodFor(stars: number): MascotMood {
  const s = clampStars(stars)
  if (s === 3) return 'celebrating'
  if (s === 2) return 'happy'
  return 'encouraging'
}
