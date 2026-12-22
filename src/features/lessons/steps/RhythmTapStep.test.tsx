import { act, fireEvent, render, screen } from '@testing-library/react'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { ro } from '@/i18n/ro'
import { rhythmTapStepSchema, type StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import { RhythmTapStep } from './RhythmTapStep'

vi.mock('@/components/notation/Staff', () => ({
  Staff: ({
    highlightIndex,
    timeSignature,
  }: {
    highlightIndex?: number
    timeSignature?: { beats: number; beatValue: number }
  }) => (
    <div
      data-testid="staff"
      data-highlight={highlightIndex ?? ''}
      data-time={timeSignature ? `${timeSignature.beats}/${timeSignature.beatValue}` : ''}
    />
  ),
}))

vi.mock('@/audio/engine', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/audio/engine')>()),
  playSequence: vi.fn(() => ({ stop: vi.fn(), finished: new Promise(() => {}) })),
}))

/** The metronome, replaced by a clock the test moves by hand. */
const fake = vi.hoisted(() => ({
  t: null as number | null,
  latency: 0,
  started: vi.fn(),
  stopped: vi.fn(),
}))
vi.mock('./rhythmClock', () => ({
  createRhythmClock: () => ({
    start: async (options: unknown) => {
      fake.started(options)
      fake.t = -2 // one 2/4 measure of count-in at 60 BPM
    },
    transport: () => fake.t,
    latency: () => fake.latency,
    stop: fake.stopped,
  }),
}))

beforeEach(() => {
  vi.useFakeTimers()
  fake.t = null
  fake.latency = 0
  fake.started.mockClear()
  fake.stopped.mockClear()
  useSettingsStore.setState({ latencyOffsetMs: 0 })
})
afterEach(() => {
  vi.useRealTimers()
})

function renderStep(input: Record<string, unknown> = {}) {
  const step = rhythmTapStepSchema.parse({
    type: 'rhythmTap',
    promptRo: 'Bate ritmul pe pad',
    events: 'B4:q r:q B4:h',
    timeSig: '2/4',
    bpm: 60,
    ...input,
  }) as StepOf<'rhythmTap'>
  const onComplete = vi.fn<(outcome: StepOutcome) => void>()
  const onPending = vi.fn()
  render(
    <RhythmTapStep
      step={step}
      instrument="mandolin"
      outcome={undefined}
      onPending={onPending}
      onComplete={onComplete}
    />,
  )
  return { onComplete, onPending }
}

const pad = () => screen.getByRole('button', { name: /^(Pornește|Atinge|\d)$/ })

/** Moves the clock to `t` and lets the screen follow it. */
async function at(t: number) {
  fake.t = t
  await act(async () => {
    vi.advanceTimersByTime(40)
  })
}

const tapAt = async (t: number) => {
  await at(t)
  fireEvent.pointerDown(pad())
}

describe('RhythmTapStep', () => {
  it('shows the tempo and meter, then counts in from the pad', async () => {
    renderStep()
    expect(screen.getByText('60 BPM · 2/4')).toBeInTheDocument()
    expect(screen.getByTestId('staff')).toHaveAttribute('data-time', '2/4')
    expect(screen.getByTestId('beat-dots').children).toHaveLength(2)
    expect(pad()).toHaveTextContent(ro.rhythmTap.start)
    // The floating metronome already shows the exercise's tempo and meter.
    expect(useMetronomeStore.getState()).toMatchObject({ bpm: 60, beatsPerMeasure: 2 })

    fireEvent.pointerDown(pad())
    await act(async () => {})
    expect(fake.started).toHaveBeenCalledWith({ bpm: 60, beatsPerMeasure: 2, countInMeasures: 1 })
    await at(-1.5)
    expect(pad()).toHaveTextContent('2')
    await at(-0.5)
    expect(pad()).toHaveTextContent('1')
    await at(0.2)
    expect(pad()).toHaveTextContent(ro.rhythmTap.pad)
    expect(screen.getByTestId('staff')).toHaveAttribute('data-highlight', '0')
  })

  it('a run on time ends by itself with every note on time', async () => {
    const { onComplete, onPending } = renderStep()
    fireEvent.pointerDown(pad())
    await act(async () => {})
    await tapAt(0.02)
    expect(screen.getByTestId('live')).toHaveTextContent('1 din 2 note la timp')
    await at(1.3)
    expect(screen.getByTestId('staff')).toHaveAttribute('data-highlight', '1')
    await tapAt(1.97)
    expect(onComplete).not.toHaveBeenCalled()
    await at(4)
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, score: 1, message: 'Toate cele 2 note la timp.' }),
    )
    expect(onPending).not.toHaveBeenCalled()
    expect(fake.stopped).toHaveBeenCalled()
    const chips = screen.getByRole('region', { name: ro.rhythmTap.feedback })
    expect(chips.querySelectorAll('[data-timing="ok"]')).toHaveLength(2)
  })

  it('a tap in the rest is an error, and each note says early / late / missed', async () => {
    const { onComplete } = renderStep({ events: 'B4:q r:q B4:q B4:q', timeSig: '2/4' })
    fireEvent.pointerDown(pad())
    await act(async () => {})
    await tapAt(0.1) // late, 1★
    await tapAt(1.5) // in the rest
    await tapAt(1.93) // early, 2★
    await at(4.1) // the last note is never tapped
    const outcome = onComplete.mock.calls[0]?.[0]
    expect(outcome?.message).toBe('2 din 3 note la timp. Ai atins în pauză o dată.')
    expect(outcome?.correct).toBe(false)
    const timings = [...document.querySelectorAll('[data-timing]')].map((el) =>
      el.getAttribute('data-timing'),
    )
    expect(timings).toEqual(['late', 'early', 'missed'])
    expect(screen.getByText('Nota 1: târziu')).toBeInTheDocument()
    expect(screen.getByText(ro.rhythmTap.restTaps(1))).toBeInTheDocument()
  })

  it('Space taps like the pad; taps long before the downbeat are ignored', async () => {
    const { onComplete } = renderStep({ events: 'B4:h', timeSig: '2/4' })
    fireEvent.keyDown(document, { key: ' ', code: 'Space' })
    await act(async () => {})
    expect(fake.started).toHaveBeenCalled()
    await at(-1)
    fireEvent.keyDown(document, { key: ' ', code: 'Space' })
    await at(0.01)
    fireEvent.keyDown(document, { key: ' ', code: 'Space' })
    fireEvent.keyDown(document, { key: ' ', code: 'Space', repeat: true })
    await at(2)
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({ correct: true, score: 1 })
  })

  it('applies the output latency and the calibration offset from settings', async () => {
    useSettingsStore.setState({ latencyOffsetMs: 100 })
    fake.latency = 0.05
    const { onComplete } = renderStep({ events: 'B4:q B4:q', timeSig: '2/4' })
    fireEvent.pointerDown(pad())
    await act(async () => {})
    // Taps reach us 150 ms after the beat: exactly the device's delay.
    await tapAt(0.15)
    await tapAt(1.15)
    await at(2.5)
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({ score: 1 })
  })

  it('stops the metronome when the step closes', () => {
    const view = render(
      <RhythmTapStep
        step={
          rhythmTapStepSchema.parse({
            type: 'rhythmTap',
            promptRo: 'x',
            events: 'B4:h',
            timeSig: '2/4',
            bpm: 60,
          }) as StepOf<'rhythmTap'>
        }
        instrument="guitar"
        outcome={undefined}
        onPending={() => {}}
        onComplete={() => {}}
      />,
    )
    view.unmount()
    expect(fake.stopped).toHaveBeenCalled()
  })
})
