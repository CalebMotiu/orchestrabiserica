/**
 * E6-03 — Lesson session: the pure state machine behind the player.
 *
 * A lesson is a queue of items (its steps, then its mic exercise). Each item is
 * answered, then confirmed with "Continuă". An interactive step answered wrong
 * the first time goes once more to the end of the queue; only the first attempt
 * counts for the score. Nothing here touches storage: the result is handed to
 * finishLesson (E5-03) only when the queue is done.
 */
import type { Stars } from '@/db/db'
import type { Lesson, Step } from '../schema'

/** How a step reports what happened. */
export interface StepOutcome {
  correct: boolean
  /** 0–1 for steps with partial credit (a run of 10 notes, a rhythm); defaults to correct ? 1 : 0. */
  score?: number
  /** Mic exercises: stars (0–3) and accuracy (0–1) as measured. */
  stars?: number
  accuracy?: number
  /** Overrides the feedback text (e.g. "Ai atins Fa#, la căsuța 2"). */
  message?: string
  /** A placeholder for a step type not built yet: passed, but not scored. */
  skipped?: boolean
}

/** explain = read and continue; interactive = graded, re-queued once when wrong; mic = graded by stars. */
export type StepRole = 'explain' | 'interactive' | 'mic'

export function roleOf(step: Step): StepRole {
  if (step.type === 'explain') return 'explain'
  if (step.type.startsWith('mic')) {
    return 'mic'
  }
  return 'interactive'
}

export interface QueueItem {
  step: Step
  /**
   * The step's identity: its position in the lesson (steps, then the mic
   * exercise); reviews are numbered after them.
   */
  stepIndex: number
  /** A second try of a step answered wrong. */
  retry: boolean
  /** An exercise from an earlier lesson ("Recapitulare", E6-10). */
  review?: { lessonId: string; exerciseId: string }
}

/** A review to play, as chosen by pickReviews (E6-10). */
export interface SessionReview {
  step: Step
  lessonId: string
  exerciseId: string
}

export interface SessionState {
  queue: QueueItem[]
  /** Index in `queue` of the current item. */
  position: number
  /** answering → (checked) → feedback → (continue) → next item. */
  phase: 'answering' | 'feedback'
  /** Outcome of the current item, during feedback. */
  outcome: StepOutcome | undefined
  /** First-attempt outcomes, by stepIndex. */
  firstAttempts: Record<number, StepOutcome>
  done: boolean
}

export type SessionAction = { type: 'answer'; outcome: StepOutcome } | { type: 'continue' }

/** The lesson's steps, then the reviews, then the mic exercise. */
export function lessonItems(lesson: Lesson, reviews: readonly SessionReview[] = []): QueueItem[] {
  const steps = lesson.steps.map((step, stepIndex) => ({ step, stepIndex, retry: false }))
  const firstReview = lesson.steps.length + 1
  const review = reviews.map(({ step, lessonId, exerciseId }, k) => ({
    step,
    stepIndex: firstReview + k,
    retry: false,
    review: { lessonId, exerciseId },
  }))
  const mic = lesson.micExercise
    ? [{ step: lesson.micExercise, stepIndex: lesson.steps.length, retry: false }]
    : []
  return [...steps, ...review, ...mic]
}

/**
 * The lesson to play (E9): when it has variants, one is picked at random and its
 * steps follow the lesson's own; its mic exercise replaces the lesson's.
 */
export function resolveVariant(lesson: Lesson, random: () => number = Math.random): Lesson {
  const { variants } = lesson
  if (!variants?.length) return lesson
  const variant = variants[Math.min(variants.length - 1, Math.floor(random() * variants.length))]
  if (!variant) return lesson
  return {
    ...lesson,
    steps: [...lesson.steps, ...variant.steps],
    micExercise: variant.micExercise ?? lesson.micExercise,
    variants: undefined,
  }
}

export function startSession(
  lesson: Lesson,
  reviews: readonly SessionReview[] = [],
  random: () => number = Math.random,
): SessionState {
  return {
    queue: lessonItems(resolveVariant(lesson, random), reviews),
    position: 0,
    phase: 'answering',
    outcome: undefined,
    firstAttempts: {},
    done: false,
  }
}

