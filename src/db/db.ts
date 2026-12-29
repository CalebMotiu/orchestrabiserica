import { Dexie, type EntityTable, type Table, type Transaction } from 'dexie'
import type { InstrumentId } from '@/i18n/ro'
import { isDateKey, localDateKey } from '@/lib/localDate'
import type { ClickSound } from '@/audio/click'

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
  /** Played as a review in a later lesson (E6-10); absent otherwise. */
  review?: true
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
/** A local calendar day with at least one completed lesson or mic exercise. */
export interface ActiveDay {
  /** 'YYYY-MM-DD'. */
  date: string
}

/** Metronome voice: 'wood' (default wood-block tock), 'click' or 'bell'. */
export type MetronomeSound = ClickSound

export interface SettingsMap {
  /** Master volume, 0–1. */
  volume: number
  metronomeSound: MetronomeSound
  /** Microphone sensitivity, 0–1 (higher hears quieter playing). */
  micSensitivity: number
  /**
   * How late this device registers a tap or a played note, in ms (latency
   * calibration, E7-04). Subtracted from tap times in rhythm exercises (E6-08).
   */
  latencyOffsetMs: number
  /** Short piano chime after a right or wrong answer (E11-04). */
  feedbackSounds: boolean
  /** Light vibration after an answer, where the phone supports it (E11-04). */
  haptics: boolean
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
  latencyOffsetMs: 0,
  feedbackSounds: true,
  haptics: true,
}

/**
 * Schema history. Never edit a published entry: append a new version (with an
 * upgrade function when existing rows must change) so devices that already have
 * data migrate instead of losing it. See db.test.ts for the migration test.
 */
export interface SchemaVersion {
  version: number
  /** Only the tables added or changed in this version (Dexie keeps the others). */
  stores: Record<string, string>
  /** Moves existing rows into the new shape; runs once per device. */
  upgrade?: (tx: Transaction) => Promise<void>
}

export const SCHEMA_VERSIONS: readonly SchemaVersion[] = [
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
  {
    // E5-04: practised days for the streak calendar, back-filled from v1 data.
    version: 2,
    stores: { activeDays: 'date' },
    async upgrade(tx) {
      const dates = new Set<string>()
      const last = await tx.table('stats').get('lastActiveDate')
      if (isDateKey(last?.value)) dates.add(last.value)
      await tx
        .table('exerciseResults')
        .each((row: ExerciseResult) => void dates.add(localDateKey(row.createdAt)))
      await tx.table('lessonProgress').each((row: LessonProgress) => {
        if (row.completedAt !== null) dates.add(localDateKey(row.completedAt))
      })
      await tx.table('activeDays').bulkPut([...dates].map((date) => ({ date })))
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
  activeDays: EntityTable<ActiveDay, 'date'>
}

export function createDb(name: string = DB_NAME): AppDB {
  const db = new Dexie(name) as AppDB
  for (const { version, stores, upgrade } of SCHEMA_VERSIONS) {
    const v = db.version(version).stores(stores)
    if (upgrade) v.upgrade(upgrade)
  }
  return db
}

/** The app's single database instance. */
export const db: AppDB = createDb()
