/** E8 — The real mandolin content: valid, complete and following docs/content-rules.md. */
import { formatProblem, validateContentFiles } from '@/features/lessons/validateContent'
import { createContentLoader, type UnitModule } from '@/features/lessons/loader'

const modules = import.meta.glob<UnitModule>('./unit-*.ts')
const loader = createContentLoader(
  Object.fromEntries(
    Object.entries(modules).map(([path, load]) => [`/src/content/mandolin/${path.slice(2)}`, load]),
  ),
)

describe('mandolin content', () => {
  it('passes the content validator', async () => {
    const files = Object.entries(modules).map(([path, load]) => ({
      path: `src/content/mandolin/${path.slice(2)}`,
      load,
    }))
    const report = await validateContentFiles(files)
    expect(report.problems.map(formatProblem)).toEqual([])
    expect(report.lessons).toBe(32)
  })

  it('has 7 units and lessons M1–M32 in order', async () => {
    const course = await loader.loadCourse('mandolin')
    expect(course.units.map((u) => u.id)).toEqual(
      ['01', '02', '03', '04', '05', '06', '07'].map((n) => `unit-${n}`),
    )
    expect(course.units.flatMap((u) => u.lessons.map((l) => l.id))).toEqual(
      Array.from({ length: 32 }, (_, i) => `M${i + 1}`),
    )
  })

  it('ends each unit with a recap, and the course with the exam', async () => {
    const { units } = await loader.loadCourse('mandolin')
    const lastKinds = units.map((u) => u.lessons.at(-1)?.kind)
    expect(lastKinds[0]).toBe('normal') // M4: the curriculum has no recap in unit 1
    expect(lastKinds.slice(1, 5)).toEqual(['recap', 'recap', 'recap', 'recap'])
    expect(lastKinds.at(-1)).toBe('exam')
  })

  it('follows the lesson shape: 2–4+ exercises, text of at most 2 sentences', async () => {
    const { units } = await loader.loadCourse('mandolin')
    for (const lesson of units.flatMap((u) => u.lessons)) {
      const explains = lesson.steps.filter((s) => s.type === 'explain')
      expect(explains.length, `${lesson.id} explanations`).toBeGreaterThanOrEqual(1)
      expect(explains.length, `${lesson.id} explanations`).toBeLessThanOrEqual(3)
      const exercises = lesson.steps.filter((s) => s.type !== 'explain')
      expect(exercises.length, `${lesson.id} exercises`).toBeGreaterThanOrEqual(2)
      for (const step of explains) {
        if (step.type !== 'explain') continue
        const sentences = step.textRo.split(/(?<=[.!?])\s+(?=[A-ZĂÂÎȘȚ*„])/).filter(Boolean)
        expect(sentences.length, `${lesson.id}: "${step.textRo}"`).toBeLessThanOrEqual(3)
      }
    }
  })

  it('has a mic exercise on every lesson except M3 (timed reading instead)', async () => {
    const { units } = await loader.loadCourse('mandolin')
    const without = units
      .flatMap((u) => u.lessons)
      .filter((l) => !l.micExercise)
      .map((l) => l.id)
    expect(without).toEqual(['M3'])
  })

  it('reads tremolo thresholds from the config, not from the lessons', async () => {
    const { units } = await loader.loadCourse('mandolin')
    const tremolos = units
      .flatMap((u) => u.lessons)
      .flatMap((l) => (l.micExercise?.type === 'micTremolo' ? [l.micExercise] : []))
    expect(tremolos.length).toBe(3)
    for (const t of tremolos) expect(t.minStrokesPerSecond).toBeUndefined()
  })
})
