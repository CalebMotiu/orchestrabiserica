import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { createDb, DB_NAME, SCHEMA_VERSION, SCHEMA_VERSIONS, type AppDB } from './db'
import {
  addXp,
  awardBadge,
  getStats,
  listActiveDays,
  listBadges,
  recordLessonAttempt,
} from './repo'

let counter = 0
const openDbs: Dexie[] = []
function freshName() {
  return `test-db-${++counter}`
}
function track<T extends Dexie>(d: T): T {
  openDbs.push(d)
  return d
}

afterEach(async () => {
  for (const d of openDbs.splice(0)) d.close()
})

describe('schema', () => {
  it('opens with every table at the latest version', async () => {
    const db = track(createDb(freshName()))
    await db.open()
    expect(db.verno).toBe(SCHEMA_VERSION)
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      ['badges', 'exerciseResults', 'lessonProgress', 'activeDays', 'settings', 'stats'].sort(),
    )
  })

  it('versions are strictly increasing', () => {
    const versions = SCHEMA_VERSIONS.map((v) => v.version)
    expect(versions).toEqual([...versions].sort((a, b) => a - b))
    expect(new Set(versions).size).toBe(versions.length)
  })

  it('the app database uses the fixed name', () => {
    expect(createDb().name).toBe(DB_NAME)
  })

  it('stores no personal data fields', async () => {
    const db = track(createDb(freshName()))
    await db.open()
    const fields = db.tables.flatMap((t) => [
      t.schema.primKey.name,
      ...t.schema.indexes.map((i) => i.name),
    ])
    for (const field of fields) {
      expect(field).not.toMatch(/name|email|phone|age|birth|user|device|address|school/i)
    }
  })
})

describe('data survives reload', () => {
  it('a new database instance with the same name sees earlier writes', async () => {
    const name = freshName()
    const first = track(createDb(name))
    await recordLessonAttempt({ instrument: 'mandolin', lessonId: 'M1', stars: 2, at: 1000 }, first)
    await addXp(25, first)
    await awardBadge('primul-acord', 2000, first)
    first.close()

    // Same as reopening the app: a brand-new connection to the same IndexedDB.
    const second = track(createDb(name))
    expect(await second.lessonProgress.get(['mandolin', 'M1'])).toEqual({
      instrument: 'mandolin',
      lessonId: 'M1',
      bestStars: 2,
      attempts: 1,
      completedAt: 1000,
    })
    expect((await getStats(second)).xpTotal).toBe(25)
    expect(await listBadges(second)).toEqual([{ id: 'primul-acord', earnedAt: 2000 }])
  })
})

describe('migration', () => {
  /**
   * Simulates a future release: the published history plus a v(N+1) that adds an
   * index and back-fills a field. Data written by today's schema must survive.
   */
  function createNextDb(name: string) {
    const next = createDb(name) as AppDB
    next
      .version(SCHEMA_VERSION + 1)
      .stores({ exerciseResults: '++id, lessonId, exerciseId, createdAt, instrument' })
      .upgrade((tx) =>
        tx
          .table('exerciseResults')
          .toCollection()
          .modify((row: { lessonId: string; instrument?: string }) => {
            row.instrument = row.lessonId.startsWith('M') ? 'mandolin' : 'guitar'
          }),
      )
    return next
  }

  it('upgrades an existing database without losing data', async () => {
    const name = freshName()
    const current = track(createDb(name))
    await recordLessonAttempt({ instrument: 'guitar', lessonId: 'C3', stars: 3, at: 5 }, current)
    await current.exerciseResults.bulkAdd([
      { lessonId: 'M2', exerciseId: 'mic', stars: 2, accuracy: 0.8, createdAt: 1 },
      { lessonId: 'C3', exerciseId: 'mic', stars: 3, accuracy: 0.95, createdAt: 2 },
    ])
    current.close()

    const upgraded = track(createNextDb(name))
    await upgraded.open()
    expect(upgraded.verno).toBe(SCHEMA_VERSION + 1)
    expect((await upgraded.lessonProgress.get(['guitar', 'C3']))?.bestStars).toBe(3)
    const byInstrument = await upgraded
      .table('exerciseResults')
      .where('instrument')
      .equals('mandolin')
      .toArray()
    expect(byInstrument).toHaveLength(1)
    expect(byInstrument[0]).toMatchObject({ lessonId: 'M2', accuracy: 0.8 })
  })

  it('v1 → v2 back-fills practised days from existing data', async () => {
    const name = freshName()
    const v1 = SCHEMA_VERSIONS[0]!
    const old = track(new Dexie(name))
    old.version(v1.version).stores(v1.stores)
    await old.table('stats').put({ key: 'lastActiveDate', value: '2026-12-10' })
    await old.table('exerciseResults').add({
      lessonId: 'M1',
      exerciseId: 'mic',
      stars: 2,
      accuracy: 0.8,
      createdAt: new Date(2026, 11, 8, 12).getTime(),
    })
    await old.table('lessonProgress').bulkPut([
      {
        instrument: 'mandolin',
        lessonId: 'M1',
        bestStars: 2,
        attempts: 1,
        completedAt: new Date(2026, 11, 9, 12).getTime(),
      },
      { instrument: 'mandolin', lessonId: 'M2', bestStars: 0, attempts: 1, completedAt: null },
    ])
    old.close()

    const db = track(createDb(name))
    await db.open()
    expect(db.verno).toBeGreaterThanOrEqual(2)
    expect(await listActiveDays(db)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10'])
  })

  it('opens a database created by raw IndexedDB at version 1', async () => {
    const name = freshName()
    // A v1 database as written by the first release, opened without Dexie.
    const v1 = SCHEMA_VERSIONS[0]!
    const raw = track(new Dexie(name))
    raw.version(v1.version).stores(v1.stores)
    await raw.table('badges').add({ id: 'trei-zile', earnedAt: 9 })
    raw.close()

    const db = track(createDb(name))
    expect(await listBadges(db)).toEqual([{ id: 'trei-zile', earnedAt: 9 }])
  })
})
