import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, type Pitch } from '@/core/pitch'
import type { MusicEvent } from '@/core/rhythm'
import { ro, type InstrumentId } from '@/i18n/ro'
import { multipleChoiceStepSchema, type StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { MultipleChoiceStep } from './MultipleChoiceStep'

const audio = vi.hoisted(() => ({
  playNote: vi.fn(),
  playChord: vi.fn(),
  playSequence: vi.fn(),
  stop: vi.fn(),
}))

vi.mock('@/audio/engine', () => ({
  playNote: (...args: unknown[]) => {
    audio.playNote(...args)
    return Promise.resolve()
  },
  playChord: (...args: unknown[]) => {
    audio.playChord(...args)
    return Promise.resolve()
  },
  playSequence: (events: MusicEvent[], bpm: number) => {
    audio.playSequence(events, bpm)
    return { stop: audio.stop, finished: new Promise(() => {}) }
  },
}))

vi.mock('@/components/notation/Staff', () => ({
  Staff: ({ events }: { events: { pitches?: Pitch[] }[] }) => (
    <div
      data-testid="staff"
      data-notes={events.map((e) => (e.pitches ?? []).map(format).join('+')).join(' ')}
    />
  ),
}))

// Shuffling is tested in multipleChoiceModel.test; here the order is fixed per test.
const order = vi.hoisted(() => ({ value: undefined as number[] | undefined }))
vi.mock('./multipleChoiceModel', async (importOriginal) => {
  const real = await importOriginal<typeof import('./multipleChoiceModel')>()
  return {
    ...real,
    shuffledOrder: (n: number) => order.value ?? real.shuffledOrder(n),
  }
})

beforeEach(() => {
  order.value = undefined
  vi.clearAllMocks()
})

const NOTES = {
  type: 'multipleChoice',
  promptRo: 'Ce notă auzi?',
  prompt: { kind: 'sound', sound: { kind: 'note', note: 'C5' } },
  hintRo: 'Nota e cântată pe coarda **La**.',
  answers: [{ note: 'A4' }, { note: 'B4' }, { note: 'C5' }, { note: 'D5' }],
  correct: 2,
}

function renderStep(
  input: unknown,
  { instrument = 'mandolin', outcome }: { instrument?: InstrumentId; outcome?: StepOutcome } = {},
) {
  const step = multipleChoiceStepSchema.parse(input) as StepOf<'multipleChoice'>
  const onPending = vi.fn<(check: (() => StepOutcome) | null) => void>()
  const props = { step, instrument, onPending, onComplete: vi.fn() }
  const view = render(<MultipleChoiceStep {...props} outcome={outcome} />)
  const lastCheck = () => onPending.mock.calls.at(-1)?.[0]?.()
  const rerender = (next?: StepOutcome) =>
    view.rerender(<MultipleChoiceStep {...props} outcome={next} />)
  return { user: userEvent.setup(), onPending, lastCheck, rerender, unmount: view.unmount }
}

const radioNames = () => screen.getAllByRole('radio').map((r) => r.getAttribute('aria-label'))

describe('MultipleChoiceStep', () => {
  it('shows the answers in the shuffled order, which stays put across renders', async () => {
    order.value = [3, 1, 0, 2]
    const { rerender } = renderStep(NOTES)
    expect(radioNames()).toEqual(['Re', 'Si', 'La', 'Do'])
    order.value = [0, 1, 2, 3]
    rerender()
    expect(radioNames()).toEqual(['Re', 'Si', 'La', 'Do'])
  })

  it('draws a new order each time the question is shown', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 30; i++) {
      const { unmount } = render(
        <MultipleChoiceStep
          step={multipleChoiceStepSchema.parse(NOTES) as StepOf<'multipleChoice'>}
          instrument="mandolin"
          outcome={undefined}
          onPending={vi.fn()}
          onComplete={vi.fn()}
        />,
      )
      seen.add(radioNames().join())
      unmount()
    }
    expect(seen.size).toBeGreaterThan(1)
  })

  it('hands the picked answer to the shell, which checks it', async () => {
    order.value = [0, 1, 2, 3]
    const { user, onPending, lastCheck } = renderStep(NOTES)
    expect(onPending).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: 'Si' }))
    expect(screen.getByRole('radio', { name: 'Si' })).toHaveAttribute('aria-checked', 'true')
    expect(lastCheck()).toEqual({ correct: false })

    await user.click(screen.getByRole('radio', { name: 'Do' }))
    expect(screen.getByRole('radio', { name: 'Si' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByRole('radio', { name: 'Do' })).toHaveAttribute('data-state', 'selected')
    expect(lastCheck()).toEqual({ correct: true })
  })

  it('picks with the number keys, by place on screen', async () => {
    order.value = [3, 2, 1, 0]
    const { user, lastCheck } = renderStep(NOTES)
    await user.keyboard('2')
    expect(screen.getByRole('radio', { name: 'Do' })).toHaveAttribute('aria-checked', 'true')
    expect(lastCheck()).toEqual({ correct: true })
    await user.keyboard('9')
    expect(screen.getByRole('radio', { name: 'Do' })).toHaveAttribute('aria-checked', 'true')
  })

  it('after checking, marks the right answer and the wrong pick and locks the choice', async () => {
    order.value = [0, 1, 2, 3]
    const { user, onPending, rerender } = renderStep(NOTES)
    await user.click(screen.getByRole('radio', { name: 'La' }))
    rerender({ correct: false })

    expect(screen.getByRole('radio', { name: 'La' })).toHaveAttribute('data-state', 'wrong')
    expect(screen.getByRole('radio', { name: 'Do' })).toHaveAttribute('data-state', 'correct')
    expect(screen.getByRole('radio', { name: 'Si' })).toHaveAttribute('data-state', 'idle')
    for (const radio of screen.getAllByRole('radio')) expect(radio).toBeDisabled()

    const calls = onPending.mock.calls.length
    await user.keyboard('2')
    expect(onPending).toHaveBeenCalledTimes(calls)
  })

  describe('prompts', () => {
    it('sound: plays once when shown, again on "Ascultă"; a single note has no slow button', async () => {
      const { user } = renderStep(NOTES)
      expect(audio.playNote).toHaveBeenCalledTimes(1)
      expect(format(audio.playNote.mock.calls[0]?.[0] as Pitch)).toBe('C5')
      await user.click(screen.getByRole('button', { name: ro.choice.play }))
      expect(audio.playNote).toHaveBeenCalledTimes(2)
      expect(screen.queryByRole('button', { name: ro.choice.playSlow })).not.toBeInTheDocument()
      expect(screen.getByText('La', { selector: 'strong' })).toBeInTheDocument()
    })

    it('sound: a sequence plays slower with the slow button and stops when the step goes', async () => {
      const { user, unmount } = renderStep({
        ...NOTES,
        prompt: { kind: 'sound', sound: { kind: 'sequence', events: 'A4 B4 C5 D5', bpm: 80 } },
      })
      expect(audio.playSequence).toHaveBeenLastCalledWith(expect.any(Array), 80)
      await user.click(screen.getByRole('button', { name: ro.choice.playSlow }))
      expect(audio.stop).toHaveBeenCalledTimes(1)
      expect(audio.playSequence).toHaveBeenLastCalledWith(expect.any(Array), 48)
      unmount()
      expect(audio.stop).toHaveBeenCalledTimes(2)
    })

    it('sound: a chord plays strummed, or note by note when slow', async () => {
      const { user } = renderStep(
        { ...NOTES, prompt: { kind: 'sound', sound: { kind: 'chord', chord: 'G' } } },
        { instrument: 'guitar' },
      )
      const [pitches, options] = audio.playChord.mock.calls[0] as [Pitch[], object]
      expect(pitches.map(format)).toEqual(['G2', 'B2', 'D3', 'G3', 'B3', 'G4'])
      expect(options).toEqual({ strum: 'down' })
      await user.click(screen.getByRole('button', { name: ro.choice.playSlow }))
      expect(audio.playChord).toHaveBeenLastCalledWith(
        expect.any(Array),
        expect.objectContaining({ spreadMs: 250 }),
      )
    })

    it('staff: shows the snippet', () => {
      renderStep({ ...NOTES, prompt: { kind: 'staff', events: 'B4:w' } })
      expect(screen.getByTestId('staff')).toHaveAttribute('data-notes', 'B4')
      expect(audio.playNote).not.toHaveBeenCalled()
    })

    it('fretboard: lights the dots without naming them', () => {
      renderStep({ ...NOTES, prompt: { kind: 'fretboard', markers: [{ string: 2, fret: 5 }] } })
      const board = screen.getByTestId('prompt-board')
      const marker = board.querySelector('[data-marker]')
      expect(marker).toHaveAttribute('data-state', 'target')
      expect(marker?.textContent ?? '').not.toContain('Re')
    })

    it('chord diagram: draws the guitar shape without its symbol', () => {
      renderStep(
        { ...NOTES, prompt: { kind: 'chordDiagram', chord: 'Dm' } },
        { instrument: 'guitar' },
      )
      const diagram = screen.getByRole('img', { name: /Dm/ })
      expect(diagram.querySelector('[data-chord-symbol]')).toBeNull()
    })
  })

  describe('answers', () => {
    it('text keeps bold and note symbols', () => {
      renderStep({ ...NOTES, answers: [{ textRo: 'Fa{#}' }, { textRo: '**Sol**' }], correct: 0 })
      expect(screen.getByRole('radio', { name: 'Fa♯' })).toHaveTextContent('Fa♯')
      expect(screen.getByText('Sol', { selector: 'strong' })).toBeInTheDocument()
    })

    it('notes as names or on a small staff', () => {
      renderStep({
        ...NOTES,
        answers: [{ note: 'D5', show: 'staff' }, { note: 'B4' }],
        correct: 0,
      })
      expect(screen.getByRole('radio', { name: 'Re' })).toContainElement(
        screen.getByTestId('staff'),
      )
      expect(screen.getByRole('radio', { name: 'Si' })).toHaveTextContent('Si')
    })

    it('chords as symbols, or as guitar diagrams', () => {
      renderStep(
        {
          ...NOTES,
          answers: [{ chord: 'Dm', show: 'diagram' }, { chord: 'Am' }],
          correct: 0,
        },
        { instrument: 'guitar' },
      )
      expect(screen.getByRole('img', { name: /Dm/ })).toBeInTheDocument()
      const diagram = screen.getByRole('img', { name: /Dm/ })
      expect(screen.getByRole('radio', { name: 'Dm, Re minor' })).toContainElement(diagram)
      expect(diagram.querySelector('[data-chord-symbol]')).toBeNull()
      expect(screen.getByRole('radio', { name: 'Am, La minor' })).toHaveTextContent('Am')
    })
  })
})
