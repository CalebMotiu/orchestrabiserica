import 'fake-indexeddb/auto'
import { createDb, DEFAULT_SETTINGS, type AppDB } from '@/db/db'
import * as repo from '@/db/repo'
import { bestStarsOf, createProgressStore, lessonKey, totalsOf } from './progressStore'
import { createSettingsStore } from './settingsStore'
import { createStatsStore } from './statsStore'

let db: AppDB
let counter = 0

beforeEach(async () => {
  db = createDb(`stores-test-${++counter}`)
  await db.open()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await db.delete()
})

/** A database whose every call fails, like IndexedDB in some private modes. */
function brokenDb(): AppDB {
  const broken = createDb(`broken-${++counter}`)
  broken.close({ disableAutoOpen: true })
  return broken
}

function silenceWarnings() {
  return vi.spyOn(console, 'warn').mockImplementation(() => {})
}

describe('progress store', () => {
  it('hydrates from the database', async () => {
    await repo.recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 2 }, db)
    await repo.recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 3 }, db)
    const store = createProgressStore(db)
    expect(store.getState().hydrated).toBe(false)
    await store.getState().hydrate()
    const { lessons, hydrated } = store.getState()
    expect(hydrated).toBe(true)
    expect(bestStarsOf(lessons, 'mandolin', 'M1')).toBe(2)
    expect(bestStarsOf(lessons, 'guitar', 'C1')).toBe(3)
    expect(bestStarsOf(lessons, 'guitar', 'C2')).toBe(0)
  })

  it('hydrate runs once', async () => {
    const spy = vi.spyOn(repo, 'listLessonProgress')
    const store = createProgressStore(db)
    await Promise.all([store.getState().hydrate(), store.getState().hydrate()])
    await store.getState().hydrate()
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('writes through: state and database both updated', async () => {
    const store = createProgressStore(db)
    const out = await store
      .getState()
      .recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M4', stars: 3 })
    expect(out.firstCompletion).toBe(true)
    expect(store.getState().lessons[lessonKey('mandolin', 'M4')]?.bestStars).toBe(3)
    expect((await repo.getLessonProgress('mandolin', 'M4', db))?.bestStars).toBe(3)

    // A fresh store (app reload) sees it.
    const reloaded = createProgressStore(db)
    await reloaded.getState().hydrate()
    expect(bestStarsOf(reloaded.getState().lessons, 'mandolin', 'M4')).toBe(3)
  })

  it('an attempt before hydration finishes keeps existing data', async () => {
    await repo.recordLessonAttempt({ instrument: 'guitar', lessonId: 'C2', stars: 3 }, db)
    const store = createProgressStore(db)
    // Not hydrated yet: the action waits for hydration, so the old best is kept.
    await store.getState().recordLessonAttempt({ instrument: 'guitar', lessonId: 'C2', stars: 1 })
    expect(store.getState().lessons[lessonKey('guitar', 'C2')]).toMatchObject({
      bestStars: 3,
      attempts: 2,
    })
  })

  it('notifies subscribers on every attempt', async () => {
    const store = createProgressStore(db)
    await store.getState().hydrate()
    const listener = vi.fn()
    store.subscribe(listener)
    await store.getState().recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 1 })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('works in memory when the database is unavailable', async () => {
    silenceWarnings()
    const store = createProgressStore(brokenDb())
    await store.getState().hydrate()
    expect(store.getState().hydrated).toBe(true)
    await store.getState().recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 3 })
    const out = await store
      .getState()
      .recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 1 })
    expect(out.progress).toMatchObject({ bestStars: 3, attempts: 2 })
  })

  it('totals per instrument count completed lessons and sum best stars', () => {
    const lessons = {
      [lessonKey('mandolin', 'M1')]: row('mandolin', 'M1', 3, 1),
      [lessonKey('mandolin', 'M2')]: row('mandolin', 'M2', 1, 2),
      [lessonKey('mandolin', 'M3')]: row('mandolin', 'M3', 0, null),
      [lessonKey('guitar', 'C1')]: row('guitar', 'C1', 2, 3),
    }
    expect(totalsOf(lessons, 'mandolin')).toEqual({ lessonsDone: 2, stars: 4 })
    expect(totalsOf(lessons, 'guitar')).toEqual({ lessonsDone: 1, stars: 2 })
    expect(totalsOf(lessons, 'piano')).toEqual({ lessonsDone: 0, stars: 0 })
  })
})

function row(
  instrument: 'mandolin' | 'guitar',
  lessonId: string,
  bestStars: 0 | 1 | 2 | 3,
  completedAt: number | null,
) {
  return { instrument, lessonId, bestStars, attempts: 1, completedAt }
}

