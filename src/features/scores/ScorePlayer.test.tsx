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
let heard: number | null = null

vi.mock('@/features/metronome/metronomeStore', () => ({
  useMetronomeStore: { getState: () => fakeStore },
}))
vi.mock('@/audio/metronome', () => ({
  metronome: { beatAt: () => heard, outputLatency: () => 0 },
}))
vi.mock('@/audio/engine', () => ({
  getAudioContext: () => ({ currentTime: 1 }),
  playTimeline: (...args: unknown[]) => (playTimeline as (...a: unknown[]) => unknown)(...args),
  voiceFor: (i: string) => (i === 'mandolin' ? 'mandolin' : 'guitar'),
}))
// OpenSheetMusicDisplay cannot draw in jsdom: the staff reports a made-up layout.
vi.mock('./ScoreStaff', () => ({
  ScoreStaff: ({ onLayout }: { onLayout: (l: unknown) => void }) => {
    queueMicrotask(() =>
      onLayout({
        width: 4000,
        height: 200,
        measures: Array.from({ length: 24 }, (_, i) => ({
          x: i * 160,
          endX: (i + 1) * 160,
          anchors: [0, 1, 2, 3].map((b) => ({ beat: b, x: i * 160 + b * 40 })),
        })),
      }),
    )
    return <div data-testid="osmd" />
  },
}))

const { ScorePlayer } = await import('./ScorePlayer')

const xml = readFileSync(join(process.cwd(), 'public/scores/01-domnul-e-bun.musicxml'), 'utf8')
const score = parseScore(xml)

const show = () =>
  render(
    <MemoryRouter>
      <ScorePlayer score={score} xml={xml} backTo="/scores" projectionTo="/projection/01" />
    </MemoryRouter>,
  )

describe('Score player (E10-04…06, E10-09)', () => {
  beforeEach(() => {
    heard = null
    vi.clearAllMocks()
  })

  it('shows the title, key, meter and measure, with a tab per part', async () => {
    show()
    expect(screen.getByRole('heading', { name: 'DOMNUL E BUN' })).toBeInTheDocument()
    expect(screen.getByText(/Sol major · 4\/4 · măsura 1 din 24/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: ro.instruments.guitar })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('tab', { name: ro.instruments.mandolin })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: ro.scorePlayer.projection })).toHaveAttribute(
      'href',
      '/projection/01',
    )
  })

  it('guitar part with chord symbols opens on the chord diagram: now G, next D, and can switch to notes', async () => {
    const user = userEvent.setup()
    show()
    expect(within(screen.getByTestId('chord-Acum')).getByText('G')).toBeInTheDocument()
    expect(within(screen.getByTestId('chord-Urmează')).getByText('D')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.notesView }))
    expect(screen.queryByTestId('chord-Acum')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: /grif/i })).toBeInTheDocument()
  })

  it('the mandolin tab shows a fretboard and no chord switch', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('tab', { name: ro.instruments.mandolin }))
    expect(
      screen.queryByRole('button', { name: ro.scorePlayer.chordsView }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: /mandolin/i })).toBeInTheDocument()
  })

  it('Pornește counts in, plays only the selected instrument, and the button becomes Pauză', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.play }))
    expect(fakeStore.countInThen).toHaveBeenCalledWith(1)
    // The guitar tab is selected: only the guitar is heard, on the metronome's downbeat.
    expect(playTimeline).toHaveBeenCalledTimes(1)
    const [, options] = playTimeline.mock.calls[0] as unknown as [
      unknown,
      { startAt: number; voice: string },
    ]
    expect(options).toMatchObject({ startAt: 5, voice: 'guitarSampled' })
    expect(screen.getByRole('button', { name: ro.scorePlayer.pause })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.pause }))
    expect(fakeStore.stop).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: ro.scorePlayer.play })).toBeInTheDocument()
  })

  it('tempo, metronome, jump and per-part sound live in the sheet', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: ro.metronome.open }))
    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '50' } })
    expect(screen.getByText(ro.scorePlayer.tempoValue(50, 40))).toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: ro.scorePlayer.metronome }))
    expect(fakeStore.setClicksOn).toHaveBeenLastCalledWith(false)
    await user.click(screen.getAllByRole('button', { name: ro.common.close })[0]!)
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.play }))
    expect(playTimeline).toHaveBeenCalledTimes(1)
  })

  it('choosing the mandolin tab makes the mandolin the only sound', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('tab', { name: ro.instruments.mandolin }))
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.play }))
    expect(playTimeline).toHaveBeenCalledTimes(1)
    expect((playTimeline.mock.calls[0] as unknown[])[1]).toMatchObject({ voice: 'mandolinSampled' })
  })

  it('plays only a chosen part of the song, with or without the repeats', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: ro.metronome.open }))
    await user.selectOptions(screen.getByLabelText(ro.scorePlayer.fromMeasure), '4')
    await user.selectOptions(screen.getByLabelText(ro.scorePlayer.toMeasure), '7')
    await user.click(screen.getAllByRole('button', { name: ro.common.close })[0]!)
    await user.click(screen.getByRole('button', { name: ro.scorePlayer.play }))
    // Starts at measure 5 (beat 16) and nothing from after measure 8 is scheduled.
    const items = (playTimeline.mock.calls[0] as unknown as [{ start: number }[]])[0]
    expect(items[0]?.start).toBe(0)
    expect(Math.max(...items.map((i) => i.start))).toBeLessThan(16 * 1) // 4 measures × 4 beats × 1 s
  })

  it('the picture follows the clock: during playback the progress moves to the right measure', async () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: ro.scorePlayer.play }))
    await screen.findByRole('button', { name: ro.scorePlayer.pause })
    heard = 9 // measure 3 (4 beats per measure)
    expect(await screen.findByText(ro.scorePlayer.measureProgress(3, 24))).toBeInTheDocument()
  })
})
