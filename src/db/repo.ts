import type { InstrumentId } from '@/i18n/ro'
import { clampProgress, clampStars } from '@/lib/clamp'
import {
  db as defaultDb,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  type AppDB,
  type Badge,
  type ExerciseResult,
  type LessonProgress,
  type SettingKey,
  type SettingsMap,
  type Stars,
  type StatKey,
  type StatsMap,
} from './db'

/**
 * Repository: the only module that touches the Dexie tables. Every function takes
 * an optional database (tests pass their own); the app uses the default one.
 */

/** Rounds and clamps any number to a valid star count. */
export const toStars: (value: number) => Stars = clampStars
const toAccuracy = clampProgress

// ---------- Lesson progress ----------

export interface LessonAttempt {
  instrument: InstrumentId
  lessonId: string
  stars: number
  /** Epoch ms; defaults to now. */
  at?: number
}

export interface LessonAttemptOutcome {
  progress: LessonProgress
  /** The attempt beat the previous best. */
  improved: boolean
  /** The lesson was completed (≥ 1 star) for the first time. */
  firstCompletion: boolean
  previousBest: Stars
}

/**
 * Pure rule for one play-through: best stars never go down, attempts are counted,
 * and the first attempt with at least one star sets completedAt.
 */
export function applyLessonAttempt(
  existing: LessonProgress | undefined,
  attempt: LessonAttempt,
  at: number = attempt.at ?? Date.now(),
): LessonAttemptOutcome {
  const stars = toStars(attempt.stars)
  const previousBest = existing?.bestStars ?? 0
  const progress: LessonProgress = {
    instrument: attempt.instrument,
    lessonId: attempt.lessonId,
    bestStars: Math.max(previousBest, stars) as Stars,
    attempts: (existing?.attempts ?? 0) + 1,
    completedAt: existing?.completedAt ?? (stars > 0 ? at : null),
  }
  return {
    progress,
    improved: stars > previousBest,
    firstCompletion: existing?.completedAt == null && progress.completedAt !== null,
    previousBest,
  }
}

/** Records one play-through in the database (see applyLessonAttempt). */
export async function recordLessonAttempt(
  attempt: LessonAttempt,
  database: AppDB = defaultDb,
): Promise<LessonAttemptOutcome> {
  const at = attempt.at ?? Date.now()
  return database.transaction('rw', database.lessonProgress, async () => {
    const existing = await database.lessonProgress.get([attempt.instrument, attempt.lessonId])
    const outcome = applyLessonAttempt(existing, attempt, at)
    await database.lessonProgress.put(outcome.progress)
    return outcome
  })
}

export function getLessonProgress(
  instrument: InstrumentId,
  lessonId: string,
  database: AppDB = defaultDb,
): Promise<LessonProgress | undefined> {
  return database.lessonProgress.get([instrument, lessonId])
}

/** All lesson progress, or only one instrument's. */
export function listLessonProgress(
  instrument?: InstrumentId,
  database: AppDB = defaultDb,
): Promise<LessonProgress[]> {
  return instrument
    ? database.lessonProgress.where('instrument').equals(instrument).toArray()
    : database.lessonProgress.toArray()
}

// ---------- Exercise results ----------

export type NewExerciseResult = Omit<ExerciseResult, 'id' | 'createdAt' | 'stars' | 'review'> & {
  stars: number
  createdAt?: number
  review?: boolean
}

/** Stores one mic/interactive exercise result; returns its id. */
export async function addExerciseResult(
  result: NewExerciseResult,
  database: AppDB = defaultDb,
): Promise<number> {
  const id = await database.exerciseResults.add({
    lessonId: result.lessonId,
    exerciseId: result.exerciseId,
    stars: toStars(result.stars),
    accuracy: toAccuracy(result.accuracy),
    createdAt: result.createdAt ?? Date.now(),
    ...(result.review ? { review: true as const } : {}),
  })
  return id as number
}

/** A lesson's exercise results, oldest first. */
export async function listExerciseResults(
  lessonId: string,
  database: AppDB = defaultDb,
): Promise<ExerciseResult[]> {
  const rows = await database.exerciseResults.where('lessonId').equals(lessonId).toArray()
  return rows.sort((a, b) => a.createdAt - b.createdAt)
}

/** Every exercise result of one course, by lesson-id prefix ('M' mandolin, 'C' guitar). */
export async function listCourseExerciseResults(
  lessonPrefix: string,
  database: AppDB = defaultDb,
): Promise<ExerciseResult[]> {
  const rows = await database.exerciseResults.where('lessonId').startsWith(lessonPrefix).toArray()
  // 'M' must not match another course whose prefix starts with M.
  return rows.filter((r) => /^[A-Z]+/.exec(r.lessonId)?.[0] === lessonPrefix)
}

// ---------- Stats ----------

export async function getStat<K extends StatKey>(
  key: K,
  database: AppDB = defaultDb,
): Promise<StatsMap[K]> {
  const row = await database.stats.get(key)
  return (row?.value as StatsMap[K] | undefined) ?? DEFAULT_STATS[key]
}

export async function setStat<K extends StatKey>(
  key: K,
  value: StatsMap[K],
  database: AppDB = defaultDb,
): Promise<void> {
  await database.stats.put({ key, value })
}

