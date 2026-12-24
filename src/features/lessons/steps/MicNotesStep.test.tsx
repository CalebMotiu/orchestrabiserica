import { act, fireEvent, render, screen } from '@testing-library/react'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { ro } from '@/i18n/ro'
import { frame, resetSim, sim, stream } from '@/test/micStub'
import { micNotesStepSchema } from '../schema'
import { MicNotesStep } from './MicNotesStep'

vi.mock('@/features/mic/useMic', async () => (await import('@/test/micStub')).useMicMock)
vi.mock('@/features/mic/MicGate', async () => (await import('@/test/micStub')).micGateMock)
vi.mock('@/features/mic/MicLevel', () => ({
  MicLevel: ({ heard }: { heard?: string | null }) => <p data-testid="heard">{heard}</p>,
}))
vi.mock('@/features/mic/micClock', async () => (await import('@/test/micStub')).micClockMock)
vi.mock('@/features/mic/input', async () => {
  const { sim: s } = await import('@/test/micStub')
  return { micInput: { now: () => s.now } }
})

const E5 = 76
const F5 = 77
const G5 = 79
const A5 = 81

const step = micNotesStepSchema.parse({
  type: 'micNotes',
  id: 'm11-mic',
  promptRo: 'Cântă notele de pe portativ',
  events: 'E5:q F5:q G5:q A5:q',
  timeSig: '4/4',
  bpm: 60,
})

/** The kid plays `notes` (beat, MIDI) from the mic's point of view. */
function playNotes(notes: [number, number][], until: number) {
  stream(sim.now, until, (t) => {
    const n = [...notes].reverse().find(([at]) => t >= at)
    const onset = notes.find(([at]) => Math.abs(t - at) < 0.005)
    return frame(t, {
      midi: n && t >= n[0] + 0.06 && t < n[0] + 0.9 ? n[1] : null,
      onset: onset ? onset[0] : null,
    })
  })
}

function setup() {
  const onComplete = vi.fn()
  render(
    <MicNotesStep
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

const tick = () => act(() => void vi.advanceTimersByTime(60))

describe('MicNotesStep (E7-03)', () => {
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

  it('all notes right and on time: 3 stars', async () => {
    const { onComplete } = setup()
    await startRun()
    expect(screen.getByRole('button', { name: ro.micExercise.pause })).toBeInTheDocument()
    playNotes(
      [
        [0, E5],
        [1.02, F5],
        [1.98, G5],
        [3.05, A5],
      ],
      4.6,
    )
    await tick()
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, stars: 3, accuracy: 1 }),
    )
    expect(onComplete.mock.calls[0]?.[0].message).toBe(ro.micNotes.summary(1, 1))
  })

  it('marks a wrong note live and scores it', async () => {
    const { onComplete } = setup()
    await startRun()
    playNotes(
      [
        [0, E5],
        [1, G5],
      ],
      1.6,
    )
    await tick()
    const marks = [...document.querySelectorAll('li[data-mark]')].map((li) =>
      li.getAttribute('data-mark'),
    )
    expect(marks).toEqual(['correct', 'wrong'])
    expect(screen.getByTestId('heard')).toHaveTextContent('Sol')
    playNotes(
      [
        [2, G5],
        [3, A5],
      ],
      4.6,
    )
    await tick()
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ stars: 2, accuracy: 0.75 }))
  })

  it('missing notes: no stars', async () => {
    const { onComplete } = setup()
    await startRun()
    playNotes([[0, E5]], 4.6)
    await tick()
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, stars: 0, accuracy: 0.25 }),
    )
  })

  it('the kid can lower the tempo before starting, not raise it', () => {
    setup()
    expect(screen.getByRole('button', { name: ro.micExercise.faster })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: ro.micExercise.slower }))
    expect(screen.getByText(ro.micExercise.tempoLabel(55, 60))).toBeInTheDocument()
  })

  it('pause goes back to the start', async () => {
    setup()
    await startRun()
    fireEvent.click(screen.getByRole('button', { name: ro.micExercise.pause }))
    expect(screen.getByRole('button', { name: ro.micExercise.start })).toBeInTheDocument()
  })

  it('practice mode waits for the right note (at most one star)', async () => {
    const { onComplete } = setup()
    fireEvent.click(screen.getByRole('switch', { name: ro.micNotes.practice }))
    await startRun()
    expect(useMetronomeStore.getState().countInThen).not.toHaveBeenCalled()
    playNotes(
      [
        [0, E5],
        [1, G5],
        [2, F5],
        [3, G5],
        [4, A5],
      ],
      5,
    )
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: true,
        stars: 1,
        accuracy: 0.75,
        message: ro.micNotes.practiceSummary(0.75),
      }),
    )
  })
})
