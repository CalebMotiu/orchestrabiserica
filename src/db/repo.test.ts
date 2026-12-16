import 'fake-indexeddb/auto'
import { createDb, DEFAULT_SETTINGS, DEFAULT_STATS, type AppDB } from './db'
import {
  addExerciseResult,
  addXp,
  awardBadge,
  getLessonProgress,
  getSetting,
  getSettings,
  getStat,
  getStats,
  listBadges,
  listExerciseResults,
  listLessonProgress,
  recordLessonAttempt,
  setSetting,
  setStat,
  setStats,
  toStars,
} from './repo'

let db: AppDB
let counter = 0

beforeEach(async () => {
  db = createDb(`repo-test-${++counter}`)
  await db.open()
})

afterEach(async () => {
  await db.delete()
})

describe('toStars', () => {
  it.each([
    [-1, 0],
    [0, 0],
    [1.4, 1],
    [2.5, 3],
    [3, 3],
    [7, 3],
    [Number.NaN, 0],
  ])('%s → %s', (input, expected) => {
    expect(toStars(input)).toBe(expected)
  })
})

describe('lesson progress', () => {
  it('first attempt creates the row', async () => {
    const out = await recordLessonAttempt(
      { instrument: 'mandolin', lessonId: 'M1', stars: 2, at: 100 },
      db,
    )
    expect(out).toEqual({
      progress: {
        instrument: 'mandolin',
        lessonId: 'M1',
        bestStars: 2,
        attempts: 1,
        completedAt: 100,
      },
      improved: true,
      firstCompletion: true,
      previousBest: 0,
    })
  })

  it('a worse replay never lowers best stars but counts the attempt', async () => {
    await recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 3, at: 1 }, db)
    const out = await recordLessonAttempt(
      { instrument: 'guitar', lessonId: 'C1', stars: 1, at: 2 },
      db,
    )
    expect(out.progress).toMatchObject({ bestStars: 3, attempts: 2, completedAt: 1 })
    expect(out.improved).toBe(false)
    expect(out.firstCompletion).toBe(false)
    expect(out.previousBest).toBe(3)
  })

  it('a better replay raises best stars', async () => {
    await recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 1, at: 1 }, db)
    const out = await recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 3 }, db)
    expect(out.progress.bestStars).toBe(3)
    expect(out.improved).toBe(true)
  })

  it('zero stars is an attempt but not a completion', async () => {
    const zero = await recordLessonAttempt(
      { instrument: 'mandolin', lessonId: 'M5', stars: 0, at: 1 },
      db,
    )
    expect(zero.progress.completedAt).toBeNull()
    expect(zero.firstCompletion).toBe(false)
    const pass = await recordLessonAttempt(
      { instrument: 'mandolin', lessonId: 'M5', stars: 1, at: 2 },
      db,
    )
    expect(pass.progress).toMatchObject({ completedAt: 2, attempts: 2 })
    expect(pass.firstCompletion).toBe(true)
  })

  it('clamps invalid stars', async () => {
    const out = await recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M2', stars: 9 }, db)
    expect(out.progress.bestStars).toBe(3)
  })

  it('same lesson id on two instruments are separate rows', async () => {
    await recordLessonAttempt({ instrument: 'mandolin', lessonId: 'X1', stars: 1 }, db)
    await recordLessonAttempt({ instrument: 'guitar', lessonId: 'X1', stars: 3 }, db)
    expect((await getLessonProgress('mandolin', 'X1', db))?.bestStars).toBe(1)
    expect((await getLessonProgress('guitar', 'X1', db))?.bestStars).toBe(3)
  })

  it('lists all or per instrument', async () => {
    await recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 1 }, db)
    await recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M2', stars: 2 }, db)
    await recordLessonAttempt({ instrument: 'guitar', lessonId: 'C1', stars: 3 }, db)
    expect(await listLessonProgress(undefined, db)).toHaveLength(3)
    const mandolin = await listLessonProgress('mandolin', db)
    expect(mandolin.map((p) => p.lessonId).sort()).toEqual(['M1', 'M2'])
    expect(await getLessonProgress('guitar', 'C99', db)).toBeUndefined()
  })

  it('concurrent attempts are all counted', async () => {
    await Promise.all(
      [1, 2, 3, 2, 1].map((stars) =>
        recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M3', stars }, db),
      ),
    )
    expect(await getLessonProgress('mandolin', 'M3', db)).toMatchObject({
      attempts: 5,
      bestStars: 3,
    })
  })
})