/** All stats, with defaults for any never written. */
export async function getStats(database: AppDB = defaultDb): Promise<StatsMap> {
  const stats: StatsMap = { ...DEFAULT_STATS }
  for (const row of await database.stats.toArray()) {
    if (row.key in stats) (stats as unknown as Record<string, unknown>)[row.key] = row.value
  }
  return stats
}

/** Writes several stats in one transaction. */
export async function setStats(
  patch: Partial<StatsMap>,
  database: AppDB = defaultDb,
): Promise<void> {
  const rows = Object.entries(patch).map(([key, value]) => ({ key, value })) as {
    key: StatKey
    value: StatsMap[StatKey]
  }[]
  await database.stats.bulkPut(rows)
}

/** Adds XP atomically; returns the new total. Negative amounts are ignored. */
export async function addXp(amount: number, database: AppDB = defaultDb): Promise<number> {
  const gain = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0
  return database.transaction('rw', database.stats, async () => {
    const total = (await getStat('xpTotal', database)) + gain
    await setStat('xpTotal', total, database)
    return total
  })
}

// ---------- Badges ----------

/** Awards a badge once. Returns true only when it was newly earned. */
export async function awardBadge(
  id: string,
  at: number = Date.now(),
  database: AppDB = defaultDb,
): Promise<boolean> {
  return database.transaction('rw', database.badges, async () => {
    if (await database.badges.get(id)) return false
    await database.badges.add({ id, earnedAt: at })
    return true
  })
}

/** Earned badges, oldest first. */
export async function listBadges(database: AppDB = defaultDb): Promise<Badge[]> {
  const rows = await database.badges.toArray()
  return rows.sort((a, b) => a.earnedAt - b.earnedAt)
}

// ---------- Settings ----------

export async function getSetting<K extends SettingKey>(
  key: K,
  database: AppDB = defaultDb,
): Promise<SettingsMap[K]> {
  const row = await database.settings.get(key)
  return (row?.value as SettingsMap[K] | undefined) ?? DEFAULT_SETTINGS[key]
}

export async function setSetting<K extends SettingKey>(
  key: K,
  value: SettingsMap[K],
  database: AppDB = defaultDb,
): Promise<void> {
  await database.settings.put({ key, value })
}

/** All settings, with defaults for any never written. */
export async function getSettings(database: AppDB = defaultDb): Promise<SettingsMap> {
  const settings: SettingsMap = { ...DEFAULT_SETTINGS }
  for (const row of await database.settings.toArray()) {
    if (row.key in settings) (settings as unknown as Record<string, unknown>)[row.key] = row.value
  }
  return settings
}

// ---------- Active days (streak calendar) ----------

/** Practised days, 'YYYY-MM-DD', oldest first. */
export async function listActiveDays(database: AppDB = defaultDb): Promise<string[]> {
  return (await database.activeDays.orderBy('date').primaryKeys()) as string[]
}

/** Marks a day as practised and saves the streak numbers in one transaction. */
export async function saveActivity(
  date: string,
  stats: Partial<StatsMap>,
  database: AppDB = defaultDb,
): Promise<void> {
  await database.transaction('rw', database.activeDays, database.stats, async () => {
    await database.activeDays.put({ date })
    await setStats(stats, database)
  })
}

// ---------- Whole-progress snapshot (export, import, reset) ----------

/** Everything that is progress. Settings are not progress and are never touched. */
export interface ProgressSnapshot {
  lessonProgress: LessonProgress[]
  exerciseResults: ExerciseResult[]
  stats: StatsMap
  badges: Badge[]
  activeDays: string[]
}

function progressTables(database: AppDB) {
  return [
    database.lessonProgress,
    database.exerciseResults,
    database.stats,
    database.badges,
    database.activeDays,
  ]
}

/** Reads all progress in one consistent transaction. */
export async function readProgressSnapshot(database: AppDB = defaultDb): Promise<ProgressSnapshot> {
  return database.transaction('r', progressTables(database), async () => {
    const [lessonProgress, exerciseResults, stats, badges, activeDays] = await Promise.all([
      database.lessonProgress.toArray(),
      database.exerciseResults.orderBy('id').toArray(),
      getStats(database),
      listBadges(database),
      listActiveDays(database),
    ])
    return { lessonProgress, exerciseResults, stats, badges, activeDays }
  })
}

/** Deletes all progress (stars, XP, streak, badges, days). Settings stay. */
export async function clearProgress(database: AppDB = defaultDb): Promise<void> {
  await database.transaction('rw', progressTables(database), async () => {
    await Promise.all(progressTables(database).map((t) => t.clear()))
  })
}

/** Replaces all progress with a snapshot, atomically: on any error nothing changes. */
export async function replaceProgress(
  snapshot: ProgressSnapshot,
  database: AppDB = defaultDb,
): Promise<void> {
  await database.transaction('rw', progressTables(database), async () => {
    await Promise.all(progressTables(database).map((t) => t.clear()))
    await database.lessonProgress.bulkPut(snapshot.lessonProgress)
    await database.exerciseResults.bulkPut(snapshot.exerciseResults)
    await setStats(snapshot.stats, database)
    await database.badges.bulkPut(snapshot.badges)
    await database.activeDays.bulkPut(snapshot.activeDays.map((date) => ({ date })))
  })
}
