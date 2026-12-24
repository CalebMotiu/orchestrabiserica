/**
 * E5-06 — Progress file: export to JSON, validate on import (Zod), restore.
 *
 * The file holds only progress (lesson stars, exercise results, XP and streak,
 * badges, practised days): no names, no device ids, no settings. Objects are
 * strict, so a file with extra fields (e.g. personal data added by hand) is refused.
 */
import { z } from 'zod'
import { INSTRUMENTS } from '@/content/instruments'
import { SCHEMA_VERSION, type AppDB, db as defaultDb } from '@/db/db'
import * as repo from '@/db/repo'
import type { InstrumentId } from '@/i18n/ro'
import { isDateKey, localDateKey } from '@/lib/localDate'

export const BACKUP_APP = 'OrchestraBiserica'
/** Bump when the file layout changes; older files must keep importing. */
export const BACKUP_FORMAT = 1
/** Larger files are refused before parsing (a real one is a few kB). */
export const BACKUP_MAX_BYTES = 2_000_000

const instrumentIds = INSTRUMENTS.map((i) => i.id) as [InstrumentId, ...InstrumentId[]]
const dateKey = z.string().refine(isDateKey)
const count = z.number().int().min(0).max(1_000_000_000)
const timestamp = z.number().int().min(0)
const stars = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)])
const lessonId = z.string().regex(/^[A-Z]{1,2}\d{1,3}$/)

const backupSchema = z.strictObject({
  app: z.literal(BACKUP_APP),
  format: z.number().int().min(1).max(BACKUP_FORMAT),
  exportedAt: z.string(),
  schemaVersion: z.number().int().min(1),
  data: z.strictObject({
    lessonProgress: z.array(
      z.strictObject({
        instrument: z.enum(instrumentIds),
        lessonId,
        bestStars: stars,
        attempts: count,
        completedAt: timestamp.nullable(),
      }),
    ),
    exerciseResults: z.array(
      z.strictObject({
        id: z.number().int().min(1).optional(),
        lessonId,
        exerciseId: z.string().min(1).max(60),
        stars,
        accuracy: z.number().min(0).max(1),
        createdAt: timestamp,
        review: z.literal(true).optional(),
      }),
    ),
    stats: z.strictObject({
      xpTotal: count,
      streakCurrent: count,
      streakBest: count,
      lastActiveDate: dateKey.nullable(),
    }),
    badges: z.array(
      z.strictObject({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), earnedAt: timestamp }),
    ),
    activeDays: z.array(dateKey),
  }),
})

export type BackupFile = z.infer<typeof backupSchema>

export function buildBackup(snapshot: repo.ProgressSnapshot, now = new Date()): BackupFile {
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    schemaVersion: SCHEMA_VERSION,
    data: snapshot,
  }
}

/** "orchestrabiserica-progres-2026-12-17.json" */
export function backupFileName(now = new Date()): string {
  return `orchestrabiserica-progres-${localDateKey(now)}.json`
}

export async function exportBackup(database: AppDB = defaultDb): Promise<string> {
  const snapshot = await repo.readProgressSnapshot(database)
  return JSON.stringify(buildBackup(snapshot), null, 2)
}

/** Why a file was refused; each has a friendly message in ro.settings.importErrors. */
export type BackupError = 'tooLarge' | 'notJson' | 'notOurs' | 'newer' | 'invalid'

export type ParsedBackup = { ok: true; file: BackupFile } | { ok: false; error: BackupError }

export function parseBackup(text: string): ParsedBackup {
  if (text.length > BACKUP_MAX_BYTES) return { ok: false, error: 'tooLarge' }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return { ok: false, error: 'notJson' }
  }
  if (typeof json !== 'object' || json === null || (json as { app?: unknown }).app !== BACKUP_APP)
    return { ok: false, error: 'notOurs' }
  const format = (json as { format?: unknown }).format
  if (typeof format === 'number' && format > BACKUP_FORMAT) return { ok: false, error: 'newer' }
  const result = backupSchema.safeParse(json)
  return result.success ? { ok: true, file: result.data } : { ok: false, error: 'invalid' }
}

/** Short summary for the "replace your progress?" confirmation. */
export function backupSummary(file: BackupFile) {
  return {
    lessons: file.data.lessonProgress.filter((l) => l.completedAt !== null).length,
    xp: file.data.stats.xpTotal,
    badges: file.data.badges.length,
  }
}

/** Replaces this device's progress with the file's (atomically). */
export async function importBackup(file: BackupFile, database: AppDB = defaultDb): Promise<void> {
  await repo.replaceProgress(file.data, database)
}
