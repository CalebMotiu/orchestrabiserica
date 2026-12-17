import { fixtureUnits } from '@/test/courseFixtures'
import { validateCourse, type Course } from '../schema'
import {
  buildLessonMap,
  findNextLesson,
  lessonNumber,
  nodeOffset,
  type LessonStanding,
} from './lessonMap'

const guitar: Course = validateCourse({ instrument: 'guitar', units: fixtureUnits('guitar') })
const allLessons = guitar.units.flatMap((u) => u.lessons)

function standings(entries: Record<string, LessonStanding>) {
  return (id: string) => entries[id]
}
const done = (bestStars: LessonStanding['bestStars']): LessonStanding => ({
  bestStars,
  completed: true,
})

describe('lesson map model', () => {
  it('numbers lessons from their id', () => {
    expect(lessonNumber('M12')).toBe(12)
    expect(lessonNumber('C45')).toBe(45)
    expect(lessonNumber('MA3')).toBe(3)
  })

  describe('next lesson', () => {
    it('is the first lesson on a fresh start', () => {
      expect(findNextLesson(allLessons, standings({}))).toBe('C1')
    })

    it('is the first lesson never finished, even after lower-star ones', () => {
      expect(findNextLesson(allLessons, standings({ C1: done(3), C2: done(1) }))).toBe('C3')
    })

    it('suggests a skipped earlier lesson first', () => {
      // C1 was skipped: it is still the one to suggest.
      expect(findNextLesson(allLessons, standings({ C2: done(3), C3: done(3) }))).toBe('C1')
    })

    it('a started but unfinished lesson (0 stars, not completed) is still next', () => {
      expect(
        findNextLesson(allLessons, standings({ C1: { bestStars: 0, completed: false } })),
      ).toBe('C1')
    })

    it('once all are finished, is the first one below 3 stars', () => {
      const all = Object.fromEntries(allLessons.map((l) => [l.id, done(3)]))
      expect(findNextLesson(allLessons, standings({ ...all, C7: done(2) }))).toBe('C7')
      expect(findNextLesson(allLessons, standings(all))).toBeUndefined()
    })
  })

  it('builds units with stats and node states', () => {
    const map = buildLessonMap(guitar, standings({ C1: done(3), C2: done(2) }))
    expect(map.units).toHaveLength(9)
    expect(map.units.flatMap((u) => u.nodes)).toHaveLength(45)
    expect(map.nextLessonId).toBe('C3')

    const [first] = map.units
    expect(first?.number).toBe(1)
    expect(first?.isLast).toBe(false)
    expect(first?.stars).toBe(5)
    expect(first?.maxStars).toBe(15)
    expect(first?.nodes.map((n) => n.status)).toEqual(['done', 'done', 'next', 'todo', 'todo'])
    expect(first?.nodes.map((n) => n.stars)).toEqual([3, 2, 0, 0, 0])
    expect(map.units.at(-1)?.isLast).toBe(true)
    expect(map.units.at(-1)?.nodes.at(-1)?.lesson.kind).toBe('exam')
  })

  it('winds the path left and right within -1 … 1', () => {
    const offsets = Array.from({ length: 7 }, (_, i) => nodeOffset(i))
    expect(offsets).toEqual([0, -0.87, -0.87, 0, 0.87, 0.87, 0])
    expect(Object.is(nodeOffset(0), -0)).toBe(false)
  })
})
