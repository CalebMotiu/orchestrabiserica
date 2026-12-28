import { lessonSchema, type Lesson } from '../schema'
import {
  currentItem,
  resolveVariant,
  scoreSession,
  sessionProgress,
  sessionReducer,
  startSession,
  type SessionAction,
  type SessionState,
  type StepOutcome,
} from './session'

const quiz = (id?: string) => ({
  type: 'multipleChoice' as const,
  ...(id ? { id } : {}),
  promptRo: 'Ce notă?',
  answers: [{ textRo: 'Do' }, { textRo: 'Re' }],
  correct: 0,
})

const LESSON: Lesson = lessonSchema.parse({
  id: 'M11',
  titleRo: 'Coarda La',
  summaryRo: 'La, Si, Do, Re',
  steps: [
    { type: 'explain', textRo: 'Patru note.' },
    quiz('m11-a'),
    quiz(),
    { type: 'fretboardTap', promptRo: 'Unde e Re?', target: { kind: 'note', note: 'D5' } },
  ],
  micExercise: {
    type: 'micNotes',
    promptRo: 'Cântă',
    events: 'A4 B4 C5 D5',
    timeSig: '4/4',
    bpm: 60,
  },
})

const right: StepOutcome = { correct: true }
const wrong: StepOutcome = { correct: false }
const answer = (outcome: StepOutcome): SessionAction => ({ type: 'answer', outcome })
const next: SessionAction = { type: 'continue' }

function run(state: SessionState, ...actions: SessionAction[]) {
  return actions.reduce(sessionReducer, state)
}

/** The step types still to play, in order. */
const remaining = (s: SessionState) =>
  s.queue.slice(s.position).map((i) => `${i.step.type}${i.retry ? '*' : ''}`)

describe('lesson session', () => {
  it('queues the steps, then the mic exercise', () => {
    const s = startSession(LESSON)
    expect(remaining(s)).toEqual([
      'explain',
      'multipleChoice',
      'multipleChoice',
      'fretboardTap',
      'micNotes',
    ])
    expect(currentItem(s)?.stepIndex).toBe(0)
    expect(s.phase).toBe('answering')
  })

  it('continues past an explanation without an answer, but not past a question', () => {
    let s = run(startSession(LESSON), next)
    expect(currentItem(s)?.step.type).toBe('multipleChoice')
    s = run(s, next)
    expect(s.position).toBe(1) // Verifică first
    s = run(s, answer(right))
    expect(s.phase).toBe('feedback')
    expect(s.outcome).toEqual(right)
    s = run(s, answer(wrong)) // a second answer during feedback is ignored
    expect(s.outcome).toEqual(right)
    s = run(s, next)
    expect(s.position).toBe(2)
    expect(s.phase).toBe('answering')
  })

  it('re-queues a wrong interactive answer once, at the end', () => {
    let s = run(startSession(LESSON), next, answer(wrong), next)
    expect(remaining(s)).toEqual(['multipleChoice', 'fretboardTap', 'micNotes', 'multipleChoice*'])
    s = run(s, answer(right), next, answer(right), next, answer(right), next)
    expect(currentItem(s)?.retry).toBe(true)
    // Wrong again on the retry: no third try.
    s = run(s, answer(wrong), next)
    expect(s.done).toBe(true)
    expect(currentItem(s)).toBeUndefined()
  })

  it('never re-queues a mic exercise', () => {
    let s = run(startSession(LESSON), next)
    for (let i = 0; i < 3; i++) s = run(s, answer(right), next)
    s = run(s, answer({ correct: false, stars: 0, accuracy: 0.2 }), next)
    expect(s.done).toBe(true)
  })

  it('scores first attempts only', () => {
    const s = run(
      startSession(LESSON),
      next,
      answer(wrong), // m11-a wrong
      next,
      answer(right),
      next,
      answer({ correct: false, score: 0.5 }), // tap: half right
      next,
      answer({ correct: true, stars: 2, accuracy: 0.8 }), // mic
      next,
      answer(right), // retry of m11-a: right, but does not count
      next,
      answer(right), // retry of the tap (also re-queued: not fully right)
      next,
    )
    expect(s.done).toBe(true)
    const score = scoreSession(LESSON, s)
    expect(score.interactiveAccuracy).toBeCloseTo(0.5) // (0 + 1 + 0.5) / 3
    expect(score.micStars).toBe(2)
    expect(score.micAccuracy).toBe(0.8)
    expect(score.exercises).toEqual([
      { exerciseId: 'm11-a', stars: 0, accuracy: 0 },
      { exerciseId: 'M11-3', stars: 3, accuracy: 1 },
      { exerciseId: 'M11-4', stars: 1, accuracy: 0.5 },
      { exerciseId: 'M11-5', stars: 2, accuracy: 0.8 },
    ])
  })

  it('leaves placeholder (skipped) steps out of the score', () => {
    const skipped: StepOutcome = { correct: true, skipped: true }
    let s = run(startSession(LESSON), next)
    for (let i = 0; i < 4; i++) s = run(s, answer(skipped), next)
    const score = scoreSession(LESSON, s)
    expect(score).toEqual({
      interactiveAccuracy: 1,
      micStars: null,
      micAccuracy: null,
      exercises: [],
    })
  })

  it('reports progress, slowing down when a retry is added', () => {
    let s = startSession(LESSON)
    expect(sessionProgress(s)).toBe(0)
    s = run(s, next)
    expect(sessionProgress(s)).toBeCloseTo(1 / 5)
    s = run(s, answer(wrong))
    expect(sessionProgress(s)).toBeCloseTo(2 / 5)
    s = run(s, next)
    expect(sessionProgress(s)).toBeCloseTo(2 / 6)
  })

  it('a lesson of explanations only scores full accuracy', () => {
    const lesson = lessonSchema.parse({
      id: 'C1',
      titleRo: 'x',
      summaryRo: 'y',
      steps: [{ type: 'explain', textRo: 'a' }],
    })
    const s = run(startSession(lesson), next)
    expect(s.done).toBe(true)
    expect(scoreSession(lesson, s).interactiveAccuracy).toBe(1)
    expect(sessionProgress(s)).toBe(1)
  })

  describe('reviews (E6-10)', () => {
    const review = {
      step: lessonSchema.shape.steps.parse([quiz('m3-old')])[0] as Lesson['steps'][number],
      lessonId: 'M3',
      exerciseId: 'm3-old',
    }

    it('come after the lesson steps and before the mic exercise', () => {
      const s = startSession(LESSON, [review])
      expect(s.queue.map((i) => [i.step.type, i.stepIndex, i.review?.lessonId])).toEqual([
        ['explain', 0, undefined],
        ['multipleChoice', 1, undefined],
        ['multipleChoice', 2, undefined],
        ['fretboardTap', 3, undefined],
        ['multipleChoice', 5, 'M3'],
        ['micNotes', 4, undefined],
      ])
    })

    it('are saved under their own lesson and do not change the lesson accuracy', () => {
      let s = run(startSession(LESSON, [review]), next)
      for (let i = 0; i < 3; i++) s = run(s, answer(right), next)
      // The review, wrong: asked again at the end like any exercise.
      s = run(s, answer(wrong), next)
      s = run(s, answer({ correct: true, stars: 3, accuracy: 1 }), next)
      expect(currentItem(s)?.review?.exerciseId).toBe('m3-old')
      expect(currentItem(s)?.retry).toBe(true)
      s = run(s, answer(right), next)
      expect(s.done).toBe(true)
      const score = scoreSession(LESSON, s)
      expect(score.interactiveAccuracy).toBe(1)
      expect(score.exercises).toEqual([
        { exerciseId: 'm11-a', stars: 3, accuracy: 1 },
        { exerciseId: 'M11-3', stars: 3, accuracy: 1 },
        { exerciseId: 'M11-4', stars: 3, accuracy: 1 },
        { exerciseId: 'm3-old', lessonId: 'M3', review: true, stars: 0, accuracy: 0 },
        { exerciseId: 'M11-5', stars: 3, accuracy: 1 },
      ])
    })
  })
})

