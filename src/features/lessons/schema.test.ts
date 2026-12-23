import { parseChordSymbol } from '@/core/chords'
import { parse } from '@/core/pitch'
import { TIME_SIGNATURES, dur, type MusicEvent } from '@/core/rhythm'
import { cloneSample, SAMPLE_LESSON, SAMPLE_UNIT } from '@/test/lessonFixtures'
import {
  ContentError,
  STEP_TYPES,
  describePath,
  lessonSchema,
  validateCourse,
  validateUnit,
  type Lesson,
  type LessonInput,
  type StepOf,
  type StepType,
} from './schema'

/** Expects validation to fail and returns the readable problem lines. */
function problemsOf(run: () => unknown): string[] {
  try {
    run()
  } catch (error) {
    expect(error).toBeInstanceOf(ContentError)
    return [...(error as ContentError).problems]
  }
  throw new Error('expected a ContentError')
}

function unitWith(edit: (lesson: LessonInput & Record<string, unknown>) => void) {
  const unit = cloneSample(SAMPLE_UNIT)
  edit(unit.lessons[0] as LessonInput & Record<string, unknown>)
  return unit
}

/** The sample lesson's steps, for editing: steps[i] as a loose record. */
const stepAt = (lesson: LessonInput, i: number) => lesson.steps[i] as Record<string, unknown>