describe('stats store', () => {
  it('hydrates XP and streak', async () => {
    await repo.setStats({ xpTotal: 120, streakCurrent: 3, streakBest: 7 }, db)
    const store = createStatsStore(db)
    await store.getState().hydrate()
    expect(store.getState()).toMatchObject({ xpTotal: 120, streakCurrent: 3, streakBest: 7 })
  })

  it('addXp writes through', async () => {
    const store = createStatsStore(db)
    await store.getState().hydrate()
    expect(await store.getState().addXp(15)).toBe(15)
    expect(await store.getState().addXp(10)).toBe(25)
    expect(store.getState().xpTotal).toBe(25)
    expect(await repo.getStat('xpTotal', db)).toBe(25)
  })

  it('updateStats writes through', async () => {
    const store = createStatsStore(db)
    await store.getState().updateStats({ streakCurrent: 2, lastActiveDate: '2026-12-16' })
    expect(store.getState().streakCurrent).toBe(2)
    expect(await repo.getStats(db)).toMatchObject({
      streakCurrent: 2,
      lastActiveDate: '2026-12-16',
    })
  })

  it('recordActivity counts a day once and saves streak and active day', async () => {
    const store = createStatsStore(db)
    const day1 = new Date(2026, 11, 15, 10).getTime()
    const day2 = new Date(2026, 11, 16, 9).getTime()
    expect(await store.getState().recordActivity(day1)).toMatchObject({
      streakCurrent: 1,
      increased: true,
    })
    expect(await store.getState().recordActivity(day1 + 3_600_000)).toMatchObject({
      streakCurrent: 1,
      increased: false,
    })
    await store.getState().recordActivity(day2)
    expect(store.getState()).toMatchObject({
      streakCurrent: 2,
      streakBest: 2,
      lastActiveDate: '2026-12-16',
      activeDays: ['2026-12-15', '2026-12-16'],
    })
    expect(await repo.listActiveDays(db)).toEqual(['2026-12-15', '2026-12-16'])

    const reloaded = createStatsStore(db)
    await reloaded.getState().hydrate()
    expect(reloaded.getState()).toMatchObject({
      streakCurrent: 2,
      activeDays: ['2026-12-15', '2026-12-16'],
    })
  })

  it('keeps counting in memory when the database is unavailable', async () => {
    silenceWarnings()
    const store = createStatsStore(brokenDb())
    await store.getState().addXp(10)
    await store.getState().addXp(5)
    await store.getState().recordActivity(new Date(2026, 11, 16).getTime())
    expect(store.getState()).toMatchObject({
      xpTotal: 15,
      streakCurrent: 1,
      activeDays: ['2026-12-16'],
      hydrated: true,
    })
  })
})

describe('settings store', () => {
  it('starts with defaults and applies the stored volume on hydration', async () => {
    await repo.setSetting('volume', 0.4, db)
    const applyVolume = vi.fn()
    const store = createSettingsStore(db, { applyVolume })
    expect(store.getState().volume).toBe(DEFAULT_SETTINGS.volume)
    await store.getState().hydrate()
    expect(store.getState().volume).toBe(0.4)
    expect(applyVolume).toHaveBeenLastCalledWith(0.4)
  })

  it('setters update state, the engine and the database', async () => {
    const applyVolume = vi.fn()
    const store = createSettingsStore(db, { applyVolume })
    await store.getState().hydrate()
    await store.getState().setVolume(1.5)
    await store.getState().setMetronomeSound('click')
    await store.getState().setMicSensitivity(0.9)
    await store.getState().setLatencyOffsetMs(1000)
    await store.getState().setFeedbackSounds(false)
    await store.getState().setHaptics(false)
    expect(store.getState()).toMatchObject({
      volume: 1,
      metronomeSound: 'click',
      micSensitivity: 0.9,
      latencyOffsetMs: 400,
      feedbackSounds: false,
      haptics: false,
    })
    expect(applyVolume).toHaveBeenLastCalledWith(1)
    expect(await repo.getSettings(db)).toEqual({
      volume: 1,
      metronomeSound: 'click',
      micSensitivity: 0.9,
      latencyOffsetMs: 400,
      feedbackSounds: false,
      haptics: false,
    })
    await store.getState().setLatencyOffsetMs(-35.6)
    expect(store.getState().latencyOffsetMs).toBe(-36)
  })

  it('a change before hydration is not overwritten by it', async () => {
    await repo.setSetting('volume', 0.2, db)
    const store = createSettingsStore(db, { applyVolume: () => {} })
    await store.getState().setVolume(0.6)
    expect(store.getState().volume).toBe(0.6)
    expect(await repo.getSetting('volume', db)).toBe(0.6)
  })

  it('still changes settings when the database is unavailable', async () => {
    silenceWarnings()
    const applyVolume = vi.fn()
    const store = createSettingsStore(brokenDb(), { applyVolume })
    await store.getState().hydrate()
    expect(applyVolume).toHaveBeenCalledWith(DEFAULT_SETTINGS.volume)
    await store.getState().setVolume(0.3)
    expect(store.getState().volume).toBe(0.3)
  })
})
