import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import { buildStepSchema, type StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { BuildStep } from './BuildStep'

vi.mock('@/audio/engine', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/audio/engine')>()),
  playNote: vi.fn(async () => {}),
  playChord: vi.fn(async () => {}),
  playSequence: vi.fn(() => ({ stop: vi.fn(), finished: new Promise(() => {}) })),
}))

// Buttons in a fixed order (the shuffle is tested in buildModel.test).
vi.mock('./buildModel', async (importOriginal) => {
  const real = await importOriginal<typeof import('./buildModel')>()
  return { ...real, scaleButtons: (target: never) => real.scaleButtons(target, () => 0.999) }
})

function renderStep(task: unknown, instrument: 'mandolin' | 'guitar' = 'guitar') {
  const step = buildStepSchema.parse({
    type: 'build',
    promptRo: 'Construiește',
    task,
  }) as StepOf<'build'>
  const onPending = vi.fn<(check: (() => StepOutcome) | null) => void>()
  const props = { step, instrument, onPending, onComplete: vi.fn() }
  const view = render(<BuildStep {...props} outcome={undefined} />)
  const check = () => {
    const pending = onPending.mock.calls.at(-1)?.[0]
    if (!pending) throw new Error('nothing to check')
    const outcome = pending()
    view.rerender(<BuildStep {...props} outcome={outcome} />)
    return outcome
  }
  return { user: userEvent.setup(), onPending, check }
}

const group = (name: string) => within(screen.getByRole('group', { name }))
const lastPending = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls.at(-1)?.[0]

describe('BuildStep — scale with buttons (design: Gama Do major)', () => {
  it('fills the slots in order and checks the scale', async () => {
    const { user, onPending, check } = renderStep({ mode: 'scale', tonic: 'C4', scale: 'major' })
    expect(screen.getByText(ro.build.scaleInstruction('Do'))).toBeInTheDocument()
    const notes = group(ro.build.notes)
    expect(notes.getAllByRole('button')).toHaveLength(8)
    expect(screen.getByLabelText(ro.build.slot(1))).toHaveTextContent('?')

    for (const name of ['Do', 'Re', 'Mi']) {
      await user.click(
        notes.getAllByRole('button', { name }).find((b) => !b.hasAttribute('disabled'))!,
      )
    }
    expect(screen.getByLabelText(ro.build.slot(4))).toHaveTextContent('?')
    expect(screen.getByLabelText(ro.build.slot(5))).toHaveTextContent('5')
    expect(lastPending(onPending)).toBeNull()

    // Undo: tap a filled slot.
    await user.click(screen.getByRole('button', { name: ro.build.slotFilled(3, 'Mi') }))
    for (const name of ['Mi', 'Fa', 'Sol', 'La', 'Si', 'Do']) {
      await user.click(
        notes.getAllByRole('button', { name }).find((b) => !b.hasAttribute('disabled'))!,
      )
    }
    expect(notes.getAllByRole('button').every((b) => b.hasAttribute('disabled'))).toBe(true)
    expect(check()).toEqual({ correct: true, score: 1 })
    expect(document.querySelectorAll('[data-result="correct"]')).toHaveLength(8)
  })

  it('a wrong order is marked slot by slot', async () => {
    const { user, check } = renderStep({ mode: 'scale', tonic: 'G3', scale: 'major' })
    const notes = group(ro.build.notes)
    expect(notes.getAllByRole('button')).toHaveLength(9) // Fa and Fa♯
    for (const name of ['Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa', 'Sol']) {
      await user.click(
        notes.getAllByRole('button', { name }).find((b) => !b.hasAttribute('disabled'))!,
      )
    }
    const outcome = check()
    expect(outcome.correct).toBe(false)
    expect(outcome.score).toBe(7 / 8)
    expect(outcome.message).toContain('Sol La Si Do Re Mi Fa♯ Sol')
    expect(document.querySelectorAll('[data-result="wrong"]')).toHaveLength(1)
  })
})

