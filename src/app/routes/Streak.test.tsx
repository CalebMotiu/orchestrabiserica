import { screen, within } from '@testing-library/react'
import { useStatsStore } from '@/features/progress/statsStore'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

const INITIAL = useStatsStore.getState()

beforeEach(() => {
  // Only Date is faked: "today" is Wednesday 16 December 2026.
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 16, 15, 0))
})

afterEach(() => {
  vi.useRealTimers()
  useStatsStore.setState(INITIAL, true)
})

function setStreak(current: number, best: number, last: string | null, activeDays: string[]) {
  useStatsStore.setState({
    streakCurrent: current,
    streakBest: best,
    lastActiveDate: last,
    activeDays,
    hydrated: true,
  })
}

it('practised today: number, message, cards and week', async () => {
  setStreak(2, 12, '2026-12-16', ['2026-12-15', '2026-12-16'])
  renderRoute('/streak')
  expect(await screen.findByRole('heading', { name: ro.streak.title })).toBeInTheDocument()
  expect(screen.getByText(ro.streak.daysInARow(2))).toBeInTheDocument()
  expect(screen.getByText(ro.streak.message.activeToday)).toBeInTheDocument()
  expect(screen.getByText(ro.rewards.streakDays(12))).toBeInTheDocument()
  expect(
    screen.getByText(ro.streak.weekRange({ day: 14, month: 11 }, { day: 20, month: 11 })),
  ).toBeInTheDocument()

  const days = within(screen.getByRole('list')).getAllByRole('listitem')
  expect(days).toHaveLength(7)
  const state = ro.streak.dayState
  expect(days[0]).toHaveAccessibleName(ro.streak.dayLabel(0, { day: 14, month: 11 }, state.missed))
  expect(days[1]).toHaveAccessibleName(
    ro.streak.dayLabel(1, { day: 15, month: 11 }, state.practised),
  )
  expect(days[2]).toHaveAttribute('aria-current', 'date')
  expect(days[2]).toHaveAccessibleName(
    ro.streak.dayLabel(2, { day: 16, month: 11 }, state.practised),
  )
  expect(days[3]).toHaveAccessibleName(ro.streak.dayLabel(3, { day: 17, month: 11 }, state.future))
})

it('not yet today: the streak is at risk', async () => {
  setStreak(4, 4, '2026-12-15', ['2026-12-15'])
  renderRoute('/streak')
  expect(await screen.findByText(ro.streak.message.atRisk)).toBeInTheDocument()
  expect(screen.getByText(ro.streak.daysInARow(4))).toBeInTheDocument()
})

it('a missed day shows 0 but keeps the best', async () => {
  setStreak(5, 5, '2026-12-13', ['2026-12-13'])
  renderRoute('/streak')
  expect(await screen.findByText(ro.streak.message.none)).toBeInTheDocument()
  expect(screen.getByText(ro.streak.daysInARow(0))).toBeInTheDocument()
  expect(screen.getByText(ro.rewards.streakDays(5))).toBeInTheDocument()
})

it.each([3, 7, 14, 30])('celebrates %s days', async (n) => {
  setStreak(n, n, '2026-12-16', ['2026-12-16'])
  renderRoute('/streak')
  expect(await screen.findByText(ro.streak.celebrate.title(n))).toBeInTheDocument()
  expect(screen.getByText(ro.streak.celebrate.message[n]!)).toBeInTheDocument()
  expect(screen.getByAltText(ro.mascot.celebrating)).toBeInTheDocument()
})

it('no celebration on other days', async () => {
  setStreak(5, 5, '2026-12-16', ['2026-12-16'])
  renderRoute('/streak')
  await screen.findByRole('heading', { name: ro.streak.title })
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

it('the top bar chip shows the live streak', async () => {
  setStreak(4, 4, '2026-12-15', ['2026-12-15'])
  renderRoute('/')
  expect(await screen.findByRole('link', { name: ro.rewards.streakLabel(4) })).toHaveAttribute(
    'href',
    '/streak',
  )
})

it('Romanian day words', () => {
  expect(ro.streak.daysInARow(1)).toBe('zi la rând')
  expect(ro.streak.daysInARow(7)).toBe('zile la rând')
  expect(ro.streak.daysInARow(20)).toBe('de zile la rând')
  expect(ro.streak.weekRange({ day: 29, month: 11 }, { day: 4, month: 0 })).toBe(
    '29 decembrie – 4 ianuarie',
  )
})
