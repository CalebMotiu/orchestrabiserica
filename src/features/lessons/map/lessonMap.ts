/**
 * E6-02 — Lesson map model. Pure: turns a course and the kid's progress into
 * what the map draws (unit banners, nodes, the "next" lesson, the winding path).
 */
import type { Stars } from '@/db/db'
import { LESSON_ID_RE, type Course, type Lesson, type Unit } from '../schema'

/** done = finished at least once; next = the one to play now; todo = not played yet. */
export type NodeStatus = 'done' | 'next' | 'todo'

/** What the map needs to know about one lesson's progress. */
export interface LessonStanding {
  bestStars: Stars
  completed: boolean
}

export type StandingOf = (lessonId: string) => LessonStanding | undefined

export interface MapNode {
  lesson: Lesson
  /** 12 for 'M12'. */
  number: number
  stars: Stars
  status: NodeStatus
  /** Horizontal place on the winding path, -1 (left) … 1 (right). */
  offset: number
}

export interface MapUnit {
  unit: Unit
  /** 1-based. */
  number: number
  isLast: boolean
  nodes: MapNode[]
  stars: number
  maxStars: number
}

export interface LessonMapModel {
  units: MapUnit[]
  nextLessonId: string | undefined
}

/** 'M12' → 12. */
export function lessonNumber(lessonId: string): number {
  return Number(LESSON_ID_RE.exec(lessonId)?.[2] ?? 0)
}

/**
 * The lesson to suggest: the first one never finished. Once every lesson is
 * finished, the first one still below 3 stars. Undefined when all have 3 stars.
 * (The design marks the first unplayed lesson, not an earlier 2-star one.)
 */
export function findNextLesson(
  lessons: readonly Lesson[],
  standingOf: StandingOf,
): string | undefined {
  const unfinished = lessons.find((l) => !standingOf(l.id)?.completed)
  if (unfinished) return unfinished.id
  return lessons.find((l) => (standingOf(l.id)?.bestStars ?? 0) < 3)?.id
}

/**
 * Winding path: centre, left, left, centre, right, right, … A period of six nodes,
 * so even a 4–5 lesson unit swings both ways, as in the design.
 */
export function nodeOffset(indexInUnit: number): number {
  const value = -Math.sin((indexInUnit * Math.PI) / 3)
  return Math.round(value * 100) / 100 + 0 // + 0 turns -0 into 0
}

export function buildLessonMap(course: Course, standingOf: StandingOf): LessonMapModel {
  const all = course.units.flatMap((u) => u.lessons)
  const nextLessonId = findNextLesson(all, standingOf)
  const units = course.units.map((unit, u): MapUnit => {
    const nodes = unit.lessons.map((lesson, i): MapNode => {
      const standing = standingOf(lesson.id)
      const status: NodeStatus =
        lesson.id === nextLessonId ? 'next' : standing?.completed ? 'done' : 'todo'
      return {
        lesson,
        number: lessonNumber(lesson.id),
        stars: standing?.bestStars ?? 0,
        status,
        offset: nodeOffset(i),
      }
    })
    return {
      unit,
      number: u + 1,
      isLast: u === course.units.length - 1,
      nodes,
      stars: nodes.reduce((sum, n) => sum + n.stars, 0),
      maxStars: nodes.length * 3,
    }
  })
  return { units, nextLessonId }
}
