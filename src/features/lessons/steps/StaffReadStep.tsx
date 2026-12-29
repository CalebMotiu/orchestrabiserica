/**
 * E6-07 — Read the staff (docs/design/04 Pas 4 — citește nota). One note: pick
 * its name, then "Verifică" (as in the design). A run of notes: a drill where the
 * highlighted note is answered with one tap and the next one lights up; the step
 * ends by itself with a score. Timer mode ("10 note pe timp") starts on a button
 * and reports notes per minute.
 */
import { useEffect, useRef, useState } from 'react'
import { Staff } from '@/components/notation/Staff'
import { Button } from '@/components/ui/Button'
import { getInstrumentConfig, type InstrumentConfig } from '@/core/instruments'
import { nameRo, type Alter, type Pitch, type Step } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepOf } from '../schema'
import type { StepProps } from '../player/steps'
import { isFretted, noteRun } from './explainModel'
import {
  NOTE_BUTTONS,
  answerName,
  groupOf,
  isRightName,
  makeRun,
  needsAccidentals,
  scoreRun,
  type NameAnswer,
} from './staffReadModel'

type StaffReadData = StepOf<'staffRead'>

/** The wall clock, in ms (a function, so the timer reads it outside render). */
const clock = () => Date.now()

const CARD = 'rounded-xl border-2 border-line bg-surface-raised p-3'

export function StaffReadStep(props: StepProps<StaffReadData>) {
  const { step } = props
  const [run] = useState(() => makeRun(step.notePool, step.count))
  const config = isFretted(props.instrument) ? getInstrumentConfig(props.instrument) : undefined
  return run.length === 1 && !step.timed ? (
    <SingleNote {...props} note={run[0] as Pitch} config={config} />
  ) : (
    <Drill {...props} run={run} config={config} />
  )
}

type Extra = { config: InstrumentConfig | undefined }

/** The design's screen: pick a name, then Verifică. */
function SingleNote({
  step,
  outcome,
  onPending,
  note,
  config,
}: StepProps<StaffReadData> & Extra & { note: Pitch }) {
  const [chosen, setChosen] = useState<NameAnswer>()
  const checked = outcome !== undefined

  const choose = (answer: NameAnswer) => {
    setChosen(answer)
    onPending(() =>
      isRightName(note, answer)
        ? { correct: true }
        : { correct: false, message: ro.staffRead.wrong(nameRo(note), answerName(answer)) },
    )
  }

  const stateOf = (name: Step): ButtonState => {
    const isChosen = chosen?.step === name
    if (!checked) return isChosen ? 'selected' : 'idle'
    if (chosen && isChosen) return isRightName(note, chosen) ? 'correct' : 'wrong'
    return name === note.step ? 'correct' : 'idle'
  }
  // The chosen button shows the whole name, ♯ or ♭ included.
  const labelOf = (name: Step) => (chosen?.step === name ? answerName(chosen) : ro.notes[name])

  return (
    <div className="flex flex-col gap-4">
      <StaffCard notes={[note]} highlight={undefined} step={step} config={config} />
      <NamePad
        accidentals={needsAccidentals(step.notePool, step.accidentals)}
        disabled={checked}
        stateOf={stateOf}
        labelOf={labelOf}
        onAnswer={choose}
      />
      <p className="min-h-6 text-small text-ink-muted" aria-live="polite">
        {chosen && !checked ? ro.staffRead.chosen(answerName(chosen)) : ''}
      </p>
    </div>
  )
}