describe('lesson variants (E9)', () => {
  const mic = (bpm: number) => ({
    type: 'micNotes' as const,
    promptRo: 'Cântă',
    events: 'A4 B4 C5 D5',
    timeSig: '4/4',
    bpm,
  })
  const VARIANT_LESSON: Lesson = lessonSchema.parse({
    id: 'M11',
    titleRo: 'Coarda La',
    summaryRo: 'La, Si, Do, Re',
    steps: [{ type: 'explain', textRo: 'Patru note.' }],
    micExercise: mic(70),
    variants: [
      { steps: [quiz('key-g')], micExercise: mic(60) },
      { steps: [quiz('key-d')], micExercise: mic(80) },
    ],
  })

  it('appends the picked variant after the lesson steps and swaps its mic exercise', () => {
    const first = resolveVariant(VARIANT_LESSON, () => 0)
    const second = resolveVariant(VARIANT_LESSON, () => 0.99)
    expect(first.steps).toHaveLength(2)
    expect(first.steps.at(-1)).toMatchObject({ id: 'key-g' })
    expect(second.steps.at(-1)).toMatchObject({ id: 'key-d' })
    expect(second.micExercise).toMatchObject({ bpm: 80 })
    expect(first.variants).toBeUndefined()
  })

  it('leaves a lesson without variants untouched and starts a session from the pick', () => {
    expect(resolveVariant(LESSON)).toBe(LESSON)
    const state = startSession(VARIANT_LESSON, [], () => 0.99)
    expect(state.queue.map((i) => i.step.type)).toContain('multipleChoice')
    expect(state.queue.at(-1)?.step).toMatchObject({ type: 'micNotes', bpm: 80 })
  })

  it('refuses variants with different numbers of steps', () => {
    const bad = lessonSchema.safeParse({
      id: 'M11',
      titleRo: 'Coarda La',
      summaryRo: 'La',
      steps: [{ type: 'explain', textRo: 'Patru note.' }],
      variants: [{ steps: [quiz()] }, { steps: [] }],
    })
    expect(bad.success).toBe(false)
  })
})
