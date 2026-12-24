import { act, fireEvent, render, screen } from '@testing-library/react'
import { parseChordSymbol } from '@/core/chords'
import { chordTemplate } from '@/features/mic/chroma'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { ro } from '@/i18n/ro'
import { frame, resetSim, sim, stream } from '@/test/micStub'
import { micChordsStepSchema } from '../schema'
import { MicChordsStep } from './MicChordsStep'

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

const strumStep = micChordsStepSchema.parse({
  type: 'micChords',
  promptRo: 'Schimbă acordurile pe bătaie',
  measures: ['G', 'C'],
  timeSig: '4/4',
  bpm: 60,
  strum: { value: 'q', pattern: ['down', 'down', 'down', 'down'] },
})

const pickingStep = micChordsStepSchema.parse({
  type: 'micChords',
  promptRo: 'Ciupește acordurile',
  measures: ['Am', 'E'],
  timeSig: '4/4',
  bpm: 60,
  technique: 'fingerpicking',
})

/** Strums (beat, chord) with the chord's chroma until the next; ticks the run as it goes. */
function play(strums: [number, string][], until: number) {
  for (let t0 = sim.now; t0 < until; t0 += 0.25) {
    stream(sim.now, Math.min(until, t0 + 0.25), (t) => {
      const current = [...strums].reverse().find(([at]) => t >= at)
      const onset = strums.find(([at]) => Math.abs(at - t) < 0.005)
      return frame(t, {
        chroma: current ? chordTemplate(parseChordSymbol(current[1])) : null,
        onset: onset ? onset[0] : null,
      })
    })
    act(() => void vi.advanceTimersByTime(60))
  }
}

const everyBeat = (chords: string[]): [number, string][] =>
  chords.flatMap((c, m) => [0, 1, 2, 3].map((b) => [m * 4 + b, c] as [number, string]))

function setup(step = strumStep) {
  const onComplete = vi.fn()
  render(
    <MicChordsStep
      step={step}
      instrument="guitar"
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

describe('MicChordsStep (E7-07)', () => {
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

  it('shows the current and the next chord', () => {
    setup()
    expect(screen.getByText(ro.micChords.now)).toBeInTheDocument()
    expect(screen.getByText(ro.micChords.next)).toBeInTheDocument()
    expect(screen.getByText(ro.micChords.measure(1, 2))).toBeInTheDocument()
  })

  it('right chords on every beat: 3 stars, measures marked as they end', async () => {
    const { onComplete } = setup()
    await startRun()
    const strums = everyBeat(['G', 'C'])
    play(strums, 4.5)
    expect(
      screen.getByText(ro.micChords.measureStatus(1, 'G', ro.micChords.marks.correct)),
    ).toBeInTheDocument()
    expect(screen.getByTestId('heard')).toHaveTextContent('C')
    expect(screen.getByText(ro.micChords.measure(2, 2))).toBeInTheDocument()
    play(strums, 9)
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ correct: true, stars: 3, message: ro.micChords.summary(1, 1, 1) }),
    )
  })

  it('a wrong chord is marked and lowers the stars', async () => {
    const { onComplete } = setup()
    await startRun()
    play(everyBeat(['G', 'Am']), 9)
    expect(
      screen.getByText(ro.micChords.measureStatus(2, 'C', ro.micChords.marks.wrong)),
    ).toBeInTheDocument()
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ correct: false, stars: 0 }))
  })

  it('fingerpicking checks the chords only', async () => {
    const { onComplete } = setup(pickingStep)
    await startRun()
    play(
      [
        [0.3, 'Am'],
        [4.6, 'E'],
      ],
      9,
    )
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ stars: 3, message: ro.micChords.fingerpickingSummary(1) }),
    )
  })
})