export function currentItem(state: SessionState): QueueItem | undefined {
  return state.done ? undefined : state.queue[state.position]
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  const item = currentItem(state)
  if (!item) return state

  if (action.type === 'answer') {
    if (state.phase !== 'answering') return state
    const firstAttempts =
      item.retry || item.stepIndex in state.firstAttempts
        ? state.firstAttempts
        : { ...state.firstAttempts, [item.stepIndex]: action.outcome }
    return { ...state, phase: 'feedback', outcome: action.outcome, firstAttempts }
  }

  // continue: explain steps continue straight from 'answering'; others after feedback.
  if (state.phase === 'answering' && roleOf(item.step) !== 'explain') return state
  let queue = state.queue
  if (
    state.phase === 'feedback' &&
    state.outcome?.correct === false &&
    !item.retry &&
    roleOf(item.step) === 'interactive'
  ) {
    queue = [...queue, { ...item, retry: true }]
  }
  const position = state.position + 1
  return {
    ...state,
    queue,
    position,
    phase: 'answering',
    outcome: undefined,
    done: position >= queue.length,
  }
}

/** 0–1: share of the queue already passed (grows a little slower when retries are added). */
export function sessionProgress(state: SessionState): number {
  if (state.queue.length === 0) return 1
  const passed = state.position + (state.phase === 'feedback' ? 1 : 0)
  return Math.min(1, passed / state.queue.length)
}

const scoreOf = (outcome: StepOutcome) =>
  Math.min(1, Math.max(0, outcome.score ?? (outcome.correct ? 1 : 0)))

export interface ExerciseScore {
  /** step.id, or '<lessonId>-<n>' (1-based) when the step has none. */
  exerciseId: string
  stars: Stars
  accuracy: number
  /** Reviews: the lesson the exercise comes from (else the lesson played). */
  lessonId?: string
  review?: boolean
}

export interface SessionScore {
  /** Mean first-attempt score of the interactive steps; 1 when there are none. */
  interactiveAccuracy: number
  /** Mean of the mic steps' stars (rounded), or null without mic steps. */
  micStars: number | null
  micAccuracy: number | null
  /** One row per graded step (reviews included), for exerciseResults (E5-01) and reviews (E6-10). */
  exercises: ExerciseScore[]
}

function starsForScore(score: number): Stars {
  if (score >= 0.9) return 3
  if (score >= 0.75) return 2
  return score > 0 ? 1 : 0
}

export function scoreSession(lesson: Lesson, state: SessionState): SessionScore {
  const interactive: number[] = []
  const micStars: number[] = []
  const micAccuracy: number[] = []
  const exercises: ExerciseScore[] = []

  state.queue.forEach(({ step, stepIndex, retry, review }) => {
    const role = roleOf(step)
    const outcome = state.firstAttempts[stepIndex]
    if (retry || role === 'explain' || !outcome || outcome.skipped) return
    const score = scoreOf(outcome)
    let stars = starsForScore(score)
    if (review) {
      // Saved to the exercise's own history; the lesson's stars are about this lesson.
      exercises.push({ ...review, review: true, stars, accuracy: outcome.accuracy ?? score })
      return
    }
    if (role === 'interactive') {
      interactive.push(score)
    } else {
      stars = Math.min(3, Math.max(0, Math.round(outcome.stars ?? stars))) as Stars
      micStars.push(stars)
      micAccuracy.push(outcome.accuracy ?? score)
    }
    exercises.push({
      exerciseId: step.id ?? `${lesson.id}-${stepIndex + 1}`,
      stars,
      accuracy: outcome.accuracy ?? score,
    })
  })

  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
  return {
    interactiveAccuracy: interactive.length ? mean(interactive) : 1,
    micStars: micStars.length ? Math.round(mean(micStars)) : null,
    micAccuracy: micAccuracy.length ? mean(micAccuracy) : null,
    exercises,
  }
}
