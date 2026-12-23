import { act, fireEvent, render, screen } from '@testing-library/react'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { ro } from '@/i18n/ro'
import { frame, resetSim, sim, stream } from '@/test/micStub'
import { micTremoloStepSchema } from '../schema'
import { MicTremoloStep } from './MicTremoloStep'

vi.mock('@/features/mic/useMic', async () => (await import('@/test/micStub')).useMicMock)
vi.mock('@/features/mic/MicGate', async () => (await import('@/test/micStub')).micGateMock)
vi.mock('@/features/mic/MicLevel', () => ({ MicLevel: () => null }))
vi.mock('@/features/mic/micClock', async () => (await import('@/test/micStub')).micClockMock)
vi.mock('@/features/mic/input', async () => {
  const { sim: s } = await import('@/test/micStub')
  return { micInput: { now: () => s.now } }
})

const E5 = 76

const step = micTremoloStepSchema.parse({
  type: 'micTremolo',
  promptRo: 'Ține nota Mi 4 timpi în tremolo',
  mode: 'free',
  events: 'E5:w',
  timeSig: '4/4',
  bpm: 60,
})

/** Tremolo from beat 0 to 4 (60 BPM: seconds), strokes `gap(i)` seconds apart. */
function playTremolo(gap: (i: number) => number, midi = E5) {
  const strokes: number[] = []
  for (let t = 0, i = 0; t < 4; t += gap(i++)) strokes.push(Math.round(t * 100) / 100)
  // Live gauges are refreshed by the run's tick while playing.
  for (let second = 0; second < 4.4; second += 0.2) {
    stream(sim.now, second + 0.2, (t) =>
      frame(t, {
        midi: t < 4 ? midi : null,
        onset: strokes.find((s) => Math.abs(s - t) < 0.005) ?? null,
      }),
    )
    act(() => void vi.advanceTimersByTime(60))
  }
}

function setup() {
  const onComplete = vi.fn()
  render(
    <MicTremoloStep
      step={step}
      instrument="mandolin"
      outcome={undefined}
      onPending={vi.fn()}
      onComplete={onComplete}
    />,
  )
  return { onComplete }
}

async function startRun() {
  fireEvent.click(screen.getByRole('button', { name: ro.micExercise.start }))
  await act(async () => {})
}

describe('MicTremoloStep (E7-05)', () => {
  beforeEach(() => {
    resetSim()
    vi.useFakeTimers()
    useMetronomeStore.setState({
      countInThen: vi.fn(() => Promise.resolve(0)),
      stop: vi.fn(),
      configure: vi.fn(),
    })
  })
  afterEach(() => vi.useRealTimers())

  it('shows where the note is played', () => {
    setup()
    expect(screen.getByText(ro.micTremolo.open('Mi'))).toBeInTheDocument()
  })

  it('fast and even on the right note: 3 stars, gauges good while playing', async () => {
    const { onComplete } = setup()
    await startRun()
    playTremolo(() => 0.1)
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: true, stars: 3 }))
  })

  it('live gauges say how it goes', async () => {
    setup()
    await startRun()
    stream(0, 2, (t) =>
      frame(t, { midi: E5, onset: Math.abs(t * 10 - Math.round(t * 10)) < 0.01 ? t : null }),
    )
    act(() => void vi.advanceTimersByTime(60))
    expect(screen.getByText(ro.micTremolo.levels.good)).toBeInTheDocument()
    expect(screen.getByText(ro.micTremolo.tips.good)).toBeInTheDocument()
  })

  it('uneven strokes: 2 stars', async () => {
    const { onComplete } = setup()
    await startRun()
    playTremolo((i) => (i % 2 ? 0.07 : 0.13))
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ stars: 2 }))
  })

  it('too slow: 1 star', async () => {
    const { onComplete } = setup()
    await startRun()
    playTremolo(() => 0.25)
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ stars: 1 }))
  })

  it('wrong note: not passed', async () => {
    const { onComplete } = setup()
    await startRun()
    playTremolo(() => 0.1, E5 + 1)
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: false, stars: 0 }))
  })
})
