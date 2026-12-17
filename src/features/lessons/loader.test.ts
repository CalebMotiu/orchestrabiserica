import { cloneSample, SAMPLE_UNIT } from '@/test/lessonFixtures'
import { contentLoader, createContentLoader, type UnitImporters } from './loader'
import { ContentError, type UnitInput } from './schema'

function unit(id: string, lessonIds: string[]): UnitInput {
  return {
    id,
    titleRo: `Unitatea ${id}`,
    lessons: lessonIds.map((lessonId) => ({
      id: lessonId,
      titleRo: lessonId,
      summaryRo: lessonId,
      steps: [{ type: 'explain', textRo: lessonId }],
    })),
  }
}

/** Importers that count how often each unit is fetched. */
function importers(files: Record<string, unknown>) {
  const calls: Record<string, number> = {}
  const map: UnitImporters = {}
  for (const [path, content] of Object.entries(files)) {
    map[path] = vi.fn(() => {
      calls[path] = (calls[path] ?? 0) + 1
      return Promise.resolve({ default: content })
    })
  }
  return { map, calls }
}

const FILES = {
  // Out of order on purpose: units are sorted by file name.
  '/src/content/mandolin/unit-02.ts': unit('unit-02', ['M3', 'M4']),
  '/src/content/mandolin/unit-01.ts': unit('unit-01', ['M1', 'M2']),
  '/src/content/mandolin/unit-03.ts': SAMPLE_UNIT,
  '/src/content/guitar/unit-01.ts': unit('unit-01', ['C1']),
  '/src/content/mandolin/notes.ts': 'ignored',
}

describe('content loader', () => {
  it('lists units per instrument in order without loading them', () => {
    const { map, calls } = importers(FILES)
    const loader = createContentLoader(map)
    expect(loader.unitIds('mandolin')).toEqual(['unit-01', 'unit-02', 'unit-03'])
    expect(loader.unitIds('guitar')).toEqual(['unit-01'])
    expect(loader.unitIds('piano')).toEqual([])
    expect(calls).toEqual({})
  })

  it('loads one unit lazily, validated, and caches it', async () => {
    const { map, calls } = importers(FILES)
    const loader = createContentLoader(map)
    const first = await loader.loadUnit('mandolin', 'unit-03')
    expect(first.lessons[0]?.steps).toHaveLength(17)
    expect(await loader.loadUnit('mandolin', 'unit-03')).toBe(first)
    expect(calls).toEqual({ '/src/content/mandolin/unit-03.ts': 1 })
    await expect(loader.loadUnit('mandolin', 'unit-09')).rejects.toThrow('No unit unit-09')
  })

  it('loads a lesson only as far as needed, with the next lesson id', async () => {
    const { map, calls } = importers(FILES)
    const loader = createContentLoader(map)

    const m1 = await loader.loadLesson('mandolin', 'M1')
    expect(m1?.lesson.titleRo).toBe('M1')
    expect(m1?.nextLessonId).toBe('M2')
    expect(Object.keys(calls)).toEqual(['/src/content/mandolin/unit-01.ts'])

    // Last lesson of a unit: the next one is the first of the following unit.
    expect((await loader.loadLesson('mandolin', 'M2'))?.nextLessonId).toBe('M3')
    expect((await loader.loadLesson('mandolin', 'M12'))?.nextLessonId).toBeUndefined()
    expect((await loader.loadLesson('mandolin', 'M11'))?.unit.id).toBe('unit-03')
    expect(await loader.loadLesson('mandolin', 'M99')).toBeUndefined()
  })

  it('loads a whole course', async () => {
    const loader = createContentLoader(importers(FILES).map)
    const course = await loader.loadCourse('mandolin')
    expect(course.units.map((u) => u.id)).toEqual(['unit-01', 'unit-02', 'unit-03'])
    expect((await loader.loadCourse('guitar')).units).toHaveLength(1)
  })

  it('fails with a readable error naming the file', async () => {
    const broken = cloneSample(SAMPLE_UNIT)
    ;(broken.lessons[0]?.steps[6] as Record<string, unknown>).target = { kind: 'note', note: 'H4' }
    const loader = createContentLoader(
      importers({ '/src/content/mandolin/unit-03.ts': broken }).map,
    )
    const error = await loader.loadUnit('mandolin', 'unit-03').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ContentError)
    expect((error as Error).message).toBe(
      'Invalid lesson content in src/content/mandolin/unit-03.ts:\n' +
        '  • M11 › step 7 (fretboardTap) › target › note: Invalid pitch: "H4"',
    )
  })

  it('requires the unit id to match its file name', async () => {
    const loader = createContentLoader(
      importers({ '/src/content/mandolin/unit-04.ts': unit('unit-01', ['M1']) }).map,
    )
    await expect(loader.loadUnit('mandolin', 'unit-04')).rejects.toThrow(
      'must match the file name "unit-04"',
    )
  })

  it('checks lesson ids across the course', async () => {
    const loader = createContentLoader(
      importers({
        '/src/content/mandolin/unit-01.ts': unit('unit-01', ['M1', 'M2']),
        '/src/content/mandolin/unit-02.ts': unit('unit-02', ['M2', 'C3']),
      }).map,
    )
    const error = (await loader.loadCourse('mandolin').catch((e: unknown) => e)) as ContentError
    expect(error.problems).toEqual([
      'unit-02 › M2 › id: duplicate lesson id M2',
      'unit-02 › C3 › id: C3 does not start with "M" (mandolin)',
    ])
  })

  it('retries a unit whose import failed', async () => {
    let attempt = 0
    const loader = createContentLoader({
      '/src/content/mandolin/unit-01.ts': () =>
        ++attempt === 1
          ? Promise.reject(new Error('offline'))
          : Promise.resolve({ default: unit('unit-01', ['M1']) }),
    })
    await expect(loader.loadUnit('mandolin', 'unit-01')).rejects.toThrow('offline')
    expect((await loader.loadUnit('mandolin', 'unit-01')).id).toBe('unit-01')
  })

  it('every real content file validates', async () => {
    for (const instrument of ['mandolin', 'guitar'] as const) {
      await expect(contentLoader.loadCourse(instrument)).resolves.toBeDefined()
    }
  })
})
