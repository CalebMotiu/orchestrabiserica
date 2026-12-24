import 'fake-indexeddb/auto'
import { createDb, type AppDB } from '@/db/db'
import * as repo from '@/db/repo'
import {
  BACKUP_FORMAT,
  BACKUP_MAX_BYTES,
  backupFileName,
  backupSummary,
  buildBackup,
  exportBackup,
  importBackup,
  parseBackup,
  type BackupFile,
} from './backup'

/** Parsed JSON edited freely to build broken files. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LooseJson = Record<string, any>

let db: AppDB
let n = 0

beforeEach(() => {
  db = createDb(`backup-test-${++n}`)
})

afterEach(async () => {
  await db.delete()
})

async function seed(database: AppDB) {
  const attempt = (
    instrument: 'mandolin' | 'guitar',
    lessonId: string,
    stars: number,
    at: number,
  ) => repo.recordLessonAttempt({ instrument, lessonId, stars, at }, database)
  await attempt('mandolin', 'M1', 3, 1000)
  await attempt('mandolin', 'M1', 1, 2000)
  await attempt('guitar', 'C4', 2, 3000)
  await attempt('guitar', 'C5', 0, 3500)
  await repo.addExerciseResult(
    { lessonId: 'M1', exerciseId: 'mic', stars: 3, accuracy: 0.93, createdAt: 1000 },
    database,
  )
  // A review result (E6-10) keeps its flag through export and import.
  await repo.addExerciseResult(
    { lessonId: 'M1', exerciseId: 'M1-2', stars: 2, accuracy: 0.8, createdAt: 2000, review: true },
    database,
  )
  await repo.addXp(85, database)
  await repo.saveActivity(
    '2026-12-16',
    { streakCurrent: 2, streakBest: 5, lastActiveDate: '2026-12-16' },
    database,
  )
  await repo.saveActivity('2026-12-15', {}, database)
  await repo.awardBadge('prima-lectie', 1000, database)
  await repo.awardBadge('primul-acord', 3000, database)
  await repo.setSetting('volume', 0.3, database)
}

function mustParse(text: string): BackupFile {
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(`should parse, got ${parsed.error}`)
  return parsed.file
}

it('export → reset → import restores identical progress', async () => {
  await seed(db)
  const before = await repo.readProgressSnapshot(db)
  const text = await exportBackup(db)

  await repo.clearProgress(db)
  const empty = await repo.readProgressSnapshot(db)
  expect(empty.lessonProgress).toEqual([])
  expect(empty.badges).toEqual([])
  expect(empty.activeDays).toEqual([])
  expect(empty.stats.xpTotal).toBe(0)

  await importBackup(mustParse(text), db)
  expect(await repo.readProgressSnapshot(db)).toEqual(before)
})

it('reset and import leave settings alone', async () => {
  await seed(db)
  const text = await exportBackup(db)
  await repo.clearProgress(db)
  expect(await repo.getSetting('volume', db)).toBe(0.3)
  await repo.setSetting('volume', 0.6, db)
  await importBackup(mustParse(text), db)
  expect(await repo.getSetting('volume', db)).toBe(0.6)
})

it('import replaces, it does not merge', async () => {
  await seed(db)
  const text = await exportBackup(db)
  await repo.recordLessonAttempt({ instrument: 'guitar', lessonId: 'C9', stars: 3 }, db)
  await repo.awardBadge('serie-3', 1, db)
  await importBackup(mustParse(text), db)
  expect(await repo.getLessonProgress('guitar', 'C9', db)).toBeUndefined()
  expect((await repo.listBadges(db)).map((b) => b.id)).not.toContain('serie-3')
})

it('the file contains only progress, no settings or personal fields', async () => {
  await seed(db)
  const file = JSON.parse(await exportBackup(db)) as Record<string, unknown>
  expect(Object.keys(file).sort()).toEqual(['app', 'data', 'exportedAt', 'format', 'schemaVersion'])
  expect(Object.keys(file.data as object).sort()).toEqual([
    'activeDays',
    'badges',
    'exerciseResults',
    'lessonProgress',
    'stats',
  ])
  expect(JSON.stringify(file)).not.toMatch(/volume|name|email|user/i)
})

it('summary counts completed lessons, XP and badges', async () => {
  await seed(db)
  expect(backupSummary(mustParse(await exportBackup(db)))).toEqual({
    lessons: 2,
    xp: 85,
    badges: 2,
  })
})

it('file name uses the local date', () => {
  expect(backupFileName(new Date(2026, 11, 17, 9))).toBe(
    'orchestrabiserica-progres-2026-12-17.json',
  )
})

describe('invalid files give a reason', () => {
  const valid = () =>
    buildBackup({
      lessonProgress: [
        { instrument: 'mandolin', lessonId: 'M1', bestStars: 2, attempts: 1, completedAt: 5 },
      ],
      exerciseResults: [],
      stats: { xpTotal: 20, streakCurrent: 1, streakBest: 1, lastActiveDate: '2026-12-17' },
      badges: [],
      activeDays: ['2026-12-17'],
    })

  /** A valid file, then edited as plain JSON. */
  const corrupted = (edit: (f: LooseJson) => void) => {
    const f = JSON.parse(JSON.stringify(valid())) as LooseJson
    edit(f)
    return JSON.stringify(f)
  }

  it('a valid file parses', () => {
    expect(parseBackup(JSON.stringify(valid())).ok).toBe(true)
  })

  it.each([
    ['not JSON', 'hello', 'notJson'],
    ['empty', '', 'notJson'],
    ['another app', JSON.stringify({ app: 'Other', format: 1 }), 'notOurs'],
    ['a JSON array', '[1,2]', 'notOurs'],
    ['a newer format', JSON.stringify({ ...valid(), format: BACKUP_FORMAT + 1 }), 'newer'],
  ])('%s', (_label, text, error) => {
    expect(parseBackup(text)).toEqual({ ok: false, error })
  })

  it('too large', () => {
    expect(parseBackup(' '.repeat(BACKUP_MAX_BYTES + 1))).toEqual({
      ok: false,
      error: 'tooLarge',
    })
  })

  it.each<[string, (f: LooseJson) => void]>([
    ['stars out of range', (f) => (f.data.lessonProgress[0].bestStars = 4)],
    ['unknown instrument', (f) => (f.data.lessonProgress[0].instrument = 'violin')],
    ['bad date', (f) => (f.data.activeDays = ['17.12.2026'])],
    ['negative XP', (f) => (f.data.stats.xpTotal = -5)],
    ['missing table', (f) => delete f.data.badges],
    ['extra personal field', (f) => (f.data.stats.name = 'Ana')],
    ['extra top-level field', (f) => (f.email = 'a@b.c')],
  ])('%s is invalid', (_label, edit) => {
    expect(parseBackup(corrupted(edit))).toEqual({ ok: false, error: 'invalid' })
  })
})

it('a failing import changes nothing', async () => {
  await seed(db)
  const before = await repo.readProgressSnapshot(db)
  const bad = buildBackup(structuredClone(before))
  // An invalid key makes IndexedDB fail half-way through the transaction.
  ;(bad.data.activeDays as unknown[]) = ['2026-12-01', { nested: true }]
  await expect(importBackup(bad, db)).rejects.toThrow()
  expect(await repo.readProgressSnapshot(db)).toEqual(before)
})
