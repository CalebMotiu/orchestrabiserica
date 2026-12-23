import { act, render, screen } from '@testing-library/react'
import { ro } from '@/i18n/ro'
import { frame, resetSim, sim } from '@/test/micStub'
import { micSoundStepSchema } from '../schema'
import { MicSoundStep } from './MicSoundStep'

vi.mock('@/features/mic/useMic', async () => (await import('@/test/micStub')).useMicMock)
vi.mock('@/features/mic/MicGate', async () => (await import('@/test/micStub')).micGateMock)
vi.mock('@/features/mic/MicLevel', () => ({ MicLevel: () => null }))

const step = micSoundStepSchema.parse({
  type: 'micSound',
  promptRo: 'Ciupește orice coardă',
  plucks: 3,
})

function setup() {
  const onComplete = vi.fn()
  render(
    <MicSoundStep
      step={step}
      instrument="mandolin"
      outcome={undefined}
      onPending={vi.fn()}
      onComplete={onComplete}
    />,
  )
  return { onComplete }
}

const pluck = (time: number) => act(() => sim.listener?.(frame(time, { midi: 69, onset: time })))

beforeEach(resetSim)

it('counts separate plucks and completes with 3 stars', () => {
  const { onComplete } = setup()
  expect(screen.getByText(ro.micSound.waiting)).toBeInTheDocument()
  pluck(1)
  expect(screen.getByText(ro.micSound.heard(1, 3))).toBeInTheDocument()
  pluck(2)
  expect(onComplete).not.toHaveBeenCalled()
  pluck(3)
  expect(onComplete).toHaveBeenCalledTimes(1)
  expect(onComplete.mock.calls[0]?.[0]).toMatchObject({ correct: true, stars: 3 })
})

it('does not count a ringing string twice', () => {
  setup()
  pluck(1)
  pluck(1.1)
  expect(screen.getByText(ro.micSound.heard(1, 3))).toBeInTheDocument()
})