describe('BuildStep — scale on the fretboard (M26)', () => {
  it('taps positions in order; any octave of the tonic works', async () => {
    const { user, check } = renderStep(
      { mode: 'scale', tonic: 'G3', scale: 'major', input: 'fretboard' },
      'mandolin',
    )
    expect(screen.getByText(ro.build.scaleOnBoard('Sol'))).toBeInTheDocument()
    // Sol string 0 2 4 5, Re string 0 2 4 5: Sol La Si Do Re Mi Fa♯ Sol.
    const taps: [string, number][] = [
      ['Sol', 0],
      ['Sol', 2],
      ['Sol', 4],
      ['Sol', 5],
      ['Re', 0],
      ['Re', 2],
      ['Re', 4],
      ['Re', 5],
    ]
    for (const [string, fret] of taps) {
      await user.click(screen.getByRole('button', { name: ro.fretboard.position(string, fret) }))
    }
    expect(screen.getByRole('button', { name: ro.build.slotFilled(7, 'Fa♯') })).toBeInTheDocument()
    expect(check()).toEqual({ correct: true, score: 1 })
  })
})

describe('BuildStep — chord notes (C33)', () => {
  it('toggles notes in any order; after checking, the missed note is shown', async () => {
    const { user, onPending, check } = renderStep({ mode: 'chord', chord: 'D' })
    const notes = group(ro.build.notes)
    expect(lastPending(onPending)).toBeNull()
    await user.click(notes.getByRole('button', { name: 'La' }))
    await user.click(notes.getByRole('button', { name: 'Re' }))
    await user.click(notes.getByRole('button', { name: 'Si' }))
    await user.click(notes.getByRole('button', { name: 'Si' })) // off again
    await user.click(notes.getByRole('button', { name: 'Fa' }))
    expect(notes.getByRole('button', { name: 'Re' })).toHaveAttribute('aria-pressed', 'true')
    const outcome = check()
    expect(outcome.correct).toBe(false)
    expect(outcome.message).toBe('D (Re major) are notele Re, Fa♯, La.')
    expect(notes.getByRole('button', { name: 'Fa' })).toHaveAttribute('data-state', 'wrong')
    expect(notes.getByRole('button', { name: 'Fa♯' })).toHaveAttribute('data-state', 'missed')
    expect(notes.getByRole('button', { name: 'La' })).toHaveAttribute('data-state', 'correct')
    expect(screen.getByRole('button', { name: ro.build.listenChord })).toBeInTheDocument()
  })
})

describe('BuildStep — degrees (C35)', () => {
  it('fills the slots one after another and checks the degrees', async () => {
    const { user, onPending, check } = renderStep({
      mode: 'degrees',
      key: 'C',
      chords: ['C', 'F', 'G7', 'C'],
    })
    const degrees = group(ro.build.degrees)
    const slot = (n: number, chord: string) =>
      screen.getByRole('button', { name: ro.build.chordSlot(n, chord) })
    expect(slot(1, 'C')).toHaveAttribute('aria-pressed', 'true')
    for (const roman of ['I', 'IV', 'IV', 'I']) {
      await user.click(degrees.getByRole('button', { name: roman }))
    }
    expect(slot(3, 'G7')).toHaveTextContent('IV')
    // Fix the third one.
    await user.click(slot(3, 'G7'))
    await user.click(degrees.getByRole('button', { name: 'V' }))
    expect(lastPending(onPending)).toBeTypeOf('function')
    expect(check()).toEqual({ correct: true, score: 1 })
  })

  it('a wrong degree shows every numeral', async () => {
    const { user, check } = renderStep({ mode: 'degrees', key: 'G', chords: ['G', 'C'] })
    const degrees = group(ro.build.degrees)
    await user.click(degrees.getByRole('button', { name: 'I' }))
    await user.click(degrees.getByRole('button', { name: 'V' }))
    expect(check()).toMatchObject({
      correct: false,
      score: 0.5,
      message: 'În Sol major: G = I, C = IV.',
    })
  })
})

describe('BuildStep — transpose (C43)', () => {
  it('picks the chords in the new key', async () => {
    const { user, check } = renderStep({
      mode: 'transpose',
      fromKey: 'C',
      toKey: 'G',
      chords: ['C', 'F', 'G7', 'C'],
    })
    expect(screen.getByText(ro.build.transposeInstruction('Do major', 'Sol major'))).toBeVisible()
    const options = group(ro.build.chords)
    expect(options.getByRole('button', { name: 'D7' })).toBeInTheDocument()
    for (const chord of ['G', 'C', 'D7', 'G']) {
      await user.click(options.getByRole('button', { name: chord }))
    }
    expect(check()).toEqual({ correct: true, score: 1 })
  })
})
