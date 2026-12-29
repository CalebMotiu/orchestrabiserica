import 'fake-indexeddb/auto'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { useProgressStore } from '@/features/progress/progressStore'
import { useStatsStore } from '@/features/progress/statsStore'
import { giveFeedback } from '@/features/feedback/effects'
import { ro } from '@/i18n/ro'
import { lessonSchema, type Lesson } from '../schema'
import { LessonPlayer, type LessonPlayerProps } from './LessonPlayer'
import { DEFAULT_STEPS, type StepRegistry } from './registry'
import type { StepProps } from './steps'

vi.mock('@/features/feedback/effects', () => ({ giveFeedback: vi.fn() }))

/** Test step: "Bun" / "Greșit" pick the answer; mic steps finish with 0–3 stars. */
function StubStep({ step, outcome, onPending, onComplete }: StepProps) {
  const [picked, setPicked] = useState<string>()
  if (step.type.startsWith('mic')) {
    return (
      <div>
        {[1, 2, 3].map((stars) => (
          <button
            key={stars}
            type="button"
            onClick={() => onComplete({ correct: true, stars, accuracy: stars / 3 })}
          >
            {`mic ${stars}`}
          </button>
        ))}
      </div>
    )
  }
  return (
    <div data-picked={picked} data-revealed={outcome ? String(outcome.correct) : undefined}>
      <button
        type="button"
        onClick={() => {
          setPicked('good')
          onPending(() => ({ correct: true }))
        }}
      >
        Bun
      </button>
      <button
        type="button"
        onClick={() => {
          setPicked('bad')
          onPending(() => ({ correct: false }))
        }}
      >
        Greșit
      </button>
    </div>
  )
}

const STUBS: StepRegistry = {
  ...DEFAULT_STEPS,
  multipleChoice: StubStep,
  fretboardTap: StubStep,
  micNotes: StubStep,
}

const LESSON: Lesson = lessonSchema.parse({
  id: 'M11',
  titleRo: 'Coarda La',
  summaryRo: 'La, Si, Do, Re',
  steps: [
    { type: 'explain', titleRo: 'Patru note', textRo: 'Pe coarda **La** cânți patru note.' },
    {
      type: 'multipleChoice',
      id: 'm11-quiz',
      promptRo: 'Ce notă auzi?',
      answers: [{ textRo: 'Do' }, { textRo: 'Re' }],
      correct: 0,
      explanationRo: 'Ai auzit Do.',
    },
    { type: 'fretboardTap', promptRo: 'Unde e **Re**?', target: { kind: 'note', note: 'D5' } },
  ],
  micExercise: {
    type: 'micNotes',
    promptRo: 'Cântă notele',
    events: 'A4 B4 C5 D5',
    timeSig: '4/4',
    bpm: 60,
  },
})

function renderPlayer(props: Partial<LessonPlayerProps> = {}) {
  const exitTo = vi.fn()
  const continueTo = vi.fn()
  render(
    <MemoryRouter>
      <LessonPlayer
        instrument="mandolin"
        lesson={LESSON}
        steps={STUBS}
        exitTo={exitTo}
        continueTo={continueTo}
        {...props}
      />
    </MemoryRouter>,
  )
  return { exitTo, continueTo, user: userEvent.setup() }
}

const bottomButton = (name: string) => screen.getByRole('button', { name })
const heading = () => screen.getByRole('heading', { level: 1 })
const progress = () => Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))

const PROGRESS_INITIAL = useProgressStore.getState()
const STATS_INITIAL = useStatsStore.getState()

beforeEach(async () => {
  await db.delete()
  await db.open()
  useProgressStore.setState({ ...PROGRESS_INITIAL, hydrated: true, lessons: {} }, true)
  useStatsStore.setState(STATS_INITIAL, true)
})

