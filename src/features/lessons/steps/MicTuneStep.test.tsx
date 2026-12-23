import { act, render, screen } from '@testing-library/react'
import { ro } from '@/i18n/ro'
import { resetSim } from '@/test/micStub'
import { micTuneStepSchema } from '../schema'
import { MicTuneStep } from './MicTuneStep'

const pitch = vi.hoisted(() => ({ current: null as null | { time: number; hz: number | null } }))

vi.mock('@/features/mic/useMic', () => ({ usePitch: () => pitch.current }))
vi.mock('@/features/mic/MicGate', async () => (await import('@/test/micStub')).micGateMock)
vi.mock('@/features/mic/MicLevel', () => ({ MicLevel: () => null }))
vi.mock('@/audio/engine', () => ({ playNote: vi.fn() }))

const step = micTuneStepSchema.parse({
  type: 'micTune',
  promptRo: 'Acordează fiecare coardă',
  strings: [0, 1],
})
const HZ = [196, 293.66]

function setup() {
  const onComplete = vi.fn()
  const view = render(
    <MicTuneStep
      step={step}
      instrument="mandolin"
      outcome={undefined}
      onPending={vi.fn()}
      onComplete={onComplete}
    />,
  )
  const hear = (time: number, hz: number | null) => {
    pitch.current = { time, hz }
    act(() =>
      view.rerender(
        <MicTuneStep
          step={step}
          instrument="mandolin"
          outcome={undefined}
          onPending={vi.fn()}
          onComplete={onComplete}
        />,
      ),
    )
  }
  return { onComplete, hear }
}

beforeEach(() => {
  resetSim()
  pitch.current = null
})

it('tunes the strings one after another and completes', () => {
  const { onComplete, hear } = setup()
  expect(screen.getByText(ro.micTune.tuneString('Sol'))).toBeInTheDocument()
  hear(1, HZ[0]!)
  hear(2.1, HZ[0]!)
  expect(screen.getByText(ro.micTune.tuneString('Re'))).toBeInTheDocument()
  hear(3, HZ[1]!)
  hear(4.1, HZ[1]!)
  expect(onComplete).toHaveBeenCalledTimes(1)
  expect(onComplete.mock.calls[0]?.[0]).toMatchObject({ correct: true, stars: 3 })
})

it('does not count a string that is out of tune', () => {
  const { onComplete, hear } = setup()
  hear(1, HZ[0]! * 1.02)
  hear(3, HZ[0]! * 1.02)
  expect(onComplete).not.toHaveBeenCalled()
  expect(screen.getByText(ro.micTune.tuneString('Sol'))).toBeInTheDocument()
})
