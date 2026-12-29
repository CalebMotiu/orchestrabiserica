/**
 * E6-03 — Lesson player shell (docs/design/04-*): progress bar, close with
 * confirmation, one step at a time from the registry, "Verifică" / "Continuă",
 * feedback with Figaro, wrong answers once more at the end, then the E5-03 result.
 * Nothing is saved until the last step: leaving mid-lesson leaves no trace.
 * Keyboard: Enter = the bottom button, Escape = leave.
 */
import { plainText } from '../steps/richText'
import { useCallback, useEffect, useReducer, useRef, useState, type ComponentType } from 'react'
import { ACCENT } from '@/components/instruments/accent'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { StreakChip } from '@/components/ui/Chips'
import { Mascot } from '@/components/ui/Mascot'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { CloseIcon } from '@/components/ui/icons'
import { giveFeedback } from '@/features/feedback/effects'
import { MetronomePanel } from '@/features/metronome/MetronomePanel'
import { finishLesson, type LessonResult } from '@/features/progress/finishLesson'
import { ResultScreen } from '@/features/progress/ResultScreen'
import { useProgressSummary } from '@/features/progress/useProgressSummary'
import { ro, type InstrumentId } from '@/i18n/ro'
import { lessonNumber } from '../map/lessonMap'
import type { Lesson } from '../schema'
import {
  currentItem,
  roleOf,
  scoreSession,
  sessionProgress,
  sessionReducer,
  startSession,
  type QueueItem,
  type SessionReview,
  type StepOutcome,
} from './session'
import { DEFAULT_STEPS, type StepRegistry } from './registry'
import type { StepProps } from './steps'

export interface LessonPlayerProps {
  instrument: InstrumentId
  lesson: Lesson
  /** Leaving (✕ confirmed) goes here: the lesson map. */
  exitTo(): void
  /** "Continuă" on the result screen: the next lesson, or the map after the last one. */
  continueTo(): void
  /** Step components; tests and demos can swap them. */
  steps?: StepRegistry
  /** Defaults to E5-03's finishLesson with the app's stores. */
  finish?: typeof finishLesson
  /**
   * Chooses the reviews from earlier lessons (E6-10), again for every run, so
   * "Repetă" does not bring back the same ones. None when omitted.
   */
  reviews?: () => Promise<readonly SessionReview[]>
}

/** Reviews that take longer than this to choose are skipped: the lesson starts anyway. */
export const REVIEW_WAIT_MS = 1500

export function LessonPlayer(props: LessonPlayerProps) {
  // "Repetă" starts a fresh run.
  const [attempt, setAttempt] = useState(0)
  return <ReviewGate key={attempt} {...props} onRepeat={() => setAttempt((n) => n + 1)} />
}

type RunProps = LessonPlayerProps & { onRepeat(): void }

