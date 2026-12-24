import { describe, expect, it } from 'vitest'
import { demoUnits } from '@/app/routes/dev/lessonMapDemo'
import { formatProblem, locate, validateContentFiles, type ContentFile } from './validateContent'

type Modules = Record<string, () => Promise<unknown>>

const filesOf = (modules: Modules): ContentFile[] =>
  Object.entries(modules).map(([path, load]) => ({
    path: path.slice(1),
    load: () => load() as Promise<{ default?: unknown }>,
  }))

describe('validateContentFiles', () => {
  it('fails on the intentionally broken sample, naming file, lesson and step', async () => {
    const report = await validateContentFiles(
      filesOf(import.meta.glob('/src/test/content-broken/*/unit-*.ts')),
    )
    const dir = 'src/test/content-broken'
    expect(report.problems.map(formatProblem)).toEqual([
      `${dir}/guitar/unit-01.ts › C1 › step 1 (explain) › visual › chord: no guitar chord diagram for C#m7`,
      `${dir}/guitar/unit-01.ts › C1 › micExercise (micChords) › measures › [1]: no guitar chord diagram for C#m7`,
      `${dir}/mandola/unit-01.ts › MA1 › step 1 (multipleChoice) › correct: correct is 2 but there are only 2 answers`,
      `${dir}/mandolin/unit-01.ts › M1 › step 1 (staffRead) › notePool › [1]: C2 is out of the mandolin range (G3–A6)`,
      `${dir}/mandolin/unit-01.ts › M1 › step 2 (explain) › visual › markers › [0]: string 5 does not exist (the mandolin has 4, 0–3)`,
      `${dir}/mandolin/unit-01.ts › M2 › step 1 (rhythmTap) › events: the last measure has 3 of 4 beats (4/4)`,
      `${dir}/mandolin/unit-01.ts › M2 › step 2 (fretboardTap) › target › position: string 2 fret 5 plays D5, not E5`,
      `${dir}/mandolin/unit-01.ts › M2 › micExercise (micNotes) › events › [1]: event 2 crosses the bar line after measure 1`,
      `${dir}/mandolin/unit-01.ts › M2 › micExercise (micNotes) › events: the last measure has 2 of 4 beats (4/4)`,
      `${dir}/mandolin/unit-01.ts › M4 › id: expected M3 after M2, found M4`,
    ])
    expect(report.problems[0]).toMatchObject({
      file: `${dir}/guitar/unit-01.ts`,
      lesson: 'C1',
      step: 'step 1 (explain)',
    })
  })

  it('passes the app’s content', async () => {
    const report = await validateContentFiles(filesOf(import.meta.glob('/src/content/*/unit-*.ts')))
    expect(report.problems).toEqual([])
  })

  it('passes the demo course (every lesson of both instruments, every step type)', async () => {
    for (const instrument of ['mandolin', 'guitar'] as const) {
      const units = demoUnits(instrument)
      const files = units.map((unit) => ({
        path: `demo/${instrument}/${unit.id}.ts`,
        load: async () => ({ default: unit }),
      }))
      const report = await validateContentFiles(files)
      expect(report.problems.map(formatProblem)).toEqual([])
      expect(report.lessons).toBe(units.reduce((n, u) => n + u.lessons.length, 0))
      expect(report.lessons).toBeGreaterThan(30)
    }
  })

  it('reports files it cannot read, misnamed files and unknown instruments', async () => {
    const report = await validateContentFiles([
      { path: 'src/content/mandolin/unit-01.ts', load: () => Promise.reject(new Error('syntax')) },
      { path: 'src/content/mandolin/lesson.ts', load: async () => ({}) },
      { path: 'src/content/violin/unit-01.ts', load: async () => ({}) },
      {
        path: 'src/content/guitar/unit-02.ts',
        load: async () => ({
          default: {
            id: 'unit-01',
            titleRo: 'x',
            lessons: [
              { id: 'C1', titleRo: 'x', summaryRo: 'y', steps: [{ type: 'explain', textRo: 'z' }] },
            ],
          },
        }),
      },
    ])
    expect(report.problems.map(formatProblem)).toEqual([
      'src/content/guitar/unit-02.ts › id: "unit-01" must match the file name "unit-02"',
      'src/content/mandolin/lesson.ts: not a unit file: name it <instrument>/unit-NN.ts',
      'src/content/mandolin/unit-01.ts: cannot load: syntax',
      'src/content/violin/unit-01.ts: unknown instrument folder "violin"',
    ])
  })
})

describe('locate', () => {
  const unit = {
    lessons: [{ id: 'M7', steps: [{ type: 'rhythmTap' }], micExercise: { type: 'micNotes' } }],
  }

  it('names the lesson, the step and the field', () => {
    expect(locate(unit, ['lessons', 0, 'steps', 0, 'events'])).toEqual({
      lesson: 'M7',
      step: 'step 1 (rhythmTap)',
      field: 'events',
    })
    expect(locate(unit, ['lessons', 0, 'micExercise', 'bpm'])).toEqual({
      lesson: 'M7',
      step: 'micExercise (micNotes)',
      field: 'bpm',
    })
    expect(locate(unit, ['titleRo'])).toEqual({ field: 'titleRo' })
    expect(locate({}, ['lessons', 2, 'id'])).toEqual({ lesson: 'lesson 3', field: 'id' })
  })
})