describe('lesson schema', () => {
  it('validates a sample lesson that uses every step type', () => {
    const unit = validateUnit(SAMPLE_UNIT)
    const lesson = unit.lessons[0] as Lesson
    const used = new Set<string>([
      ...lesson.steps.map((s) => s.type),
      ...(lesson.micExercise ? [lesson.micExercise.type] : []),
    ])
    expect([...used].sort()).toEqual([...STEP_TYPES].sort())
    expect(STEP_TYPES).toHaveLength(11)
  })

  it('turns the compact spellings into E3 types', () => {
    const lesson = lessonSchema.parse(SAMPLE_LESSON)
    const mic = lesson.micExercise as StepOf<'micNotes'>
    expect(mic.events[0]).toEqual<MusicEvent>({
      kind: 'note',
      pitches: [parse('A4')],
      duration: dur('q'),
    })
    expect(mic.events.at(-1)?.duration).toEqual(dur('h'))
    expect(mic.timeSig).toEqual(TIME_SIGNATURES['4/4'])
    expect(mic.key).toEqual({ tonic: { step: 'C', alter: 0 }, mode: 'major' })

    const tap = lesson.steps[6] as StepOf<'fretboardTap'>
    expect(tap.target).toEqual({ kind: 'note', note: parse('D5') })
    expect(tap.showStaff).toBe(true)

    const chords = lesson.steps[16] as StepOf<'micChords'>
    expect(chords.measures[0]).toEqual(parseChordSymbol('G'))
    expect(chords.technique).toBe('strum')
    expect(chords.strum?.value).toEqual(dur('q'))
  })

  it('fills defaults', () => {
    const unit = validateUnit(SAMPLE_UNIT)
    const explain = unit.lessons[0]?.steps[0] as StepOf<'explain'>
    expect(explain.animate?.bpm).toBe(60)
    const rhythm = unit.lessons[0]?.steps[10] as StepOf<'rhythmTap'>
    expect(rhythm.countInMeasures).toBe(1)
    const minimal = lessonSchema.parse({
      id: 'C1',
      titleRo: 'x',
      summaryRo: 'y',
      steps: [{ type: 'explain', textRo: 'z' }],
    })
    expect(minimal.kind).toBe('normal')
    const choice = unit.lessons[0]?.steps.find(
      (st) => st.type === 'multipleChoice' && st.promptRo === 'Ce ai auzit?',
    ) as StepOf<'multipleChoice'>
    expect(choice.answers).toEqual([
      { note: parse('B4'), show: 'name' },
      { note: parse('A4'), show: 'name' },
    ])
  })

  describe('readable errors', () => {
    it('names the lesson, step and field of a bad note', () => {
      const unit = unitWith((l) => {
        stepAt(l, 6).target = { kind: 'note', note: 'H4' }
      })
      expect(problemsOf(() => validateUnit(unit, 'unit-03.ts'))).toEqual([
        'M11 › step 7 (fretboardTap) › target › note: Invalid pitch: "H4"',
      ])
      expect(() => validateUnit(unit, 'unit-03.ts')).toThrow(
        /^Invalid lesson content in unit-03.ts:/,
      )
    })

    it('reports a bad event token, duration, chord and key', () => {
      const unit = unitWith((l) => {
        stepAt(l, 10).events = 'A4:q A4:x'
        stepAt(l, 13).task = { mode: 'degrees', key: 'Q', chords: ['C', 'Xm'] }
        ;(l.micExercise as Record<string, unknown>).timeSig = '5/4'
      })
      const problems = problemsOf(() => validateUnit(unit))
      expect(problems).toContain(
        'M11 › step 11 (rhythmTap) › events: Invalid event "A4:x": Invalid duration: "x"',
      )
      expect(problems).toContain('M11 › step 14 (build) › task › key: Invalid key: "Q"')
      expect(problems).toContain(
        'M11 › step 14 (build) › task › chords › [1]: Invalid chord symbol: "Xm"',
      )
      expect(problems.some((p) => p.startsWith('M11 › micExercise (micNotes) › timeSig:'))).toBe(
        true,
      )
    })

    it('rejects an unknown step type', () => {
      const unit = unitWith((l) => {
        l.steps[0] = { type: 'dance' } as never
      })
      const [problem] = problemsOf(() => validateUnit(unit))
      expect(problem).toMatch(/^M11 › step 1 \(dance\) › type: /)
    })

    it('rejects a mic step type that is not a mic exercise', () => {
      const unit = unitWith((l) => {
        l.micExercise = { type: 'explain', textRo: 'x' } as never
      })
      expect(problemsOf(() => validateUnit(unit))[0]).toMatch(/^M11 › micExercise \(explain\)/)
    })

    it('checks the correct answer index', () => {
      const unit = unitWith((l) => {
        stepAt(l, 3).correct = 3
      })
      expect(problemsOf(() => validateUnit(unit))).toEqual([
        'M11 › step 4 (multipleChoice) › correct: correct is 3 but there are only 3 answers',
      ])
    })

    it('checks that a strum pattern fills one measure', () => {
      const unit = unitWith((l) => {
        stepAt(l, 16).strum = { value: 'q', pattern: ['down', 'up', 'down'] }
      })
      expect(problemsOf(() => validateUnit(unit))).toEqual([
        'M11 › step 17 (micChords) › strum › pattern: the pattern does not fill one 4/4 measure',
      ])
      const noPattern = unitWith((l) => {
        delete stepAt(l, 16).strum
      })
      expect(problemsOf(() => validateUnit(noPattern))[0]).toContain('needs a pattern')
    })

    it('rejects unknown fields, empty text and bad ids', () => {
      const unit = unitWith((l) => {
        l.id = 'm11'
        l.titleRo = '  '
        stepAt(l, 0).colour = 'red'
      })
      const problems = problemsOf(() => validateUnit(unit))
      expect(problems).toHaveLength(3)
      expect(problems).toContain('m11 › id: lesson id must look like M1 or C14')
      expect(problems.some((p) => p.startsWith('m11 › titleRo:'))).toBe(true)
      expect(
        problems.some((p) => p.startsWith('m11 › step 1 (explain):') && p.includes('colour')),
      ).toBe(true)
    })

    it('lists every problem, not just the first', () => {
      const unit = cloneSample(SAMPLE_UNIT) as Record<string, unknown>
      unit.id = 'three'
      unit.lessons = []
      expect(problemsOf(() => validateUnit(unit))).toHaveLength(2)
    })
  })

  describe('course rules', () => {
    it('accepts lessons with the instrument prefix', () => {
      const course = validateCourse({ instrument: 'mandolin', units: [SAMPLE_UNIT] })
      expect(course.units[0]?.lessons.map((l) => l.id)).toEqual(['M11', 'M12'])
    })

    it('rejects a wrong prefix and duplicate ids', () => {
      const problems = problemsOf(() =>
        validateCourse({ instrument: 'guitar', units: [SAMPLE_UNIT, SAMPLE_UNIT] }),
      )
      expect(problems).toContain('unit-03 › M11 › id: M11 does not start with "C" (guitar)')
      expect(problems).toContain('unit-03 › M12 › id: duplicate lesson id M12')
    })

    it('needs the dots of a fretboard-tap chord where the instrument has no shape', () => {
      const tapChord = (positions?: { string: number; fret: number }[]) => ({
        instrument: 'mandolin',
        units: [
          {
            id: 'unit-01',
            titleRo: 'x',
            lessons: [
              {
                id: 'M1',
                titleRo: 'x',
                summaryRo: 'y',
                steps: [
                  {
                    type: 'fretboardTap',
                    promptRo: 'Sol',
                    target: { kind: 'chord', chord: 'G', ...(positions ? { positions } : {}) },
                  },
                ],
              },
            ],
          },
        ],
      })
      expect(problemsOf(() => validateCourse(tapChord()))).toEqual([
        'unit-01 › M1 › step 1 (fretboardTap) › target: no mandolin shape for G: give the positions',
      ])
      expect(() => validateCourse(tapChord([{ string: 2, fret: 2 }]))).not.toThrow()
    })

    it('allows chord diagrams in questions only where the instrument has the shape', () => {
      const question = {
        type: 'multipleChoice',
        promptRo: 'Ce acord e acesta?',
        prompt: { kind: 'chordDiagram', chord: 'Dm' },
        answers: [{ chord: 'D' }, { chord: 'Dm', show: 'diagram' }],
        correct: 1,
      }
      const course = (instrument: 'mandolin' | 'guitar', id: string) => ({
        instrument,
        units: [
          {
            id: 'unit-01',
            titleRo: 'x',
            lessons: [{ id, titleRo: 'x', summaryRo: 'y', steps: [question] }],
          },
        ],
      })
      expect(() => validateCourse(course('guitar', 'C1'))).not.toThrow()
      expect(problemsOf(() => validateCourse(course('mandolin', 'M1')))).toEqual([
        'unit-01 › M1 › step 1 (multipleChoice) › prompt: no mandolin chord diagram for Dm',
        'unit-01 › M1 › step 1 (multipleChoice) › answers › [1]: no mandolin chord diagram for Dm',
      ])
    })
  })

  describe('build and review rules (E6-09, E6-10)', () => {
    const build = (task: unknown) =>
      lessonSchema.safeParse({
        ...SAMPLE_LESSON,
        steps: [{ type: 'build', promptRo: 'Construiește', task }],
      })

    it('accepts the four build modes', () => {
      for (const task of [
        { mode: 'scale', tonic: 'C4', scale: 'major' },
        { mode: 'scale', tonic: 'G3', scale: 'major', input: 'fretboard', fretRange: [0, 7] },
        { mode: 'chord', chord: 'Dm' },
        { mode: 'degrees', key: 'C', chords: ['C', 'F', 'G7', 'C'] },
        { mode: 'transpose', fromKey: 'C', toKey: 'G', chords: ['C', 'Am', 'G7'] },
      ]) {
        expect(build(task).success, JSON.stringify(task)).toBe(true)
      }
    })

    it('rejects a chord that is not on a degree of the key', () => {
      const result = build({ mode: 'degrees', key: 'C', chords: ['C', 'Bb'] })
      expect(result.error?.issues[0]).toMatchObject({
        path: ['steps', 0, 'task', 'chords', 1],
        message: 'Bb is not on a degree of C',
      })
    })

    it('reviewFrom names earlier lessons of the course', () => {
      const unit = cloneSample(SAMPLE_UNIT)
      ;(unit.lessons[1] as LessonInput).reviewFrom = ['M11']
      expect(() => validateCourse({ instrument: 'mandolin', units: [unit] })).not.toThrow()
      ;(unit.lessons[0] as LessonInput).reviewFrom = ['M12', 'M3']
      expect(problemsOf(() => validateCourse({ instrument: 'mandolin', units: [unit] }))).toEqual([
        'unit-03 › M11 › reviewFrom › [0]: M12 does not come before M11',
        'unit-03 › M11 › reviewFrom › [1]: no lesson M3 in this course',
      ])
    })
  })

  it('describes paths it cannot match to lessons', () => {
    expect(describePath({}, [])).toBe('(root)')
    expect(describePath({}, ['lessons', 4, 'steps', 0])).toBe('lesson 5 › step 1')
  })

  it('infers types from the schemas', () => {
    expectTypeOf<StepType>().toEqualTypeOf<
      | 'explain'
      | 'multipleChoice'
      | 'fretboardTap'
      | 'staffRead'
      | 'rhythmTap'
      | 'build'
      | 'micNotes'
      | 'micTremolo'
      | 'micChords'
      | 'micSound'
      | 'micTune'
    >()
    expectTypeOf<Lesson['kind']>().toEqualTypeOf<'normal' | 'recap' | 'exam'>()
    expectTypeOf<StepOf<'micNotes'>['events']>().toEqualTypeOf<MusicEvent[]>()
    expectTypeOf<NonNullable<Lesson['micExercise']>['type']>().toEqualTypeOf<
      'micNotes' | 'micTremolo' | 'micChords' | 'micSound' | 'micTune'
    >()
    // Authors write strings; the engine gets parsed values.
    expectTypeOf<
      Extract<LessonInput['steps'][number], { type: 'micNotes' }>['events']
    >().toEqualTypeOf<string>()
  })
})