describe('exercise results', () => {
  it('adds with auto id and lists a lesson oldest first', async () => {
    const b = await addExerciseResult(
      { lessonId: 'M1', exerciseId: 'mic', stars: 2, accuracy: 0.7, createdAt: 20 },
      db,
    )
    const a = await addExerciseResult(
      { lessonId: 'M1', exerciseId: 'mic', stars: 3, accuracy: 0.9, createdAt: 10 },
      db,
    )
    await addExerciseResult({ lessonId: 'M2', exerciseId: 'mic', stars: 1, accuracy: 0.5 }, db)
    expect(a).not.toBe(b)
    const rows = await listExerciseResults('M1', db)
    expect(rows.map((r) => r.id)).toEqual([a, b])
  })

  it('clamps stars and accuracy', async () => {
    await addExerciseResult({ lessonId: 'M1', exerciseId: 'e', stars: -2, accuracy: 1.7 }, db)
    const [row] = await listExerciseResults('M1', db)
    expect(row).toMatchObject({ stars: 0, accuracy: 1 })
    expect(typeof row!.createdAt).toBe('number')
  })
})

describe('stats', () => {
  it('returns defaults on an empty database', async () => {
    expect(await getStats(db)).toEqual(DEFAULT_STATS)
    expect(await getStat('lastActiveDate', db)).toBeNull()
  })

  it('sets single and several stats', async () => {
    await setStat('streakCurrent', 4, db)
    await setStats({ streakBest: 9, lastActiveDate: '2026-12-16' }, db)
    expect(await getStats(db)).toEqual({
      xpTotal: 0,
      streakCurrent: 4,
      streakBest: 9,
      lastActiveDate: '2026-12-16',
    })
  })

  it('addXp accumulates atomically and ignores negatives', async () => {
    await Promise.all([addXp(10, db), addXp(15, db), addXp(5, db)])
    expect(await addXp(-50, db)).toBe(30)
    expect(await getStat('xpTotal', db)).toBe(30)
  })
})

describe('badges', () => {
  it('awards each badge only once', async () => {
    expect(await awardBadge('primul-acord', 5, db)).toBe(true)
    expect(await awardBadge('primul-acord', 9, db)).toBe(false)
    expect(await listBadges(db)).toEqual([{ id: 'primul-acord', earnedAt: 5 }])
  })

  it('concurrent awards of the same badge give one winner', async () => {
    const results = await Promise.all([1, 2, 3].map((t) => awardBadge('trei-zile', t, db)))
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(await listBadges(db)).toHaveLength(1)
  })

  it('lists oldest first', async () => {
    await awardBadge('b', 20, db)
    await awardBadge('a', 10, db)
    expect((await listBadges(db)).map((b) => b.id)).toEqual(['a', 'b'])
  })
})

describe('settings', () => {
  it('returns defaults, then stored values', async () => {
    expect(await getSettings(db)).toEqual(DEFAULT_SETTINGS)
    await setSetting('volume', 0.3, db)
    await setSetting('metronomeSound', 'click', db)
    expect(await getSetting('volume', db)).toBe(0.3)
    expect(await getSettings(db)).toEqual({
      ...DEFAULT_SETTINGS,
      volume: 0.3,
      metronomeSound: 'click',
    })
  })
})
