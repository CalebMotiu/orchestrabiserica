import 'fake-indexeddb/auto'
import { act, screen, within } from '@testing-library/react'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'
import { hydrateStores } from './hydrate'
import { useProgressStore } from './progressStore'
import { useStatsStore } from './statsStore'

vi.mock('@/features/lessons/loader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/lessons/loader')>()
  const { fixtureImporters } = await import('@/test/courseFixtures')
  return { ...actual, contentLoader: actual.createContentLoader(fixtureImporters) }
})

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

it('lesson map stars update live', async () => {
  renderRoute('/instrument/guitar')
  const unit = await screen.findByRole('region', { name: 'Unitatea de test 1' })
  expect(unit).toHaveTextContent(ro.lessonMap.unitStats(5, 0, 15))
  const c1 = within(unit).getByRole('button', { name: /Lecția 1:/ })
  expect(c1).toHaveAttribute('data-status', 'next')

  await act(async () => {
    await useProgressStore
      .getState()
      .recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 1 })
  })

  expect(unit).toHaveTextContent(ro.lessonMap.unitStats(5, 1, 15))
  expect(c1).toHaveAttribute('data-status', 'done')
  expect(c1).toHaveAccessibleName(ro.lessonMap.node(1, 'Titlu C1', 1))
})
