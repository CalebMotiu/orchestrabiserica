import 'fake-indexeddb/auto'
import { createDb, type AppDB } from '@/db/db'
import * as repo from '@/db/repo'
import { finishLesson, type FinishStores } from './finishLesson'
import { bestStarsOf, createProgressStore } from './progressStore'
import { createStatsStore } from './statsStore'
import { createBadgesStore } from './badgesStore'

let db: AppDB
let stores: FinishStores
let counter = 0

beforeEach(async () => {
  db = createDb(`finish-test-${++counter}`)
  stores = {
    progress: createProgressStore(db),
    stats: createStatsStore(db),
    badges: createBadgesStore(db),
  }
  await Promise.all([stores.progress.getState().hydrate(), stores.stats.getState().hydrate()])
})

afterEach(async () => {
  await db.delete()
})

const M1 = { instrument: 'mandolin', lessonId: 'M1' } as const

it('first 3-star play: stars, XP with bonus, saved', async () => {
  const r = await finishLesson(
    { ...M1, micStars: 3, micAccuracy: 0.92, interactiveAccuracy: 1 },
    stores,
  )
  expect(r).toMatchObject({
    stars: 3,
    previousBest: 0,
    bestStars: 3,
    improved: true,
    firstCompletion: true,
    xp: { total: 30, bonus: 5 },
  })
  expect(r.accuracy).toBeCloseTo(0.96)
  expect(stores.stats.getState().xpTotal).toBe(30)
  expect(await repo.getStat('xpTotal', db)).toBe(30)
  expect((await repo.getLessonProgress('mandolin', 'M1', db))?.bestStars).toBe(3)
})

it('replaying with fewer stars never lowers the best', async () => {
  await finishLesson({ ...M1, micStars: 3, interactiveAccuracy: 1 }, stores)
  const r = await finishLesson({ ...M1, micStars: 1, interactiveAccuracy: 1 }, stores)
  expect(r).toMatchObject({ stars: 1, previousBest: 3, bestStars: 3, improved: false })
  expect(r.xp.total).toBe(15)
  expect(bestStarsOf(stores.progress.getState().lessons, 'mandolin', 'M1')).toBe(3)
  expect((await repo.getLessonProgress('mandolin', 'M1', db))?.bestStars).toBe(3)
  expect(stores.stats.getState().xpTotal).toBe(45)
})

it('low interactive accuracy caps the lesson at 1 star', async () => {
  const r = await finishLesson({ ...M1, micStars: 3, interactiveAccuracy: 0.5 }, stores)
  expect(r.stars).toBe(1)
  expect(r.xp.total).toBe(15)
})

it('reaching 3 stars on a later play gives the bonus once', async () => {
  await finishLesson({ ...M1, micStars: 2, interactiveAccuracy: 1 }, stores)
  const third = await finishLesson({ ...M1, micStars: 3, interactiveAccuracy: 1 }, stores)
  const again = await finishLesson({ ...M1, micStars: 3, interactiveAccuracy: 1 }, stores)
  expect(third.xp.bonus).toBe(5)
  expect(third.improved).toBe(true)
  expect(again.xp.bonus).toBe(0)
  expect(stores.stats.getState().xpTotal).toBe(20 + 30 + 25)
})

it('a finished lesson counts the day for the streak', async () => {
  const monday = new Date(2026, 11, 14, 18).getTime()
  const tuesday = new Date(2026, 11, 15, 18).getTime()
  const wednesday = new Date(2026, 11, 16, 18).getTime()
  const first = await finishLesson({ ...M1, interactiveAccuracy: 1, at: monday }, stores)
  expect(first.streak).toMatchObject({ streakCurrent: 1, increased: true })
  const sameDay = await finishLesson({ ...M1, interactiveAccuracy: 1, at: monday + 60_000 }, stores)
  expect(sameDay.streak).toMatchObject({ streakCurrent: 1, increased: false })
  await finishLesson({ ...M1, interactiveAccuracy: 1, at: tuesday }, stores)
  const third = await finishLesson({ ...M1, interactiveAccuracy: 1, at: wednesday }, stores)
  expect(third.streak).toMatchObject({ streakCurrent: 3, milestone: 3 })
  expect(await repo.getStats(db)).toMatchObject({ streakCurrent: 3, lastActiveDate: '2026-12-16' })
})

it('awards badges once and reports them in the result', async () => {
  const first = await finishLesson({ ...M1, interactiveAccuracy: 1 }, stores)
  expect(first.newBadges).toEqual(['prima-lectie'])
  const again = await finishLesson({ ...M1, interactiveAccuracy: 1 }, stores)
  expect(again.newBadges).toEqual([])
  const chord = await finishLesson(
    { instrument: 'guitar', lessonId: 'C4', interactiveAccuracy: 1 },
    stores,
  )
  expect(chord.newBadges).toEqual(['primul-acord'])
  expect((await repo.listBadges(db)).map((b) => b.id).sort()).toEqual([
    'prima-lectie',
    'primul-acord',
  ])
  expect(stores.badges.getState().toasts).toEqual(['prima-lectie', 'primul-acord'])
})

it('saves per-step exercise results with the lesson', async () => {
  await finishLesson(
    {
      ...M1,
      interactiveAccuracy: 0.5,
      at: 1000,
      exercises: [
        { exerciseId: 'm1-quiz', stars: 3, accuracy: 1 },
        { exerciseId: 'M1-4', stars: 0, accuracy: 0 },
      ],
    },
    { ...stores, saveExercise: (r) => repo.addExerciseResult(r, db) },
  )
  expect(await repo.listExerciseResults('M1', db)).toEqual([
    expect.objectContaining({ exerciseId: 'm1-quiz', stars: 3, accuracy: 1, createdAt: 1000 }),
    expect.objectContaining({ exerciseId: 'M1-4', stars: 0, accuracy: 0, createdAt: 1000 }),
  ])
})

it('still finishes when exercise results cannot be saved', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const r = await finishLesson(
    { ...M1, interactiveAccuracy: 1, exercises: [{ exerciseId: 'x', stars: 3, accuracy: 1 }] },
    { ...stores, saveExercise: () => Promise.reject(new Error('quota')) },
  )
  expect(r.stars).toBe(3)
  expect(warn).toHaveBeenCalled()
  warn.mockRestore()
})
