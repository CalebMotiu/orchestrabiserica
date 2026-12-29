import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ro } from '@/i18n/ro'

const manifest = {
  version: 1,
  scores: [
    {
      id: '01-domnul',
      file: '01-domnul.musicxml',
      title: 'DOMNUL E BUN',
      key: 'G',
      timeSig: '4/4',
      bpm: 60,
      measures: 24,
      parts: [
        { id: 'P1', name: 'Guitar', instrument: 'guitar', hasChords: true, hasNotes: true },
        { id: 'P2', name: 'Mandolin', instrument: 'mandolin', hasChords: false, hasNotes: true },
      ],
    },
    {
      id: '02-sus',
      file: '02-sus.musicxml',
      title: "SUS ÎN 'NĂLȚIME",
      key: 'D',
      timeSig: '3/4',
      bpm: 60,
      measures: 24,
      parts: [{ id: 'P1', name: 'Guitar', instrument: 'guitar', hasChords: true, hasNotes: true }],
    },
  ],
}

const { Component: Scores } = await import('./Scores')

const show = () =>
  render(
    <MemoryRouter>
      <Scores />
    </MemoryRouter>,
  )

describe('Scores library screen (E10-03)', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(manifest)))),
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('lists the pieces with key, meter and instruments, and a count', async () => {
    show()
    expect(await screen.findByText('DOMNUL E BUN')).toBeInTheDocument()
    expect(screen.getByText('2 PIESE')).toBeInTheDocument()
    expect(screen.getByText('Sol major · 4/4')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: ro.library.open('DOMNUL E BUN') })).toHaveAttribute(
      'href',
      '/scores/01-domnul',
    )
  })

  it('searches without diacritics and filters by instrument', async () => {
    const user = userEvent.setup()
    show()
    await screen.findByText('DOMNUL E BUN')
    await user.type(screen.getByRole('searchbox'), 'NĂLTIME')
    expect(screen.queryByText('DOMNUL E BUN')).not.toBeInTheDocument()
    expect(screen.getByText('1 PIESĂ')).toBeInTheDocument()
    await user.clear(screen.getByRole('searchbox'))
    await user.click(screen.getByRole('button', { name: ro.instruments.mandolin }))
    expect(screen.queryByText("SUS ÎN 'NĂLȚIME")).not.toBeInTheDocument()
    await user.type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText(ro.library.empty)).toBeInTheDocument()
  })

  it('shows an error when the manifest cannot be loaded (nothing cached, offline)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('offline'))),
    )
    show()
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(ro.library.error))
  })

  it('puts the last opened score on top', async () => {
    localStorage.setItem('orchestra.recentScores', JSON.stringify(['02-sus']))
    show()
    await screen.findByText('DOMNUL E BUN')
    const titles = screen.getAllByRole('link').map((l) => l.getAttribute('aria-label'))
    expect(titles[0]).toBe(ro.library.open("SUS ÎN 'NĂLȚIME"))
  })
})
