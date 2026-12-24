import 'fake-indexeddb/auto'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { lessonSchema, type Lesson } from '../schema'
import { loadReviews, type ReviewSources } from './loadReviews'

const lesson = (id: string): Lesson =>
  lessonSchema.parse({
    id,
    titleRo: id,
    summaryRo: id,
    steps: [
      { type: 'explain', textRo: 'x' },
      {
        type: 'multipleChoice',
        promptRo: `Întrebare ${id}`,
        answers: [{ textRo: 'a' }, { textRo: 'b' }],
        correct: 0,
      },
    ],
  })

const units = [{ lessons: [lesson('M1'), lesson('M2'), lesson('M3')] }]
const sources = (overrides: Partial<ReviewSources> = {}): ReviewSources => ({
  history: (prefix) => repo.listCourseExerciseResults(prefix, db),
  now: () => 10_000,
  random: () => 0,
  ...overrides,
})

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('loadReviews', () => {
  it('picks from earlier lessons of the same course', async () => {
    const picked = await loadReviews('mandolin', units[0]!.lessons[2]!, units, sources())
    expect(picked).toHaveLength(1)
    expect(['M1-2', 'M2-2']).toContain(picked[0]?.exerciseId)
  })

  it('reads the course history: the last review is not repeated', async () => {
    await repo.addExerciseResult(
      { lessonId: 'M1', exerciseId: 'M1-2', stars: 0, accuracy: 0, createdAt: 5000, review: true },
      db,
    )
    // Another course's results do not count.
    await repo.addExerciseResult(
      { lessonId: 'MA1', exerciseId: 'M2-2', stars: 0, accuracy: 0, createdAt: 6000, review: true },
      db,
    )
    expect(await repo.listCourseExerciseResults('M', db)).toHaveLength(1)
    for (const random of [0, 0.5, 0.99]) {
      const picked = await loadReviews(
        'mandolin',
        units[0]!.lessons[2]!,
        units,
        sources({ random: () => random }),
      )
      expect(picked.map((p) => p.exerciseId)).toEqual(['M2-2'])
    }
  })

  it('the first lesson gets none; a broken database still gives reviews', async () => {
    expect(await loadReviews('mandolin', units[0]!.lessons[0]!, units, sources())).toEqual([])
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const picked = await loadReviews(
      'mandolin',
      units[0]!.lessons[1]!,
      units,
      sources({ history: () => Promise.reject(new Error('blocked')) }),
    )
    expect(picked.map((p) => p.exerciseId)).toEqual(['M1-2'])
  })
})