describe('lesson player', () => {
  it('chimes and vibrates once per answer: success when right, error when wrong (E11-04)', async () => {
    vi.mocked(giveFeedback).mockClear()
    const { user } = renderPlayer()
    await user.click(bottomButton(ro.common.continue))
    await user.click(screen.getByRole('button', { name: 'Greșit' }))
    await user.click(bottomButton(ro.common.check))
    expect(giveFeedback).toHaveBeenCalledTimes(1)
    expect(giveFeedback).toHaveBeenLastCalledWith('error')
    await user.click(bottomButton(ro.player.gotIt))
    await user.click(screen.getByRole('button', { name: 'Bun' }))
    await user.click(bottomButton(ro.common.check))
    expect(giveFeedback).toHaveBeenCalledTimes(2)
    expect(giveFeedback).toHaveBeenLastCalledWith('success')
  })

  it('runs a lesson from the first step to the result, re-asking a wrong answer at the end', async () => {
    const { user, continueTo } = renderPlayer()

    // 1. Explanation: heading, eyebrow, Continuă.
    expect(heading()).toHaveTextContent('Patru note')
    expect(screen.getByText('Explicație · Coarda La')).toBeInTheDocument()
    expect(screen.getByText('La').tagName).toBe('STRONG')
    expect(progress()).toBe(0)
    await user.click(bottomButton(ro.common.continue))

    // 2. Question: Verifică is disabled until there is an answer.
    expect(heading()).toHaveTextContent('Ce notă auzi?')
    expect(screen.getByText(ro.player.eyebrow.multipleChoice)).toBeInTheDocument()
    expect(bottomButton(ro.common.check)).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Greșit' }))
    await user.click(bottomButton(ro.common.check))
    const wrong = screen.getByRole('status')
    expect(wrong).toHaveTextContent(ro.player.wrongTitle)
    expect(wrong).toHaveTextContent(`Ai auzit Do. ${ro.player.wrongWillRepeat}`)
    expect(screen.getByRole('button', { name: 'Bun' }).parentElement).toHaveAttribute(
      'data-revealed',
      'false',
    )
    await user.click(bottomButton(ro.player.gotIt))

    // 3. Tap: right.
    expect(heading()).toHaveTextContent('Unde e Re?')
    await user.click(screen.getByRole('button', { name: 'Bun' }))
    await user.click(bottomButton(ro.common.check))
    expect(screen.getByRole('status')).toHaveTextContent(ro.player.correctTitle)
    await user.click(bottomButton(ro.common.continue))

    // 4. Mic exercise finishes by itself.
    expect(screen.getByText(ro.player.eyebrow.micNotes)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'mic 3' }))
    expect(screen.getByRole('status')).toHaveTextContent(ro.player.correctTitle)
    await user.click(bottomButton(ro.common.continue))

    // 5. The wrong question again, marked as a retry.
    expect(heading()).toHaveTextContent('Ce notă auzi?')
    expect(
      screen.getByText(`${ro.player.eyebrow.multipleChoice} · ${ro.player.retry}`),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bun' }))
    await user.click(bottomButton(ro.common.check))
    await user.click(bottomButton(ro.common.continue))

    // Result: mic 3★, but interactive accuracy 50 % (first tries) caps it at 1★.
    expect(await screen.findByRole('heading', { name: ro.result.title[1] })).toBeInTheDocument()
    expect(screen.getByText(ro.lessonMap.lessonEyebrow(11, 'Coarda La'))).toBeInTheDocument()
    expect(useProgressStore.getState().lessons['mandolin:M11']?.bestStars).toBe(1)
    expect(await repo.listExerciseResults('M11')).toEqual([
      expect.objectContaining({ exerciseId: 'm11-quiz', stars: 0, accuracy: 0 }),
      expect.objectContaining({ exerciseId: 'M11-3', stars: 3, accuracy: 1 }),
      expect.objectContaining({ exerciseId: 'M11-4', stars: 3, accuracy: 1 }),
    ])

    await user.click(screen.getByRole('button', { name: ro.result.continue }))
    expect(continueTo).toHaveBeenCalledTimes(1)
  })

  it('"Repetă" starts the lesson again', async () => {
    const finish = vi.fn().mockResolvedValue({
      instrument: 'mandolin',
      lessonId: 'M11',
      stars: 3,
      previousBest: 0,
      bestStars: 3,
      improved: true,
      firstCompletion: true,
      xp: { lesson: 10, stars: 15, bonus: 5, total: 30 },
      accuracy: 1,
      streak: { streakCurrent: 1, streakBest: 1, counted: true, milestone: null },
      newBadges: [],
    })
    const { user } = renderPlayer({ finish })
    await user.click(bottomButton(ro.common.continue))
    for (let i = 0; i < 2; i++) {
      await user.click(screen.getByRole('button', { name: 'Bun' }))
      await user.click(bottomButton(ro.common.check))
      await user.click(bottomButton(ro.common.continue))
    }
    await user.click(screen.getByRole('button', { name: 'mic 3' }))
    await user.click(bottomButton(ro.common.continue))

    await screen.findByRole('heading', { name: ro.result.title[3] })
    expect(finish).toHaveBeenCalledTimes(1)
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({ interactiveAccuracy: 1, micStars: 3, micAccuracy: 1 }),
    )
    await user.click(screen.getByRole('button', { name: ro.result.repeat }))
    expect(heading()).toHaveTextContent('Patru note')
    expect(progress()).toBe(0)
  })

  it('asks before leaving, and leaving saves nothing', async () => {
    const { user, exitTo } = renderPlayer()
    await user.click(bottomButton(ro.common.continue))
    await user.click(screen.getByRole('button', { name: 'Bun' }))
    await user.click(bottomButton(ro.common.check))

    await user.click(screen.getByRole('button', { name: ro.common.close }))
    const dialog = screen.getByRole('dialog', { name: ro.player.leaveTitle })
    await user.click(within(dialog).getByRole('button', { name: ro.player.stay }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(exitTo).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: ro.common.close }))
    await user.click(screen.getByRole('button', { name: ro.player.leave }))
    expect(exitTo).toHaveBeenCalledTimes(1)

    expect(useProgressStore.getState().lessons).toEqual({})
    expect(await repo.listLessonProgress()).toEqual([])
    expect(await repo.listExerciseResults('M11')).toEqual([])
    expect(useStatsStore.getState().xpTotal).toBe(0)
  })

  it('works with the keyboard: Enter for the bottom button, Escape to leave', async () => {
    const { user } = renderPlayer()
    await user.keyboard('{Enter}')
    expect(heading()).toHaveTextContent('Ce notă auzi?')

    await user.keyboard('{Enter}') // nothing to check yet
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Bun' }))
    ;(document.activeElement as HTMLElement).blur()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status')).toHaveTextContent(ro.player.correctTitle)
    // The feedback button takes focus, so Enter presses it.
    expect(bottomButton(ro.common.continue)).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(heading()).toHaveTextContent('Unde e Re?')

    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: ro.player.leaveTitle })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('plays the real steps; a mic exercise skipped with "Nu acum" passes without a score', async () => {
    const finish = vi.fn(() => new Promise<never>(() => {}))
    const { user } = renderPlayer({ steps: DEFAULT_STEPS, finish })
    await user.click(bottomButton(ro.common.continue))
    await user.click(screen.getByRole('radio', { name: 'Do' }))
    await user.click(bottomButton(ro.common.check))
    expect(screen.getByRole('radio', { name: 'Do' })).toHaveAttribute('data-state', 'correct')
    await user.click(bottomButton(ro.common.continue))
    // Fretboard tap (E6-06): Re on the La string, fret 5.
    await user.click(screen.getByRole('button', { name: ro.fretboard.position('La', 5) }))
    await user.click(bottomButton(ro.common.check))
    await user.click(bottomButton(ro.common.continue))
    // The mic exercise (E7-03) asks for the microphone first; its own bar replaces "Verifică".
    expect(screen.getByRole('heading', { name: ro.mic.permissionTitle })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: ro.common.check })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.mic.notNow }))
    expect(screen.getByRole('status')).toHaveTextContent(ro.player.saving)
    expect(finish).toHaveBeenCalledWith(
      expect.objectContaining({
        interactiveAccuracy: 1,
        micStars: null,
        micAccuracy: null,
        exercises: [
          expect.objectContaining({ exerciseId: 'm11-quiz', stars: 3 }),
          expect.objectContaining({ exerciseId: 'M11-3', stars: 3 }),
        ],
      }),
    )
  })

  it('plays reviews from earlier lessons, marked "Recapitulare", and chooses them again on "Repetă"', async () => {
    const reviewStep = lessonSchema.shape.steps.parse([
      {
        type: 'multipleChoice',
        promptRo: 'Care e coarda Re?',
        answers: [{ textRo: 'a' }, { textRo: 'b' }],
        correct: 0,
      },
    ])[0] as Lesson['steps'][number]
    const reviews = vi
      .fn()
      .mockResolvedValue([{ step: reviewStep, lessonId: 'M4', exerciseId: 'M4-2' }])
    const { user } = renderPlayer({ reviews })
    await user.click(await screen.findByRole('button', { name: ro.common.continue }))
    for (let i = 0; i < 2; i++) {
      await user.click(screen.getByRole('button', { name: 'Bun' }))
      await user.click(bottomButton(ro.common.check))
      await user.click(bottomButton(ro.common.continue))
    }
    expect(heading()).toHaveTextContent('Care e coarda Re?')
    expect(
      screen.getByText(`${ro.player.review} · ${ro.player.eyebrow.multipleChoice}`),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Bun' }))
    await user.click(bottomButton(ro.common.check))
    await user.click(bottomButton(ro.common.continue))
    await user.click(screen.getByRole('button', { name: 'mic 3' }))
    await user.click(bottomButton(ro.common.continue))

    await screen.findByRole('heading', { name: ro.result.title[3] })
    expect(await repo.listExerciseResults('M4')).toEqual([
      expect.objectContaining({ exerciseId: 'M4-2', stars: 3, review: true }),
    ])
    expect(await repo.listExerciseResults('M11')).toHaveLength(3)
    expect(reviews).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: ro.result.repeat }))
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Patru note')
    expect(reviews).toHaveBeenCalledTimes(2)
  })

  it('starts without reviews when choosing them fails', async () => {
    const reviews = vi.fn().mockRejectedValue(new Error('no db'))
    renderPlayer({ reviews })
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Patru note')
  })
})
