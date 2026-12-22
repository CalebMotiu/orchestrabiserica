import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { format, type Pitch } from '@/core/pitch'
import { ro, type InstrumentId } from '@/i18n/ro'
import { fretboardTapStepSchema, type StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { FretboardTapStep } from './FretboardTapStep'

const audio = vi.hoisted(() => ({ playNote: vi.fn() }))
vi.mock('@/audio/engine', () => ({
  playNote: (...args: unknown[]) => {
    audio.playNote(...args)
    return Promise.resolve()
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

beforeEach(() => vi.clearAllMocks())

function renderStep(input: unknown, instrument: InstrumentId = 'mandolin') {
  const step = fretboardTapStepSchema.parse(input) as StepOf<'fretboardTap'>
  const onPending = vi.fn<(check: (() => StepOutcome) | null) => void>()
  const props = { step, instrument, onPending, onComplete: vi.fn() }
  const view = render(<FretboardTapStep {...props} outcome={undefined} />)
  const check = () => {
    const outcome = onPending.mock.calls.at(-1)?.[0]?.()
    view.rerender(<FretboardTapStep {...props} outcome={outcome} />)
    return outcome
  }
  return { user: userEvent.setup(), onPending, check }
}

const tap = (string: string, fret: number) =>
  screen.getByRole('button', { name: ro.fretboard.position(string, fret) })
const markers = () =>
  [...document.querySelectorAll('[data-marker]')].map(
    (m) =>
      `${m.getAttribute('data-string')}/${m.getAttribute('data-fret')}:${m.getAttribute('data-state')}${
        m.textContent ? `:${m.textContent}` : ''
      }`,
  )

const RE = {
  type: 'fretboardTap',
  promptRo: 'Unde cânți Re?',
  target: { kind: 'note', note: 'D4' },
  fretRange: [0, 7],
}

describe('FretboardTapStep — note', () => {
  it('shows the instruction, the note on a staff and the fret-number hint', () => {
    renderStep(RE)
    expect(screen.getByText(ro.fretboardTap.noteInstruction('Re'))).toBeInTheDocument()
    expect(screen.getByTestId('staff')).toHaveAttribute('data-notes', 'D4')
    expect(screen.getByText(ro.fretboardTap.fretNumbers)).toBeInTheDocument()
  })

  it('hides the staff when the step says so', () => {
    renderStep({ ...RE, showStaff: false })
    expect(screen.queryByTestId('staff')).not.toBeInTheDocument()
  })

  it('mandolin Re: the open Re string is right', async () => {
    const { user, check } = renderStep(RE)
    await user.click(tap('Re', 0))
    expect(audio.playNote).toHaveBeenCalledTimes(1)
    expect(markers()).toEqual(['1/0:target'])
    expect(check()).toEqual({ correct: true })
    expect(markers()).toEqual(['1/0:correct:Re'])
  })

  it('mandolin Re: Sol string fret 7 is right too', async () => {
    const { user, check } = renderStep(RE)
    await user.click(tap('Sol', 7))
    expect(check()).toEqual({ correct: true })
  })

  it('a new tap replaces the last one', async () => {
    const { user } = renderStep(RE)
    await user.click(tap('Sol', 5))
    await user.click(tap('Re', 0))
    expect(markers()).toEqual(['1/0:target'])
  })

  it('a wrong tap turns red and the right spot shows', async () => {
    const { user, check } = renderStep(RE)
    await user.click(tap('Sol', 5))
    expect(check()).toMatchObject({ correct: false })
    expect(markers()).toEqual(['0/5:wrong:Do', '0/7:next:Re'])
  })

  it('with a required position, highlights its string and refuses other places', async () => {
    const { user, check } = renderStep({
      ...RE,
      target: { kind: 'note', note: 'D4', position: { string: 0, fret: 7 } },
    })
    expect(document.querySelector('[data-highlight-string]')).toHaveAttribute(
      'data-highlight-string',
      '0',
    )
    await user.click(tap('Re', 0))
    expect(check()).toEqual({
      correct: false,
      message: 'Ai atins tot Re, dar aici îl cânți la căsuța 7 pe coarda Sol.',
    })
    expect(markers()).toEqual(['1/0:wrong:Re', '0/7:next:Re'])
  })

  it('is locked after checking', async () => {
    const { user, check, onPending } = renderStep(RE)
    await user.click(tap('Re', 0))
    check()
    expect(screen.queryByRole('button', { name: ro.fretboard.position('Sol', 7) })).toBeNull()
    expect(onPending).toHaveBeenCalledTimes(1)
  })
})

const G = {
  type: 'fretboardTap',
  promptRo: 'Pune degetele pentru Sol.',
  target: { kind: 'chord', chord: 'G' },
}

describe('FretboardTapStep — chord', () => {
  it('guitar G needs all 3 dots, in any order; open and muted strings are marked', async () => {
    const { user, check, onPending } = renderStep(G, 'guitar')
    expect(screen.getByText(ro.fretboardTap.chordInstruction('G'))).toBeInTheDocument()
    expect(document.querySelectorAll('[data-open]')).toHaveLength(3)

    await user.click(tap('Mi acut', 3))
    await user.click(tap('La', 2))
    expect(onPending.mock.calls.at(-1)?.[0]?.()).toMatchObject({ correct: false })
    await user.click(tap('Mi grav', 3))
    expect(check()).toEqual({ correct: true })
    expect(markers().sort()).toEqual(['0/3:correct', '1/2:correct', '5/3:correct'])
  })

  it('a second tap removes a dot, and no dots means nothing to check', async () => {
    const { user, onPending } = renderStep(G, 'guitar')
    await user.click(tap('La', 2))
    await user.click(tap('La', 2))
    expect(markers()).toEqual([])
    expect(onPending).toHaveBeenLastCalledWith(null)
  })

  it('after checking: right dots green, extra dots red, missed ones dashed', async () => {
    const { user, check } = renderStep(G, 'guitar')
    await user.click(tap('La', 2))
    await user.click(tap('Re', 2))
    expect(check()).toMatchObject({ correct: false, score: 0 })
    expect(markers()).toEqual(['1/2:correct', '2/2:wrong', '0/3:next', '5/3:next'])
  })

  it('uses the dots given for mandolin', async () => {
    const { user, check } = renderStep({
      ...G,
      target: {
        kind: 'chord',
        chord: 'G',
        positions: [
          { string: 2, fret: 2 },
          { string: 3, fret: 3 },
        ],
      },
    })
    await user.click(tap('Mi', 3))
    await user.click(tap('La', 2))
    expect(check()).toEqual({ correct: true })
  })
})
