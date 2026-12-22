import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, parse, type Pitch } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import { staffReadStepSchema, type StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { StaffReadStep } from './StaffReadStep'

vi.mock('@/components/notation/Staff', () => ({
  Staff: ({
    events,
    highlightIndex,
    keySignature,
  }: {
    events: { pitches?: Pitch[] }[]
    highlightIndex?: number
    keySignature?: { tonic: { step: string; alter: number }; mode: string }
  }) => (
    <div
      data-testid="staff"
      data-notes={events.map((e) => (e.pitches ?? []).map(format).join('+')).join(' ')}
      data-highlight={highlightIndex ?? ''}
      data-key={keySignature ? `${keySignature.tonic.step}${keySignature.tonic.alter}` : ''}
    />
  ),
}))

// The run is drawn at random (tested in staffReadModel.test); here it is fixed.
const run = vi.hoisted(() => ({ value: undefined as string[] | undefined }))
vi.mock('./staffReadModel', async (importOriginal) => {
  const real = await importOriginal<typeof import('./staffReadModel')>()
  return {
    ...real,
    makeRun: (pool: Pitch[], count: number) =>
      run.value ? run.value.map(parse) : real.makeRun(pool, count),
  }
})

beforeEach(() => {
  run.value = undefined
})

function renderStep(input: unknown) {
  const step = staffReadStepSchema.parse(input) as StepOf<'staffRead'>
  const onPending = vi.fn<(check: (() => StepOutcome) | null) => void>()
  const onComplete = vi.fn<(outcome: StepOutcome) => void>()
  const props = { step, instrument: 'mandolin' as const, onPending, onComplete }
  const view = render(<StaffReadStep {...props} outcome={undefined} />)
  const setOutcome = (outcome: StepOutcome) =>
    view.rerender(<StaffReadStep {...props} outcome={outcome} />)
  // With fake timers (timer mode), user-event must move them along.
  const user = vi.isFakeTimers()
    ? userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    : userEvent.setup()
  return { user, onPending, onComplete, setOutcome }
}

const name = (n: string) => screen.getByRole('button', { name: n })
const staff = () => screen.getByTestId('staff')
const POOL = ['A4', 'B4', 'C5', 'D5']

describe('StaffReadStep — one note', () => {
  it('picks a name, then the shell checks it, as in the design', async () => {
    run.value = ['C5']
    const { user, onPending, onComplete, setOutcome } = renderStep({
      type: 'staffRead',
      promptRo: 'Cum se numește nota?',
      notePool: POOL,
      count: 1,
    })
    expect(staff()).toHaveAttribute('data-notes', 'C5')
    expect(screen.queryByRole('button', { name: ro.staffRead.sharp })).toBeNull()

    await user.click(name('Re'))
    expect(screen.getByText(ro.staffRead.chosen('Re'))).toBeInTheDocument()
    expect(name('Re')).toHaveAttribute('data-state', 'selected')
    const outcome = onPending.mock.calls.at(-1)?.[0]?.()
    expect(outcome).toEqual({ correct: false, message: 'Era Do, nu Re.' })
    expect(onComplete).not.toHaveBeenCalled()

    setOutcome(outcome as StepOutcome)
    expect(name('Re')).toHaveAttribute('data-state', 'wrong')
    expect(name('Do')).toHaveAttribute('data-state', 'correct')
    expect(name('Mi')).toBeDisabled()
  })
})

describe('StaffReadStep — a run', () => {
  const STEP = { type: 'staffRead', promptRo: 'Citește', notePool: POOL, count: 6 }

  it('lights the notes one by one, four on the staff at a time, and ends with a score', async () => {
    run.value = ['A4', 'B4', 'C5', 'D5', 'B4', 'A4']
    const { user, onComplete } = renderStep(STEP)
    expect(staff()).toHaveAttribute('data-notes', 'A4 B4 C5 D5')
    expect(staff()).toHaveAttribute('data-highlight', '0')
    expect(screen.getByText(ro.staffRead.progress(1, 6))).toBeInTheDocument()

    await user.click(name('La'))
    expect(screen.getByTestId('last-answer')).toHaveTextContent('Corect: La.')
    expect(staff()).toHaveAttribute('data-highlight', '1')
    await user.click(name('Do'))
    expect(screen.getByTestId('last-answer')).toHaveTextContent('Era Si, nu Do.')
    await user.click(name('Do'))
    await user.click(name('Re'))
    expect(staff()).toHaveAttribute('data-notes', 'B4 A4')
    expect(staff()).toHaveAttribute('data-highlight', '0')
    await user.click(name('Si'))
    expect(onComplete).not.toHaveBeenCalled()
    await user.click(name('La'))

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({
      correct: true,
      score: 5 / 6,
      message: 'Ai citit corect 5 din 6 note.',
    })
    const dots = [...document.querySelectorAll('[data-result]')].map((d) =>
      d.getAttribute('data-result'),
    )
    expect(dots).toEqual(['right', 'wrong', 'right', 'right', 'right', 'right'])
    expect(name('Do')).toBeDisabled()
  })

  it('respects the key signature: in Re major the Fa line is Fa♯', async () => {
    run.value = ['F#5', 'D5']
    const { user, onComplete } = renderStep({
      ...STEP,
      notePool: ['D5', 'E5', 'F#5', 'G5'],
      count: 2,
      key: 'D',
    })
    expect(staff()).toHaveAttribute('data-key', 'D0')
    // Fa without ♯ is wrong; ♯ then Fa is right, and the ♯ switches itself off.
    await user.click(name('Fa'))
    await user.click(name(ro.staffRead.sharp))
    expect(name(ro.staffRead.sharp)).toHaveAttribute('aria-pressed', 'true')
    await user.click(name('Re'))
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({ score: 0 })
  })

  it('accepts a sharp name when ♯ is pressed first', async () => {
    run.value = ['F#5']
    const { user, onComplete } = renderStep({
      ...STEP,
      notePool: ['F#5', 'G5'],
      count: 1,
      timed: undefined,
      accidentals: true,
    })
    await user.click(name(ro.staffRead.sharp))
    await user.click(name('Fa'))
    expect(onComplete).not.toHaveBeenCalled() // a single note waits for Verifică
    expect(screen.getByText(ro.staffRead.chosen('Fa♯'))).toBeInTheDocument()
    expect(name('Fa♯')).toHaveAttribute('data-state', 'selected')
  })
})

describe('StaffReadStep — timer mode', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  const TIMED = {
    type: 'staffRead',
    promptRo: '10 note pe timp',
    notePool: POOL,
    count: 4,
    timed: { seconds: 30 },
  }

  it('starts on a button and reports notes per minute', async () => {
    run.value = ['A4', 'B4', 'C5', 'D5']
    const { user, onComplete } = renderStep(TIMED)
    expect(screen.getByText(ro.staffRead.timedIntro(4, 30))).toBeInTheDocument()
    expect(screen.queryByTestId('staff')).toBeNull()
    await user.click(name(ro.staffRead.start))
    expect(screen.getByTestId('timer')).toHaveTextContent('30 s')

    for (const n of ['La', 'Si', 'Do', 'Re']) {
      act(() => vi.advanceTimersByTime(3000))
      await user.click(name(n))
    }
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({
      correct: true,
      score: 1,
      notesPerMinute: 20,
      message: 'Ai citit corect toate cele 4 note. Viteză: 20 de note pe minut.',
    })
  })

  it('ends by itself when time runs out', async () => {
    run.value = ['A4', 'B4', 'C5', 'D5']
    const { user, onComplete } = renderStep(TIMED)
    await user.click(name(ro.staffRead.start))
    await user.click(name('La'))
    act(() => vi.advanceTimersByTime(25_200))
    expect(screen.getByTestId('timer')).toHaveTextContent('5 s')
    act(() => vi.advanceTimersByTime(5000))
    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({
      correct: false,
      score: 0.25,
      notesPerMinute: 2,
    })
    expect(onComplete.mock.calls[0]?.[0].message).toMatch(/^Timpul a expirat\./)
  })
})
