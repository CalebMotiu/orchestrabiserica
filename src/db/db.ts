import { Dexie, type EntityTable, type Table } from 'dexie'
import type { InstrumentId } from '@/i18n/ro'

/**
 * On-device progress database (IndexedDB via Dexie).
 *
 * Privacy rule: nothing here identifies a person. No names, emails, ages, device ids
 * or free text typed by the user: only lesson ids, stars, scores, dates and settings.
 */

export const DB_NAME = 'orchestrabiserica'

/** Stars for a lesson or exercise: 0 (not passed) to 3. */
export type Stars = 0 | 1 | 2 | 3

export interface LessonProgress {
  instrument: InstrumentId
  /** Curriculum id, e.g. 'M1' or 'C14'. */
  lessonId: string
  bestStars: Stars
  attempts: number
  /** Epoch ms of the first attempt with at least one star; null until then. */
  completedAt: number | null
}

export interface ExerciseResult {
  /** Auto-incremented; absent before insert. */
  id?: number
  lessonId: string
  exerciseId: string
  stars: Stars
  /** 0–1. */
  accuracy: number
  /** Epoch ms. */
  createdAt: number
}

/** Global counters. Dates are local calendar days, 'YYYY-MM-DD'. */
export interface StatsMap {
  xpTotal: number
  streakCurrent: number
  streakBest: number
  lastActiveDate: string | null
}

export type StatKey = keyof StatsMap

export interface StatRow<K extends StatKey = StatKey> {
  key: K
  value: StatsMap[K]
}

export interface Badge {
  /** Badge definition id (E5-05). */
  id: string
  /** Epoch ms. */
  earnedAt: number
}

/** 'wood': the warm wood-block tock (E4-05); 'click': a shorter, brighter tick. */
export type MetronomeSound = 'wood' | 'click'

export interface SettingsMap {
  /** Master volume, 0–1. */
  volume: number
  metronomeSound: MetronomeSound
  /** Microphone sensitivity, 0–1 (higher hears quieter playing). */
  micSensitivity: number
}

export type SettingKey = keyof SettingsMap

export interface SettingRow<K extends SettingKey = SettingKey> {
  key: K
  value: SettingsMap[K]
}

export const DEFAULT_STATS: Readonly<StatsMap> = {
  xpTotal: 0,
  streakCurrent: 0,
  streakBest: 0,
  lastActiveDate: null,
}

export const DEFAULT_SETTINGS: Readonly<SettingsMap> = {
  volume: 0.8,
  metronomeSound: 'wood',
  micSensitivity: 0.5,
}

/**
 * Schema history. Never edit a published entry: append a new version (with an
 * upgrade function when existing rows must change) so devices that already have
 * data migrate instead of losing it. See db.test.ts for the migration test.
 */
export const SCHEMA_VERSIONS: readonly {
  version: number
  stores: Record<string, string>
}[] = [
  {
    version: 1,
    stores: {
      lessonProgress: '[instrument+lessonId], instrument, completedAt',
      exerciseResults: '++id, lessonId, exerciseId, createdAt',
      stats: 'key',
      badges: 'id',
      settings: 'key',
    },
  },
]

export const SCHEMA_VERSION = Math.max(...SCHEMA_VERSIONS.map((v) => v.version))

export type AppDB = Dexie & {
  /** Compound primary key [instrument, lessonId]. */
  lessonProgress: Table<LessonProgress, [InstrumentId, string]>
  exerciseResults: EntityTable<ExerciseResult, 'id'>
  stats: EntityTable<StatRow, 'key'>
  badges: EntityTable<Badge, 'id'>
  settings: EntityTable<SettingRow, 'key'>
}

export function createDb(name: string = DB_NAME): AppDB {
  const db = new Dexie(name) as AppDB
  for (const { version, stores } of SCHEMA_VERSIONS) db.version(version).stores(stores)
  return db
}

/** The app's single database instance. */
export const db: AppDB = createDb()
