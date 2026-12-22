import { describe, expect, it } from 'vitest'
import type { Stars } from '@/db/db'
import { lessonSchema, type Lesson, type LessonInput } from '../schema'
import {
  exerciseIdOf,
  lastReviewIds,
  pickReviews,
  reviewCandidates,
  reviewCount,
  reviewWeight,
  type ReviewCandidate,
  type ReviewHistoryRow,
} from './review'

const question = (n: number) => ({
  type: 'multipleChoice' as const,
  promptRo: `Întrebarea ${n}`,
  answers: [{ textRo: 'Da' }, { textRo: 'Nu' }],
  correct: 0,
})

const lesson = (id: string, extra: Partial<LessonInput> = {}): Lesson =>
  lessonSchema.parse({
    id,
    titleRo: id,
    summaryRo: id,
    steps: [{ type: 'explain', textRo: 'Text' }, question(1), question(2)],
    micExercise: { type: 'micNotes', promptRo: 'Cântă', events: 'A4:w', timeSig: '4/4', bpm: 60 },
    ...extra,
  })

const DAY = 24 * 60 * 60 * 1000
const NOW = 100 * DAY

const candidate = (exerciseId: string, preferred = false): ReviewCandidate => ({
  exerciseId,
  lessonId: exerciseId.split('-')[0] ?? 'M1',
  preferred,
  step: lessonSchema.shape.steps.parse([question(1)])[0] as ReviewCandidate['step'],
})

const row = (
  exerciseId: string,
  stars: Stars,
  daysAgo: number,
  review?: boolean,
): ReviewHistoryRow => ({ exerciseId, stars, createdAt: NOW - daysAgo * DAY, review })

/** A random source that walks through the given values. */
const sequence = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length] ?? 0
}

describe('reviewCandidates', () => {
  const course = [lesson('M1'), lesson('M2'), lesson('M3'), lesson('M4')]

  it('takes the interactive exercises of the earlier lessons, never explanations or mic', () => {
    const ids = reviewCandidates(course, course[2] as Lesson).map((c) => c.exerciseId)
    expect(ids).toEqual(['M1-2', 'M1-3', 'M2-2', 'M2-3'])
  })

  it('a mic step inside the steps is left out too', () => {
    const withMic = lesson('M1', {
      steps: [
        question(1),
        { type: 'micNotes', promptRo: 'x', events: 'A4:w', timeSig: '4/4', bpm: 60 },
      ],
    })
    const ids = reviewCandidates([withMic, lesson('M2')], lesson('M2')).map((c) => c.exerciseId)
    expect(ids).toEqual(['M1-1'])
  })

  it('the first lesson has nothing to review', () => {
    expect(reviewCandidates(course, course[0] as Lesson)).toEqual([])
  })

  it('marks the reviewFrom lessons as preferred, and keeps step ids', () => {
    const named = lesson('M2', { steps: [{ ...question(1), id: 'm2-tuning' }] })
    const current = lesson('M3', { reviewFrom: ['M2'] })
    const found = reviewCandidates([lesson('M1'), named, current], current)
    expect(found.map((c) => [c.exerciseId, c.preferred])).toEqual([
      ['M1-2', false],
      ['M1-3', false],
      ['m2-tuning', true],
    ])
    expect(reviewCount(current)).toBe(2)
    expect(reviewCount(lesson('M1'))).toBe(1)
  })

  it('uses the same exercise ids as the lesson results', () => {
    expect(exerciseIdOf('C7', question(1) as never, 2)).toBe('C7-3')
  })
})

