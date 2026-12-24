/**
 * E6-11 — Validates every lesson content file: the Zod schema (E6-01), the
 * course rules (ids, diagrams, reviewFrom) and the music checks
 * (contentChecks.ts). Each problem names its file, lesson and step. Used by
 * `npm run validate-content` (scripts/validate-content.mjs) in CI.
 */
import type { z } from 'zod'
import { INSTRUMENTS } from '@/content/instruments'
import type { InstrumentId } from '@/i18n/ro'
import { introducedProblems, musicProblems, sequenceProblems } from './contentChecks'
import { courseProblems, unitSchema, type IdProblem, type Unit } from './schema'

export interface ContentFile {
  /** Path as shown in the report, e.g. 'src/content/mandolin/unit-01.ts'. */
  path: string
  load(): Promise<{ default?: unknown }>
}

export interface ContentProblem {
  file: string
  /** Lesson id, when the problem is inside a lesson. */
  lesson?: string
  /** 'step 3 (multipleChoice)' or 'micExercise (micNotes)'. */
  step?: string
  /** What inside the step (or lesson): 'answers › [1]'. */
  field?: string
  message: string
}

export interface ContentReport {
  units: number
  lessons: number
  problems: ContentProblem[]
}

const FILE_RE = /(?:^|\/)([a-z]+)\/(unit-\d{2})\.ts$/

const record = (value: unknown): Record<PropertyKey, unknown> | undefined =>
  value !== null && typeof value === 'object' ? (value as Record<PropertyKey, unknown>) : undefined

const typeOf = (value: unknown) => {
  const type = record(value)?.type
  return typeof type === 'string' ? ` (${type})` : ''
}

/** Turns a path inside one unit into lesson / step / field, for the report. */
export function locate(
  unit: unknown,
  path: readonly PropertyKey[],
): Pick<ContentProblem, 'lesson' | 'step' | 'field'> {
  const out: Pick<ContentProblem, 'lesson' | 'step' | 'field'> = {}
  let rest = [...path]
  if (rest[0] === 'lessons' && typeof rest[1] === 'number') {
    const lesson = record(record(unit)?.lessons)?.[rest[1]]
    const id = record(lesson)?.id
    out.lesson = typeof id === 'string' ? id : `lesson ${rest[1] + 1}`
    rest = rest.slice(2)
    if (rest[0] === 'steps' && typeof rest[1] === 'number') {
      const step = record(record(lesson)?.steps)?.[rest[1]]
      out.step = `step ${rest[1] + 1}${typeOf(step)}`
      rest = rest.slice(2)
    } else if (rest[0] === 'micExercise') {
      out.step = `micExercise${typeOf(record(lesson)?.micExercise)}`
      rest = rest.slice(1)
    }
  }
  const field = rest.map((k) => (typeof k === 'number' ? `[${k}]` : String(k))).join(' › ')
  if (field) out.field = field
  return out
}

/** One line of the report: 'file › M3 › step 2 (staffRead) › notePool › [1]: message'. */
export function formatProblem(p: ContentProblem): string {
  return [p.file, p.lesson, p.step, p.field].filter(Boolean).join(' › ') + `: ${p.message}`
}

interface LoadedUnit {
  file: string
  input: unknown
  unit: Unit
}

export async function validateContentFiles(files: readonly ContentFile[]): Promise<ContentReport> {
  const problems: ContentProblem[] = []
  const byInstrument = new Map<InstrumentId, { units: LoadedUnit[]; complete: boolean }>()
  const known = new Set<string>(INSTRUMENTS.map((i) => i.id))

  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path))) {
    const match = FILE_RE.exec(file.path)
    if (!match) {
      problems.push({
        file: file.path,
        message: 'not a unit file: name it <instrument>/unit-NN.ts',
      })
      continue
    }
    const [, instrumentName = '', unitId = ''] = match
    if (!known.has(instrumentName)) {
      problems.push({ file: file.path, message: `unknown instrument folder "${instrumentName}"` })
      continue
    }
    const instrument = instrumentName as InstrumentId
    const course = byInstrument.get(instrument) ?? { units: [], complete: true }
    byInstrument.set(instrument, course)

    let input: unknown
    try {
      input = (await file.load()).default
    } catch (error) {
      problems.push({
        file: file.path,
        message: `cannot load: ${error instanceof Error ? error.message : String(error)}`,
      })
      course.complete = false
      continue
    }
    const parsed = unitSchema.safeParse(input)
    if (!parsed.success) {
      problems.push(...parsed.error.issues.map((issue) => issueProblem(file.path, input, issue)))
      course.complete = false
      continue
    }
    if (parsed.data.id !== unitId) {
      problems.push({
        file: file.path,
        field: 'id',
        message: `"${parsed.data.id}" must match the file name "${unitId}"`,
      })
    }
    course.units.push({ file: file.path, input, unit: parsed.data })
  }

  let units = 0
  let lessons = 0
  for (const [instrument, course] of byInstrument) {
    const parsedUnits = course.units.map((u) => u.unit)
    units += parsedUnits.length
    lessons += parsedUnits.reduce((n, u) => n + u.lessons.length, 0)
    const found: IdProblem[] = [
      ...courseProblems(instrument, parsedUnits),
      ...musicProblems(instrument, parsedUnits),
      ...introducedProblems(parsedUnits),
      // A unit that did not load leaves a gap: the numbering is checked once all load.
      ...(course.complete ? sequenceProblems(instrument, parsedUnits) : []),
    ]
    for (const { path, message } of found) {
      // Course paths start with ['units', u, …].
      const loaded = course.units[path[1] as number]
      if (!loaded) continue
      problems.push({ file: loaded.file, ...locate(loaded.input, path.slice(2)), message })
    }
  }
  // File by file (a stable sort keeps each file's problems in lesson order).
  problems.sort((a, b) => a.file.localeCompare(b.file))
  return { units, lessons, problems }
}

function issueProblem(file: string, input: unknown, issue: z.core.$ZodIssue): ContentProblem {
  return { file, ...locate(input, issue.path), message: issue.message }
}
