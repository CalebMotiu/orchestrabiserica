/**
 * E6-01 — Lazy lesson content loader.
 *
 * Unit files live at src/content/<instrument>/unit-NN.ts and default-export
 * `defineUnit({...})`. Each becomes its own chunk: a unit is fetched and validated
 * the first time it is needed, then cached (the PWA precaches the chunks, so this
 * works offline).
 */
import type { InstrumentId } from '@/i18n/ro'
import {
  ContentError,
  describePath,
  lessonIdProblems,
  validateUnit,
  type Course,
  type Lesson,
  type Unit,
} from './schema'

/** What a unit file exports. */
export interface UnitModule {
  default: unknown
}

/** Lazy importers keyed by path, as returned by import.meta.glob. */
export type UnitImporters = Record<string, () => Promise<UnitModule>>

const UNIT_PATH_RE = /\/content\/([a-z]+)\/(unit-\d{2})\.ts$/

interface UnitEntry {
  instrument: string
  unitId: string
  path: string
  load: () => Promise<UnitModule>
}

export interface LessonLocation {
  lesson: Lesson
  unit: Unit
  /** Lesson after this one in the course, for "Continuă". */
  nextLessonId: string | undefined
}

export interface ContentLoader {
  /** Unit ids of an instrument, in order, without loading them. */
  unitIds(instrument: InstrumentId): string[]
  loadUnit(instrument: InstrumentId, unitId: string): Promise<Unit>
  /** Every unit of the instrument, validated together (unique ids, prefix). */
  loadCourse(instrument: InstrumentId): Promise<Course>
  /** Finds a lesson, loading units in order only until it is found. */
  loadLesson(instrument: InstrumentId, lessonId: string): Promise<LessonLocation | undefined>
}

export function createContentLoader(importers: UnitImporters): ContentLoader {
  const entries: UnitEntry[] = Object.entries(importers).flatMap(([path, load]) => {
    const match = UNIT_PATH_RE.exec(path)
    if (!match) return []
    const [, instrument = '', unitId = ''] = match
    return [{ instrument, unitId, path, load }]
  })
  entries.sort((a, b) => a.path.localeCompare(b.path))

  const units = new Map<string, Promise<Unit>>()

  const entriesOf = (instrument: InstrumentId) => entries.filter((e) => e.instrument === instrument)

  function loadEntry(entry: UnitEntry): Promise<Unit> {
    let unit = units.get(entry.path)
    if (!unit) {
      const source = `src/content/${entry.instrument}/${entry.unitId}.ts`
      unit = entry.load().then((module) => {
        const parsed = validateUnit(module.default, source)
        if (parsed.id !== entry.unitId) {
          throw new ContentError(source, [
            `id: "${parsed.id}" must match the file name "${entry.unitId}"`,
          ])
        }
        return parsed
      })
      // A failed load is not cached, so a retry (e.g. after going back online) can succeed.
      unit.catch(() => units.delete(entry.path))
      units.set(entry.path, unit)
    }
    return unit
  }

  return {
    unitIds: (instrument) => entriesOf(instrument).map((e) => e.unitId),

    loadUnit(instrument, unitId) {
      const entry = entriesOf(instrument).find((e) => e.unitId === unitId)
      if (!entry) return Promise.reject(new Error(`No unit ${unitId} for ${instrument}`))
      return loadEntry(entry)
    },

    async loadCourse(instrument) {
      const loaded = await Promise.all(entriesOf(instrument).map(loadEntry))
      // Units are validated one by one; add the course-wide id rules.
      const problems = lessonIdProblems(instrument, loaded)
      if (problems.length > 0) {
        const course = { instrument, units: loaded }
        throw new ContentError(
          `src/content/${instrument}/`,
          problems.map((p) => `${describePath(course, p.path)}: ${p.message}`),
        )
      }
      return { instrument, units: loaded }
    },

    async loadLesson(instrument, lessonId) {
      let found: { lesson: Lesson; unit: Unit } | undefined
      for (const entry of entriesOf(instrument)) {
        const unit = await loadEntry(entry)
        if (found) {
          return { ...found, nextLessonId: unit.lessons[0]?.id }
        }
        const index = unit.lessons.findIndex((l) => l.id === lessonId)
        if (index === -1) continue
        const lesson = unit.lessons[index] as Lesson
        const next = unit.lessons[index + 1]
        if (next) return { lesson, unit, nextLessonId: next.id }
        found = { lesson, unit }
      }
      return found && { ...found, nextLessonId: undefined }
    },
  }
}

/** The app's content: every unit file, each one a lazy chunk. */
export const contentLoader = createContentLoader(
  import.meta.glob<UnitModule>('/src/content/*/unit-*.ts'),
)
