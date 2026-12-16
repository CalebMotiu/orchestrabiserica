import 'fake-indexeddb/auto'
import { act, screen, within } from '@testing-library/react'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'
import { hydrateStores } from './hydrate'
import { useProgressStore } from './progressStore'
import { useStatsStore } from './statsStore'

/**
 * Acceptance for E5-02: finishing a lesson updates the home cards, the top bar
 * and the lesson map without a reload, using the app's real stores and database.
 */

beforeAll(async () => {
  await repo.recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 2 })
  await repo.setStats({ xpTotal: 40, streakCurrent: 2 })
  await hydrateStores()
})

afterAll(async () => {
  await db.delete()
})

function mandolinCard() {
  return screen.getByRole('link', { name: new RegExp(ro.instruments.mandolin) })
}

it('home shows hydrated progress and updates live after a lesson', async () => {
  renderRoute('/')
  const card = await screen.findByRole('link', { name: new RegExp(ro.instruments.mandolin) })
  expect(within(card).getByLabelText(ro.home.starsLabel(2))).toBeInTheDocument()
  expect(screen.getByText(ro.rewards.xp(40))).toBeInTheDocument()

  await act(async () => {
    await useProgressStore
      .getState()
      .recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M2', stars: 3 })
    await useStatsStore.getState().addXp(25)
  })

  expect(within(mandolinCard()).getByLabelText(ro.home.starsLabel(5))).toBeInTheDocument()
  expect(
    within(mandolinCard()).getAllByText(ro.home.lessonsProgress(2, 32)).length,
  ).toBeGreaterThan(0)
  expect(screen.getByText(ro.rewards.xp(65))).toBeInTheDocument()
})

it('lesson map totals update live', async () => {
  renderRoute('/instrument/guitar')
  const totals = await screen.findByTestId('map-totals')
  expect(totals).toHaveTextContent(ro.home.lessonsProgress(0, 45))

  await act(async () => {
    await useProgressStore
      .getState()
      .recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 1 })
  })

  expect(screen.getByTestId('map-totals')).toHaveTextContent(ro.home.lessonsProgress(1, 45))
  expect(
    within(screen.getByTestId('map-totals')).getByLabelText(ro.home.starsLabel(1)),
  ).toBeInTheDocument()
})
