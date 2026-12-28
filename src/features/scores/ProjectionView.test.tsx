import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ro } from '@/i18n/ro'
import { parseScore } from './parse'

const fakeStore = {
  configure: vi.fn(),
  setClicksOn: vi.fn(),
  countInThen: vi.fn(() => Promise.resolve(5)),
  stop: vi.fn(),
}
const playTimeline = vi.fn(() => ({ stop: vi.fn(), finished: Promise.resolve() }))

vi.mock('@/features/metronome/metronomeStore', () => ({
  useMetronomeStore: { getState: () => fakeStore },
}))
vi.mock('@/audio/metronome', () => ({
  metronome: { beatAt: () => null, outputLatency: () => 0 },
}))
vi.mock('@/audio/engine', () => ({
  getAudioContext: () => ({ currentTime: 1 }),
  playTimeline: (...args: unknown[]) => (playTimeline as (...a: unknown[]) => unknown)(...args),
  voiceFor: () => 'guitar',
}))
vi.mock('./ScoreStaff', () => ({ ScoreStaff: () => <div data-testid="osmd" /> }))

const { ProjectionView } = await import('./ProjectionView')

const xml = readFileSync(join(process.cwd(), 'public/scores/01-domnul-e-bun.musicxml'), 'utf8')
const score = parseScore(xml)

const show = () =>
  render(
    <MemoryRouter>
      <ProjectionView score={score} xml={xml} backTo="/scores/01" />
    </MemoryRouter>,
  )

describe('Projection mode (E10-08)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows both parts: guitar chord diagram with the beat arrows, and the mandolin fretboard', () => {
    show()
    const guitar = screen.getByRole('region', { name: ro.instruments.guitar })
    expect(within(guitar).getByTestId('chord-Acum')).toBeInTheDocument()
    expect(within(guitar).getByTestId('rhythm').querySelectorAll('span[aria-hidden]')).toHaveLength(
      4,
    )
    expect(screen.getByRole('region', { name: ro.instruments.mandolin })).toBeInTheDocument()
    expect(screen.getByText(ro.projection.shortcuts)).toBeInTheDocument()
  })

  it('part buttons choose what is shown, and one part always stays', async () => {
    const user = userEvent.setup()
    show()
    const group = screen.getByRole('group', { name: ro.projection.parts })
    await user.click(within(group).getByRole('button', { name: ro.instruments.guitar }))
    expect(screen.queryByRole('region', { name: ro.instruments.guitar })).not.toBeInTheDocument()
    await user.click(within(group).getByRole('button', { name: ro.instruments.mandolin }))
    expect(screen.getByRole('region', { name: ro.instruments.mandolin })).toBeInTheDocument()
  })

  it('the keyboard drives it: Space plays, arrows change the tempo, R restarts', async () => {
    show()
    fireEvent.keyDown(window, { key: ' ', code: 'Space' })
    await screen.findByRole('button', { name: ro.scorePlayer.pause })
    expect(fakeStore.countInThen).toHaveBeenCalledWith(1)
    fireEvent.keyDown(window, { key: 'ArrowDown' })
    expect(await screen.findByText(ro.metronome.bpm(57))).toBeInTheDocument() // 60 × 95 %
    fireEvent.keyDown(window, { key: 'r' })
    expect(await screen.findByRole('button', { name: ro.scorePlayer.play })).toBeInTheDocument()
  })

  it('the bar has restart, play, − and + for the tempo, and the metronome switch', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: ro.projection.faster }))
    expect(screen.getByText(ro.metronome.bpm(63))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.projection.slower }))
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.metronomeOn }))
    expect(screen.getByRole('button', { name: ro.scorePlayer.metronomeOff })).toBeInTheDocument()
    expect(fakeStore.setClicksOn).toHaveBeenLastCalledWith(false)
  })
})
