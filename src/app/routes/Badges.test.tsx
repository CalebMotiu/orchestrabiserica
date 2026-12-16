import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BADGE_IDS } from '@/features/progress/badges'
import { useBadgesStore } from '@/features/progress/badgesStore'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

const INITIAL = useBadgesStore.getState()

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 17, 15, 0))
})

afterEach(() => {
  vi.useRealTimers()
  useBadgesStore.setState(INITIAL, true)
})

it('shows the count, the next badge, earned dates and locked hints', async () => {
  useBadgesStore.setState({
    hydrated: true,
    earned: {
      'prima-lectie': new Date(2026, 11, 2, 10).getTime(),
      'primul-acord': new Date(2026, 11, 16, 10).getTime(),
      'serie-7': new Date(2026, 11, 17, 9).getTime(),
    },
  })
  renderRoute('/badges')
  expect(await screen.findByRole('heading', { name: ro.badges.title })).toBeInTheDocument()
  expect(screen.getByText(ro.badges.summaryCount(3, BADGE_IDS.length))).toBeInTheDocument()
  expect(
    screen.getByText(new RegExp(ro.badges.next(ro.badges.names['prima-melodie']))),
  ).toBeInTheDocument()

  const cards = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(cards).toHaveLength(BADGE_IDS.length)
  const card = (name: string) => cards.find((c) => c.getAttribute('aria-label')?.startsWith(name))!
  expect(card(ro.badges.names['prima-lectie'])).toHaveAttribute('data-earned', 'true')
  expect(card(ro.badges.names['prima-lectie'])).toHaveTextContent(
    ro.badges.earnedOn(ro.badges.shortDate(2, 11)),
  )
  expect(card(ro.badges.names['primul-acord'])).toHaveTextContent(
    ro.badges.earnedOn(ro.badges.yesterday),
  )
  expect(card(ro.badges.names['serie-7'])).toHaveTextContent(ro.badges.earnedOn(ro.badges.today))
  expect(card(ro.badges.names.mandolinist)).toHaveAttribute('data-earned', 'false')
  expect(card(ro.badges.names.mandolinist)).toHaveTextContent(ro.badges.hints.mandolinist)
})

it('says when every badge is earned', async () => {
  useBadgesStore.setState({
    hydrated: true,
    earned: Object.fromEntries(BADGE_IDS.map((id) => [id, Date.now()])),
  })
  renderRoute('/badges')
  expect(await screen.findByText(new RegExp(ro.badges.allEarned))).toBeInTheDocument()
})

it('a new badge shows a toast that opens the badges screen', async () => {
  const user = userEvent.setup()
  const { router } = renderRoute('/')
  await screen.findByRole('link', { name: /Mandolină/ })
  act(() => useBadgesStore.setState({ toasts: ['primul-acord'] }))
  expect(screen.getByText(ro.badges.toast(ro.badges.names['primul-acord']))).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: ro.badges.toastAction }))
  expect(router.state.location.pathname).toBe('/badges')
  expect(useBadgesStore.getState().toasts).toEqual([])
})

it('the toast hides by itself', async () => {
  vi.useRealTimers()
  renderRoute('/')
  await screen.findByRole('link', { name: /Mandolină/ })
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  act(() => useBadgesStore.setState({ toasts: ['serie-3'] }))
  expect(screen.getByText(ro.badges.toast(ro.badges.names['serie-3']))).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(5000))
  expect(screen.queryByText(ro.badges.toast(ro.badges.names['serie-3']))).not.toBeInTheDocument()
})