describe('reviewWeight', () => {
  it('favours fewer stars and older results', () => {
    const c = candidate('M1-2')
    const weak = reviewWeight(c, row('M1-2', 1, 1), NOW)
    const strong = reviewWeight(c, row('M1-2', 3, 1), NOW)
    const strongButOld = reviewWeight(c, row('M1-2', 3, 20), NOW)
    expect(weak).toBeGreaterThan(strongButOld)
    expect(strongButOld).toBeGreaterThan(strong)
  })

  it('an exercise never played sits between, and reviewFrom doubles the weight', () => {
    const never = reviewWeight(candidate('M1-2'), undefined, NOW)
    expect(never).toBeGreaterThan(reviewWeight(candidate('M1-2'), row('M1-2', 3, 0), NOW))
    expect(never).toBeLessThan(reviewWeight(candidate('M1-2'), row('M1-2', 0, 0), NOW))
    expect(reviewWeight(candidate('M1-2', true), undefined, NOW)).toBe(2 * never)
  })
})

describe('pickReviews', () => {
  const candidates = ['M1-2', 'M1-3', 'M2-2', 'M2-3'].map((id) => candidate(id))

  it('is pure: the same inputs give the same reviews', () => {
    const options = { candidates, history: [], count: 2, now: NOW }
    const a = pickReviews({ ...options, random: sequence(0.3, 0.7) })
    const b = pickReviews({ ...options, random: sequence(0.3, 0.7) })
    expect(a).toEqual(b)
    expect(a).toHaveLength(2)
  })

  it('never picks one exercise twice in a session', () => {
    const picked = pickReviews({ candidates, history: [], count: 4, now: NOW, random: () => 0 })
    expect(new Set(picked.map((p) => p.exerciseId)).size).toBe(4)
    expect(pickReviews({ candidates, history: [], count: 9, now: NOW })).toHaveLength(4)
  })

  it('favours the exercise with fewer stars', () => {
    const history = [row('M1-2', 3, 0), row('M1-3', 3, 0), row('M2-2', 0, 0), row('M2-3', 3, 0)]
    let weakFirst = 0
    for (let i = 0; i < 200; i++) {
      const [first] = pickReviews({
        candidates,
        history,
        count: 1,
        now: NOW,
        random: () => (i + 0.5) / 200,
      })
      if (first?.exerciseId === 'M2-2') weakFirst++
    }
    // Weights 1, 1, 10, 1: about three quarters of the draws.
    expect(weakFirst / 200).toBeGreaterThan(0.7)
  })

  it('judges an exercise by its latest result', () => {
    const history = [
      row('M2-2', 0, 10),
      row('M2-2', 3, 1),
      ...['M1-2', 'M1-3', 'M2-3'].map((id) => row(id, 1, 1)),
    ]
    const picks = Array.from({ length: 100 }, (_, i) =>
      pickReviews({ candidates, history, count: 1, now: NOW, random: () => (i + 0.5) / 100 }),
    )
    const share = picks.filter(([p]) => p?.exerciseId === 'M2-2').length / 100
    expect(share).toBeLessThan(0.15)
  })

  it('never repeats the previous review session', () => {
    const history = [
      row('M1-2', 0, 5, true),
      row('M1-3', 0, 2, true),
      row('M2-2', 0, 2, true),
      row('M2-3', 3, 2),
    ]
    expect([...lastReviewIds(history)].sort()).toEqual(['M1-3', 'M2-2'])
    for (let i = 0; i < 50; i++) {
      const picked = pickReviews({
        candidates,
        history,
        count: 2,
        now: NOW,
        random: () => i / 50,
      })
      expect(picked.map((p) => p.exerciseId).sort()).toEqual(['M1-2', 'M2-3'])
    }
  })

  it('gives fewer (or none) when only the last reviews are left', () => {
    const two = candidates.slice(0, 2)
    const history = [row('M1-2', 0, 1, true), row('M1-3', 0, 1, true)]
    expect(pickReviews({ candidates: two, history, count: 2, now: NOW })).toEqual([])
  })

  it('returns the step with its source lesson and id', () => {
    const [picked] = pickReviews({
      candidates: candidates.slice(2, 3),
      history: [],
      count: 1,
      now: NOW,
    })
    expect(picked).toMatchObject({ lessonId: 'M2', exerciseId: 'M2-2' })
    expect(picked?.step.type).toBe('multipleChoice')
  })
})
