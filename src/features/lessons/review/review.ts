/**
 * E6-10 — Reviews: spaced repetition without extra lessons. Each lesson also
 * plays 1–2 interactive exercises from earlier lessons of the same course,
 * marked "Recapitulare". Exercises from the lesson's `reviewFrom` list, with
 * fewer stars, or not practised for a long time are more likely to come back.
 *
 * Everything here is pure: the course, the saved results and the random source
 * are passed in.
 */
import type { Stars } from '@/db/db'
import { roleOf } from '../player/session'
import type { Lesson, Step } from '../schema'

/** An exercise from an earlier lesson, as the player plays it. */
export interface ReviewItem {
  step: Step
  /** The lesson it comes from. */
  lessonId: string
  /** Same id as when it was played in its own lesson, so its history continues. */
  exerciseId: string
}

export interface ReviewCandidate extends ReviewItem {
  /** Named in the lesson's reviewFrom. */
  preferred: boolean
}

/** What the selection needs from a saved exercise result (E5-01). */
export interface ReviewHistoryRow {
  exerciseId: string
  stars: Stars
  createdAt: number
  /** Played as a review (not in its own lesson). */
  review?: boolean
}

const DAY_MS = 24 * 60 * 60 * 1000

/** The exercise id a step is saved under: its id, or '<lessonId>-<n>' (1-based). */
export function exerciseIdOf(lessonId: string, step: Step, index: number): string {
  return step.id ?? `${lessonId}-${index + 1}`
}

/** How many reviews a lesson gets: 2 when it names lessons to review, else 1. */
export function reviewCount(lesson: Pick<Lesson, 'reviewFrom'>): number {
  return lesson.reviewFrom?.length ? 2 : 1
}

/**
 * Interactive exercises of the lessons before `lesson` in the course (never
 * explanations, never mic exercises), plus those of its reviewFrom lessons.
 */
export function reviewCandidates(
  lessons: readonly Lesson[],
  lesson: Pick<Lesson, 'id' | 'reviewFrom'>,
): ReviewCandidate[] {
  const position = lessons.findIndex((l) => l.id === lesson.id)
  const preferred = new Set(lesson.reviewFrom ?? [])
  const sources = lessons.filter(
    (l, i) => l.id !== lesson.id && ((position !== -1 && i < position) || preferred.has(l.id)),
  )
  return sources.flatMap((source) =>
    source.steps.flatMap((step, index) =>
      roleOf(step) === 'interactive'
        ? [
            {
              step,
              lessonId: source.id,
              exerciseId: exerciseIdOf(source.id, step, index),
              preferred: preferred.has(source.id),
            },
          ]
        : [],
    ),
  )
}

/** Exercise ids of the most recent review session, so the next one differs. */
export function lastReviewIds(history: readonly ReviewHistoryRow[]): Set<string> {
  const reviews = history.filter((r) => r.review)
  const latest = Math.max(-Infinity, ...reviews.map((r) => r.createdAt))
  return new Set(reviews.filter((r) => r.createdAt === latest).map((r) => r.exerciseId))
}

/**
 * How much an exercise needs a review: fewer stars and older results weigh
 * more; an exercise never played sits in the middle; reviewFrom doubles it.
 */
export function reviewWeight(
  candidate: Pick<ReviewCandidate, 'preferred'>,
  latest: Pick<ReviewHistoryRow, 'stars' | 'createdAt'> | undefined,
  now: number,
): number {
  let weight: number
  if (!latest) {
    weight = 4
  } else {
    const ageDays = Math.max(0, (now - latest.createdAt) / DAY_MS)
    weight = 1 + (3 - latest.stars) * 3 + Math.min(30, ageDays) / 10
  }
  return candidate.preferred ? weight * 2 : weight
}

export interface PickOptions {
  candidates: readonly ReviewCandidate[]
  /** Saved results of this course's exercises. */
  history: readonly ReviewHistoryRow[]
  count: number
  now: number
  random?: () => number
}

/**
 * Draws `count` different exercises, weighted by reviewWeight, leaving out
 * those of the previous review session (never the same review twice in a row).
 */
export function pickReviews({
  candidates,
  history,
  count,
  now,
  random = Math.random,
}: PickOptions): ReviewItem[] {
  const latest = new Map<string, ReviewHistoryRow>()
  for (const row of history) {
    const seen = latest.get(row.exerciseId)
    if (!seen || row.createdAt >= seen.createdAt) latest.set(row.exerciseId, row)
  }
  const previous = lastReviewIds(history)
  const pool = candidates
    .filter((c) => !previous.has(c.exerciseId))
    .map((c) => ({ c, weight: reviewWeight(c, latest.get(c.exerciseId), now) }))

  const picked: ReviewItem[] = []
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((sum, p) => sum + p.weight, 0)
    let r = random() * total
    let index = pool.findIndex((p) => (r -= p.weight) < 0)
    if (index === -1) index = pool.length - 1
    const [chosen] = pool.splice(index, 1)
    if (!chosen) break
    const { step, lessonId, exerciseId } = chosen.c
    picked.push({ step, lessonId, exerciseId })
  }
  return picked
}
