import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

describe('routing', () => {
  it('renders the home page with the app name and instrument cards', async () => {
    renderRoute('/')
    expect(await screen.findByText('OrchestraBiserica')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: ro.home.title })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Mandolină/ })).toHaveAttribute(
      'href',
      '/instrument/mandolin',
    )
    expect(screen.getByRole('link', { name: /^Chitară(?! bas)/ })).toHaveAttribute(
      'href',
      '/instrument/guitar',
    )
    expect(screen.getAllByText(ro.common.comingSoon)).toHaveLength(3)
  })

  it('reaches every tab from the bottom navigation', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/')
    const nav = await screen.findByRole('navigation', { name: ro.nav.label })

    const expectations: Array<[string, string, string]> = [
      [ro.nav.scores, '/scores', ro.pages.scores],
      [ro.nav.tuner, '/tuner', ro.pages.tuner],
      [ro.nav.settings, '/settings', ro.pages.settings],
      [ro.nav.lessons, '/', ro.home.title],
    ]
    for (const [label, path, heading] of expectations) {
      await user.click(within(nav).getByRole('link', { name: label }))
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(path)
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('aria-current', 'page')
    }
  })

  it('opens a lesson map from the home card and the streak screen from the streak chip', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/')
    await user.click(await screen.findByRole('link', { name: /Mandolină/ }))
    expect(
      await screen.findByRole('heading', { name: ro.instruments.mandolin }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/instrument/mandolin')

    await user.click(screen.getByRole('link', { name: ro.rewards.streakLabel(0) }))
    expect(await screen.findByRole('heading', { name: ro.streak.title })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/streak')
  })

  it.each([
    ['/badges', ro.pages.badges],
    ['/scores/preview', ro.preview.title],
  ])('renders %s', async (path, heading) => {
    renderRoute(path)
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  })

  describe('scores that are not in the manifest', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.resolve(new Response(JSON.stringify({ version: 1, scores: [] })))),
      )
    })
    afterEach(() => vi.unstubAllGlobals())

    it('says so on the score screen', async () => {
      renderRoute('/scores/imn-1')
      expect(await screen.findByText(ro.scorePlayer.notFound)).toBeInTheDocument()
    })

    it('hides the bottom navigation on full-screen projection routes', async () => {
      renderRoute('/projection/imn-1')
      expect(await screen.findByText(ro.scorePlayer.notFound)).toBeInTheDocument()
      expect(screen.queryByRole('navigation', { name: ro.nav.label })).not.toBeInTheDocument()
    })
  })

  it.each([
    '/nu-exista',
    '/instrument/banjo',
    '/instrument/piano',
    '/lesson/piano/P1',
    '/lesson/mandolin/M99', // no such lesson
  ])('shows not-found for %s', async (path) => {
    renderRoute(path)
    expect(await screen.findByRole('heading', { name: ro.notFound.title })).toBeInTheDocument()
  })

  it('serves the /dev/ui gallery in development', async () => {
    renderRoute('/dev/ui')
    expect(await screen.findByText('/dev/ui — design system v1')).toBeInTheDocument()
  })

  it('serves the /dev/instruments demo with mandolin and guitar fretboards', async () => {
    renderRoute('/dev/instruments')
    expect(await screen.findByText('E4-01 — Fretboard component demo')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /^Grif de mandolină/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('img', { name: /^Grif de chitară/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('img', { name: /^Acordul / }).length).toBeGreaterThan(17)
    expect(screen.getAllByRole('group', { name: /^Grif de/ })).toHaveLength(2)
  })
})
