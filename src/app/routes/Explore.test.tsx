import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Pitch } from '@/core/pitch'

const audio = vi.hoisted(() => ({ playNote: vi.fn(), playChord: vi.fn() }))
vi.mock('@/audio/engine', () => ({
  playNote: (...args: unknown[]) => {
    audio.playNote(...args)
    return Promise.resolve()
  },
  playChord: (...args: unknown[]) => {
    audio.playChord(...args)
    return Promise.resolve()
  },
  getMetronomeOutput: async () => undefined,
}))
// The engraved staff is tested on its own (E4-03); here we only check what it is given.
vi.mock('@/components/notation/Staff', () => ({
  Staff: ({
    events,
    instrument,
  }: {
    events: { pitches: Pitch[] }[]
    instrument: { id: string }
  }) => (
    <div
      data-testid="staff"
      data-instrument={instrument.id}
      data-pitches={events
        .flatMap((e) => e.pitches.map((p) => `${p.step}${p.alter}${p.octave}`))
        .join(',')}
    />
  ),
}))

import { getInstrumentConfig, pitchAt, stringLabelRo } from '@/core/instruments'
import { format, parse } from '@/core/pitch'
import { shapeFor, soundingPitches } from '@/core/chordShapes'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

beforeEach(() => {
  audio.playNote.mockClear()
  audio.playChord.mockClear()
})

describe('Explore screen (E4-06)', () => {
  it.each(['mandolin', 'guitar'] as const)(
    'every fret 0–12 on every %s string plays the right pitch',
    async (id) => {
      renderRoute(`/explore/${id}`)
      await screen.findByRole('heading', { name: ro.explore.title[id] })
      const instrument = getInstrumentConfig(id)
      for (let s = 0; s < instrument.strings.length; s++) {
        for (let fret = 0; fret <= 12; fret++) {
          const name = ro.fretboard.position(stringLabelRo(s, instrument), fret)
          fireEvent.click(screen.getByRole('button', { name }))
          const played = audio.playNote.mock.calls.at(-1)?.[0] as Pitch
          expect(format(played)).toBe(format(pitchAt(s, fret, instrument)))
        }
      }
      expect(audio.playNote).toHaveBeenCalledTimes(instrument.strings.length * 13)
    },
  )

  it('shows the tapped note in Do-Re-Mi and letters, its position and its staff note', async () => {
    renderRoute('/explore/mandolin')
    await screen.findByRole('heading', { name: ro.explore.title.mandolin })
    expect(screen.getByText(ro.explore.pickNote)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Coarda Re, tasta 6' }))
    expect(screen.getByTestId('explore-note')).toHaveTextContent('Sol♯')
    expect(screen.getByText('În litere: G♯')).toBeInTheDocument()
    expect(screen.getByText('Coarda Re, tasta 6')).toBeInTheDocument()
    const staff = screen.getByTestId('staff')
    expect(staff).toHaveAttribute('data-pitches', 'G14')
    expect(staff).toHaveAttribute('data-instrument', 'mandolin')
  })

  it('guitar: the staff gets the sounding pitch (it writes it an octave up itself)', async () => {
    renderRoute('/explore/guitar')
    await screen.findByRole('heading', { name: ro.explore.title.guitar })
    await userEvent.click(screen.getByRole('button', { name: 'Coarda La liberă' }))
    expect(screen.getByTestId('staff')).toHaveAttribute('data-pitches', 'A02')
    expect(screen.getByTestId('staff')).toHaveAttribute('data-instrument', 'guitar')
  })

  it('guitar: picking a chord strums it, shows its diagram and draws it on the fretboard', async () => {
    renderRoute('/explore/guitar')
    await screen.findByRole('heading', { name: ro.explore.title.guitar })
    const groups = [
      ro.explore.chordGroups.maj,
      ro.explore.chordGroups.min,
      ro.explore.chordGroups['7'],
    ]
    const chips = groups.map((name) =>
      within(screen.getByRole('group', { name }))
        .getAllByRole('button')
        .map((b) => b.textContent),
    )
    expect(chips).toEqual([
      ['C', 'D', 'E', 'F · mic', 'F · barré', 'G', 'G · ușor', 'A'],
      ['Dm', 'Em', 'Am', 'Bm'],
      ['C7', 'D7', 'E7', 'G7', 'A7'],
    ])
    const picker = screen.getByRole('group', { name: ro.explore.chordGroups.maj })
    await userEvent.click(within(picker).getByRole('button', { name: 'G · ușor' }))
    const g = shapeFor('G', 'easy')
    if (!g) throw new Error('no easy G')
    expect(audio.playChord).toHaveBeenCalledTimes(1)
    expect((audio.playChord.mock.calls[0]?.[0] as Pitch[]).map(format)).toEqual(
      soundingPitches(g).map(format),
    )
    expect(within(picker).getByRole('button', { name: 'G · ușor' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('img', { name: ro.chordDiagram.label('G', 1) })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: ro.explore.strumAgain }))
    expect(audio.playChord).toHaveBeenCalledTimes(2)
  })

  it('mandolin has no chord picker', async () => {
    renderRoute('/explore/mandolin')
    await screen.findByRole('heading', { name: ro.explore.title.mandolin })
    expect(screen.queryByRole('heading', { name: ro.explore.chordsHeading })).toBeNull()
    expect(screen.queryByRole('group', { name: ro.explore.chordGroups.maj })).toBeNull()
  })

  it('is reachable from the lesson map and leads back to it', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/instrument/guitar')
    await user.click(await screen.findByRole('link', { name: ro.explore.link.guitar }))
    expect(
      await screen.findByRole('heading', { name: ro.explore.title.guitar }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/explore/guitar')
    await user.click(screen.getByRole('link', { name: ro.explore.back }))
    expect(router.state.location.pathname).toBe('/instrument/guitar')
  })

  it.each(['/explore/piano', '/explore/bass', '/explore/banjo'])(
    '%s is not found',
    async (path) => {
      renderRoute(path)
      expect(await screen.findByRole('heading', { name: ro.notFound.title })).toBeInTheDocument()
    },
  )

  it('uses a sounding A2 for the guitar A string (sanity)', () => {
    expect(format(pitchAt(1, 0, getInstrumentConfig('guitar')))).toBe(format(parse('A2')))
  })
})