/** A run of notes, answered one tap each. */
function Drill({
  step,
  outcome,
  onComplete,
  run,
  config,
}: StepProps<StaffReadData> & Extra & { run: Pitch[] }) {
  const timed = step.timed !== undefined
  // When the clock started: at once for a plain run, on "Pornește" in timer mode.
  const [startedAt, setStartedAt] = useState<number | null>(() => (timed ? null : clock()))
  const started = startedAt !== null
  const [results, setResults] = useState<boolean[]>([])
  const [last, setLast] = useState<{ right: boolean; text: string }>()
  const done = outcome !== undefined || results.length >= run.length
  const index = results.length
  const { notes, offset } = groupOf(run, Math.min(index, run.length - 1))

  const start = () => {
    const t = clock()
    setStartedAt(t)
    setNow(t)
  }

  const finish = (all: boolean[], timedOut = false) => {
    const elapsedMs = clock() - (startedAt ?? clock())
    onComplete(scoreRun({ results: all, total: run.length, elapsedMs, timed, timedOut }))
  }

  // Timer mode: the clock runs from "Pornește"; at zero the step ends.
  const [now, setNow] = useState(() => clock())
  const finishRef = useRef(finish)
  useEffect(() => {
    finishRef.current = finish
  })
  const resultsRef = useRef(results)
  useEffect(() => {
    resultsRef.current = results
  }, [results])
  const limitMs = (step.timed?.seconds ?? 0) * 1000
  useEffect(() => {
    if (!timed || startedAt === null || done) return
    const id = setInterval(() => {
      const t = clock()
      setNow(t)
      if (t - startedAt >= limitMs) {
        clearInterval(id)
        finishRef.current(resultsRef.current, true)
      }
    }, 250)
    return () => clearInterval(id)
  }, [timed, startedAt, done, limitMs])

  const answer = (a: NameAnswer) => {
    if (done || !started) return
    const note = run[index]
    if (!note) return
    const right = isRightName(note, a)
    const all = [...results, right]
    setResults(all)
    setLast({
      right,
      text: right
        ? ro.staffRead.right(nameRo(note))
        : ro.staffRead.wrong(nameRo(note), answerName(a)),
    })
    if (all.length >= run.length) finish(all)
  }

  const secondsLeft =
    startedAt === null ? 0 : Math.max(0, Math.ceil((limitMs - (now - startedAt)) / 1000))

  if (!started) {
    return (
      <div className="flex flex-col items-center gap-4 py-6">
        <p className="text-body-lg font-bold">
          {ro.staffRead.timedIntro(run.length, step.timed?.seconds ?? 0)}
        </p>
        <Button onClick={start}>{ro.staffRead.start}</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-small font-bold text-ink-muted">
        <span>{ro.staffRead.progress(Math.min(index + 1, run.length), run.length)}</span>
        {timed && (
          <span
            data-testid="timer"
            className={cn('tabular-nums', secondsLeft <= 5 && 'text-error')}
          >
            {ro.staffRead.secondsLeft(secondsLeft)}
          </span>
        )}
      </div>
      <StaffCard
        notes={notes}
        highlight={done ? undefined : index - offset}
        step={step}
        config={config}
      />
      <ProgressDots results={results} total={run.length} current={done ? -1 : index} />
      <NamePad
        accidentals={needsAccidentals(step.notePool, step.accidentals)}
        disabled={done}
        stateOf={() => 'idle'}
        labelOf={(name) => ro.notes[name]}
        onAnswer={answer}
      />
      <p
        className={cn(
          'min-h-6 text-small font-bold',
          last?.right ? 'text-success-strong' : 'text-error-strong',
        )}
        aria-live="polite"
        data-testid="last-answer"
      >
        {last?.text ?? ''}
      </p>
    </div>
  )
}

function StaffCard({
  notes,
  highlight,
  step,
  config,
}: {
  notes: Pitch[]
  highlight: number | undefined
  step: StaffReadData
  config: InstrumentConfig | undefined
}) {
  return (
    <div className={CARD}>
      <Staff
        events={noteRun(notes)}
        keySignature={step.key}
        instrument={config}
        highlightIndex={highlight}
      />
    </div>
  )
}

function ProgressDots({
  results,
  total,
  current,
}: {
  results: boolean[]
  total: number
  current: number
}) {
  return (
    <ol className="flex flex-wrap justify-center gap-1.5" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <li
          key={i}
          data-result={
            i < results.length
              ? results[i]
                ? 'right'
                : 'wrong'
              : i === current
                ? 'current'
                : 'todo'
          }
          className={cn(
            'size-2.5 rounded-full',
            i < results.length
              ? results[i]
                ? 'bg-success'
                : 'bg-error'
              : i === current
                ? 'bg-primary'
                : 'bg-line',
          )}
        />
      ))}
    </ol>
  )
}

type ButtonState = 'idle' | 'selected' | 'correct' | 'wrong'

const BUTTON: Record<ButtonState, string> = {
  idle: 'border-line border-b-line-strong bg-surface-raised text-primary',
  selected: 'border-primary-strong bg-primary text-on-color',
  correct: 'border-success bg-success-soft text-success-strong',
  wrong: 'border-error bg-error-soft text-error-strong',
}

/**
 * Do…Si, and the ♯/♭ toggles when needed: a toggle applies to the next name
 * tapped, then turns itself off.
 */
function NamePad({
  accidentals,
  disabled,
  stateOf,
  labelOf,
  onAnswer,
}: {
  accidentals: boolean
  disabled: boolean
  stateOf(name: Step): ButtonState
  labelOf(name: Step): string
  onAnswer(answer: NameAnswer): void
}) {
  const [alter, setAlter] = useState<Alter>(0)
  const tap = (step: Step) => {
    onAnswer({ step, alter })
    setAlter(0)
  }
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={ro.staffRead.names}>
      {accidentals && (
        <div className="flex gap-3">
          {([1, -1] as const).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={alter === a}
              aria-label={a === 1 ? ro.staffRead.sharp : ro.staffRead.flat}
              disabled={disabled}
              onClick={() => setAlter(alter === a ? 0 : a)}
              className={cn(
                'min-h-12 flex-1 rounded-lg border-2 border-b-4 text-heading outline-none',
                'focus-visible:ring-4 focus-visible:ring-primary-strong',
                BUTTON[alter === a ? 'selected' : 'idle'],
              )}
            >
              {a === 1 ? '♯' : '♭'}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-4 gap-3">
        {NOTE_BUTTONS.map((step) => {
          const state = stateOf(step)
          return (
            <button
              key={step}
              type="button"
              data-state={state}
              disabled={disabled}
              onClick={() => tap(step)}
              className={cn(
                'min-h-14 rounded-lg border-2 border-b-4 text-body-lg font-extrabold outline-none',
                'transition-transform duration-75 focus-visible:ring-4 focus-visible:ring-primary-strong',
                !disabled && 'active:translate-y-[2px] active:border-b-2',
                BUTTON[state],
              )}
            >
              {labelOf(step)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
