import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { ro } from '@/i18n/ro'
import type { PitchReading } from '@/features/mic/pitch'

let reading: PitchReading | null = null

vi.mock('@/features/mic/MicGate', () => ({
  MicGate: ({ children }: { children: ReactNode }) => <>{children}</>,
}))
vi.mock('@/features/mic/MicLevel', () => ({ MicLevel: () => null }))
vi.mock('@/features/mic/useMic', () => ({ useHeldPitch: () => reading }))
vi.mock('@/audio/engine', () => ({ playNote: vi.fn(() => Promise.resolve()) }))

const { Component: Tuner } = await import('./Tuner')
const { playNote } = await import('@/audio/engine')

const heard = (hz: number): PitchReading => ({
  time: 0,
  hz,
  note: null,
  midi: null,
  cents: null,
  clarity: 1,
  rms: 0.1,
  gateOpen: true,
})

describe('Tuner (E7-02)', () => {
  beforeEach(() => {
    reading = null
  })

  it('waits for a string, with the mandolin strings ready', () => {
    render(<Tuner />)
    expect(screen.getByText(ro.tuner.waiting)).toBeInTheDocument()
    for (const name of ['Sol', 'Re', 'La', 'Mi']) {
      expect(screen.getByRole('button', { name: ro.tuner.stringButton(name) })).toBeInTheDocument()
    }
  })

  it('finds the string and says it is in tune within ± 5 cents', () => {
    reading = heard(440 * 2 ** (2 / 1200))
    render(<Tuner />)
    expect(screen.getByTestId('tuner-note')).toHaveTextContent('La')
    expect(screen.getByText(ro.tuner.inTune)).toBeInTheDocument()
    expect(screen.getByText(ro.tuner.reading(441, 2))).toBeInTheDocument()
  })

  it('says which way to turn the peg when off', () => {
    reading = heard(440 * 2 ** (-20 / 1200))
    render(<Tuner />)
    expect(screen.getByText(ro.tuner.lowHint)).toBeInTheDocument()
    expect(screen.queryByText(ro.tuner.inTune)).not.toBeInTheDocument()
  })

  it('switches to the guitar strings', async () => {
    render(<Tuner />)
    await userEvent.click(screen.getByRole('radio', { name: ro.instruments.guitar }))
    expect(screen.getByRole('button', { name: ro.tuner.stringButton('Si') })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: ro.tuner.stringButton(`Mi ${ro.fretboard.low}`) }),
    ).toBeInTheDocument()
  })

  it('a string button plays its note and makes it the target (auto off)', async () => {
    // Playing A4 while the Mi string (E5) is the target: far too low.
    reading = heard(440)
    render(<Tuner />)
    await userEvent.click(screen.getByRole('button', { name: ro.tuner.stringButton('Mi') }))
    expect(playNote).toHaveBeenCalledWith(expect.objectContaining({ step: 'E', octave: 5 }), 1.5)
    expect(screen.getByRole('switch', { name: ro.tuner.auto })).toHaveAttribute(
      'aria-checked',
      'false',
    )
    expect(screen.getByTestId('tuner-note')).toHaveTextContent('Mi')
    expect(screen.getByText(ro.tuner.lowHint)).toBeInTheDocument()
  })
})