/** Waits (briefly) for the run's reviews, then starts it. */
function ReviewGate(props: RunProps) {
  const { reviews } = props
  const [chosen, setChosen] = useState<readonly SessionReview[] | null>(reviews ? null : [])
  useEffect(() => {
    if (!reviews) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const giveUp = new Promise<readonly SessionReview[]>((resolve) => {
      timer = setTimeout(() => resolve([]), REVIEW_WAIT_MS)
    })
    void Promise.race([reviews().catch(() => []), giveUp]).then((items) => {
      clearTimeout(timer)
      if (alive) setChosen(items)
    })
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [reviews])
  // A few milliseconds at most: nothing to show yet.
  if (!chosen) return null
  return <LessonRun {...props} chosenReviews={chosen} />
}

function LessonRun({
  instrument,
  lesson,
  exitTo,
  continueTo,
  steps = DEFAULT_STEPS,
  finish = finishLesson,
  onRepeat,
  chosenReviews,
}: RunProps & { chosenReviews: readonly SessionReview[] }) {
  const [state, dispatch] = useReducer(sessionReducer, undefined, () =>
    startSession(lesson, chosenReviews),
  )
  const [pending, setPending] = useState<{ check: () => StepOutcome } | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [result, setResult] = useState<LessonResult>()
  const [, setCrash] = useState()
  const { streakDays } = useProgressSummary()
  const item = currentItem(state)

  const onPending = useCallback(
    (check: (() => StepOutcome) | null) => setPending(check ? { check } : null),
    [],
  )
  const answer = useCallback((outcome: StepOutcome) => {
    dispatch({ type: 'answer', outcome })
    if (!outcome.skipped) giveFeedback(outcome.correct ? 'success' : 'error')
    // A placeholder step has nothing to give feedback on.
    if (outcome.skipped) {
      setPending(null)
      dispatch({ type: 'continue' })
    }
  }, [])
  const next = useCallback(() => {
    setPending(null)
    dispatch({ type: 'continue' })
  }, [])

  /** The bottom button: Continuă (explanation, feedback) or Verifică. */
  const primary = (() => {
    if (!item) return undefined
    if (state.phase === 'feedback' || roleOf(item.step) === 'explain') return next
    return pending ? () => answer(pending.check()) : undefined
  })()

  // Finish once, when the queue runs out.
  const finishing = useRef(false)
  useEffect(() => {
    if (!state.done || finishing.current) return
    finishing.current = true
    const score = scoreSession(lesson, state)
    finish({
      instrument,
      lessonId: lesson.id,
      interactiveAccuracy: score.interactiveAccuracy,
      micStars: score.micStars,
      micAccuracy: score.micAccuracy,
      exercises: score.exercises,
    }).then(setResult, (error: unknown) =>
      setCrash(() => {
        throw error
      }),
    )
  }, [state, lesson, instrument, finish])

  // Keyboard (laptop): Enter presses the bottom button, Escape asks to leave.
  const keys = useRef({ primary, leaving })
  useEffect(() => {
    keys.current = { primary, leaving }
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keys.current.leaving || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      if (e.key === 'Escape') {
        setLeaving(true)
      } else if (e.key === 'Enter') {
        // Focused buttons and fields handle Enter themselves.
        if ((e.target as Element | null)?.closest?.('button, a, input, textarea, select')) return
        e.preventDefault()
        keys.current.primary?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const number = lessonNumber(lesson.id)

  if (state.done) {
    if (!result) {
      return (
        <p role="status" className="flex min-h-dvh items-center justify-center text-ink-muted">
          {ro.player.saving}
        </p>
      )
    }
    return (
      <ResultScreen
        result={result}
        lessonLabel={ro.lessonMap.lessonEyebrow(number, lesson.titleRo)}
        onRepeat={onRepeat}
        onContinue={continueTo}
      />
    )
  }
  if (!item) return null

  const Step = steps[item.step.type] as ComponentType<StepProps>

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-48">
      <header className="flex items-center gap-3">
        <button
          type="button"
          aria-label={ro.common.close}
          onClick={() => setLeaving(true)}
          className="-ml-2 flex size-tap shrink-0 items-center justify-center rounded-pill text-ink-muted"
        >
          <CloseIcon />
        </button>
        <ProgressBar value={sessionProgress(state)} tone="success" label={ro.player.progress} />
        <StreakChip days={streakDays} />
      </header>

      <main className="mt-6 flex flex-1 flex-col gap-4" data-step-type={item.step.type}>
        <div>
          <p className={`text-caption uppercase ${ACCENT[instrument].text}`}>
            {eyebrowOf(item, lesson)}
          </p>
          <h1 className="mt-1 text-heading">{headingOf(item, lesson)}</h1>
        </div>
        <Step
          key={state.position}
          step={item.step}
          instrument={instrument}
          outcome={state.phase === 'feedback' ? state.outcome : undefined}
          onPending={onPending}
          onComplete={answer}
        />
        <p className="mt-auto hidden pt-6 text-center text-small text-ink-muted md:block">
          {ro.player.keyboardHint}
        </p>
      </main>

      <Feedback item={item} phase={state.phase} outcome={state.outcome} primary={primary} />
      {/* Hidden during feedback, where it would cover the message. */}
      {state.phase === 'answering' && <MetronomePanel />}

      <Modal open={leaving} onClose={() => setLeaving(false)} title={ro.player.leaveTitle}>
        <p className="text-body text-ink-muted">{ro.player.leaveBody}</p>
        <div className="mt-5 flex flex-col gap-3">
          <Button block size="lg" onClick={() => setLeaving(false)}>
            {ro.player.stay}
          </Button>
          <Button block variant="secondary" onClick={exitTo}>
            {ro.player.leave}
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function eyebrowOf(item: QueueItem, lesson: Lesson): string {
  const parts: string[] = [ro.player.eyebrow[item.step.type]]
  if (item.review) parts.unshift(ro.player.review)
  if (item.step.type === 'explain') parts.push(lesson.titleRo)
  if (item.retry) parts.push(ro.player.retry)
  return parts.join(' · ')
}

function headingOf(item: QueueItem, lesson: Lesson): string {
  const { step } = item
  // Headings are plain text: {#} becomes ♯, **bold** loses its stars.
  return plainText(step.type === 'explain' ? (step.titleRo ?? lesson.titleRo) : step.promptRo)
}

function feedbackMessage(item: QueueItem, outcome: StepOutcome): string | undefined {
  if (outcome.message) return outcome.message
  const explanation = item.step.type === 'multipleChoice' ? item.step.explanationRo : undefined
  if (outcome.correct) return explanation
  const isInteractive = roleOf(item.step) === 'interactive'
  const after = !isInteractive
    ? undefined
    : item.retry
      ? ro.player.wrongLastTry
      : ro.player.wrongWillRepeat
  return [explanation, after].filter(Boolean).join(' ') || undefined
}

function Feedback({
  item,
  phase,
  outcome,
  primary,
}: {
  item: QueueItem
  phase: 'answering' | 'feedback'
  outcome: StepOutcome | undefined
  primary: (() => void) | undefined
}) {
  if (phase === 'feedback' && outcome) {
    const correct = outcome.correct
    return (
      <BottomCta
        tone={correct ? 'success' : 'error'}
        title={correct ? ro.player.correctTitle : ro.player.wrongTitle}
        message={feedbackMessage(item, outcome)}
        aside={
          <Mascot
            mood={correct ? 'happy' : 'encouraging'}
            size={56}
            className="-my-1 motion-safe:animate-mascot-hop"
          />
        }
      >
        <Button
          // Its own element (not the reused Verifică button), so autoFocus applies.
          key="feedback"
          block
          size="lg"
          variant={correct ? 'success' : 'danger'}
          onClick={primary}
          // Ready for Enter / Space right away.
          autoFocus
        >
          {correct ? ro.common.continue : ro.player.gotIt}
        </Button>
      </BottomCta>
    )
  }
  const explain = roleOf(item.step) === 'explain'
  // Mic exercises bring their own bar (Pornește / Pauză) and finish by themselves.
  if (roleOf(item.step) === 'mic') return null
  return (
    <BottomCta>
      <Button block size="lg" disabled={!primary} onClick={primary}>
        {explain ? ro.common.continue : ro.common.check}
      </Button>
    </BottomCta>
  )
}
