import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { ro } from '@/i18n/ro'

vi.mock('./ScorePlayer', () => ({
  ScorePlayer: ({ score }: { score: { title: string } }) => <h2>player: {score.title}</h2>,
}))
const { ScorePreview } = await import('./ScorePreview')

const fixture = (name: string) =>
  readFileSync(join(process.cwd(), 'src/features/scores/fixtures', name), 'utf8')

const show = () =>
  render(
    <MemoryRouter>
      <ScorePreview />
    </MemoryRouter>,
  )
const upload = async (file: File) => {
  const user = userEvent.setup()
  await user.upload(document.querySelector('input[type=file]') as HTMLInputElement, file)
}

describe('Preview a file (E10-07)', () => {
  it('opens a local file in memory, with the "not published" banner and no network calls', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    show()
    await upload(new File([fixture('single.musicxml')], 'melodie.musicxml', { type: 'text/xml' }))
    expect(await screen.findByText(ro.preview.banner)).toBeInTheDocument()
    expect(screen.getByText('player: Melodie scurtă')).toBeInTheDocument()
    expect(screen.getByText(ro.preview.noWarnings)).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('lists what the file does that the app cannot follow', async () => {
    show()
    await upload(
      new File([fixture('single.musicxml').replace('Mandolină', 'Vioară')], 'v.musicxml'),
    )
    expect(await screen.findByText(/Partea „Vioară”/)).toBeInTheDocument()
  })

  it('says what is wrong with a broken file, in Romanian, and stays on the picker', async () => {
    show()
    await upload(new File(['<html/>'], 'rau.musicxml'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/MusicXML/))
    expect(screen.queryByText(ro.preview.banner)).not.toBeInTheDocument()
  })
})
