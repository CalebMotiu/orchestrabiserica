import { describe, expect, it } from 'vitest'
import { introducedProblems, musicProblems, sequenceProblems } from './contentChecks'
import { lessonSchema, type LessonInput } from './schema'

const course = (...steps: LessonInput['steps']) => [
  { lessons: [lessonSchema.parse({ id: 'M1', titleRo: 'x', summaryRo: 'y', steps })] },
]
const messages = (instrument: 'mandolin' | 'guitar', ...steps: LessonInput['steps']) =>
  musicProblems(instrument, course(...steps)).map((p) => p.message)

const rhythm = (events: string, timeSig: '4/4' | '3/4' | '2/4' | '6/8') =>
  ({ type: 'rhythmTap', promptRo: 'x', events, timeSig, bpm: 60 }) as const

describe('musicProblems', () => {
  it('accepts complete measures in 4/4, 3/4, 2/4 and 6/8', () => {
    expect(
      messages(
        'mandolin',
        rhythm('A4:h A4:q A4:q', '4/4'),
        rhythm('A4:h. A4:q A4:q A4:q', '3/4'),
        rhythm('A4:8 A4:8 A4:q', '2/4'),
        rhythm('A4:q. A4:8 A4:8 A4:8', '6/8'),
        rhythm('A4:h~ A4:h', '4/4'),
      ),
    ).toEqual([])
  })

  it('finds incomplete measures and notes across bar lines', () => {
    expect(messages('mandolin', rhythm('A4:h A4:h', '3/4'))).toEqual([
      'event 2 crosses the bar line after measure 1',
      'the last measure has 1 of 3 beats (3/4)',
    ])
    expect(messages('mandolin', rhythm('A4:q. A4:8', '6/8'))).toEqual([
      'the last measure has 4 of 6 beats (6/8)',
    ])
  })

  it('checks the range per instrument (sounding pitches)', () => {
    const read = {
      type: 'staffRead' as const,
      promptRo: 'x',
      notePool: ['E2', 'C7'],
      count: 2,
    }
    expect(messages('guitar', read)).toEqual(['C7 is out of the guitar range (E2–B5)'])
    expect(messages('mandolin', read)).toEqual([
      'E2 is out of the mandolin range (G3–A6)',
      'C7 is out of the mandolin range (G3–A6)',
    ])
  })

  it('checks fret ranges and that a scale fits on the frets shown', () => {
    const scale = (fretRange?: [number, number]) =>
      ({
        type: 'build',
        promptRo: 'x',
        task: { mode: 'scale', tonic: 'G3', scale: 'major', input: 'fretboard', fretRange },
      }) as const
    expect(messages('mandolin', scale())).toEqual([])
    expect(messages('mandolin', scale([0, 3]))).toEqual([
      'B3, C4, F#4, G4 cannot be played on frets 0–3',
    ])
    expect(messages('mandolin', scale([0, 30]))).toEqual([
      'fret range ends at 30, beyond the last fret (17)',
    ])
  })

  it('wants a diagram for each guitar chord, not for mandolin', () => {
    const explain = {
      type: 'explain',
      textRo: 'x',
      visual: { kind: 'chordDiagram', chord: 'F#m7' },
      listen: { kind: 'chord', chord: 'G' },
    } as const
    expect(messages('guitar', explain)).toEqual(['no guitar chord diagram for F#m7'])
    expect(messages('mandolin', explain)).toEqual([])
  })
})

describe('sequenceProblems', () => {
  const ids = (...list: string[]) => [
    { lessons: list.slice(0, 2).map((id) => ({ id })) },
    { lessons: list.slice(2).map((id) => ({ id })) },
  ]

  it('wants 1, 2, 3… across units', () => {
    expect(sequenceProblems('mandolin', ids('M1', 'M2', 'M3', 'M4'))).toEqual([])
    expect(sequenceProblems('guitar', ids('C2', 'C3')).map((p) => p.message)).toEqual([
      'the course starts at C2, expected C1',
    ])
    expect(sequenceProblems('mandolin', ids('M1', 'M2', 'M2', 'M3'))[0]).toEqual({
      path: ['units', 1, 'lessons', 0, 'id'],
      message: 'expected M3 after M2, found M2',
    })
  })
})

describe('introducedProblems', () => {
  const lesson = (id: string, introduces: string[] | undefined, ...steps: LessonInput['steps']) =>
    lessonSchema.parse({ id, titleRo: 'x', summaryRo: 'y', introduces, steps })
  const read = (...notePool: string[]) =>
    ({ type: 'staffRead', promptRo: 'x', notePool, count: 5 }) as const
  const explain = { type: 'explain', textRo: 'x' } as const
  const run = (...lessons: ReturnType<typeof lesson>[]) =>
    introducedProblems([{ lessons }]).map((p) => p.message)

  it('is off until a lesson lists what it introduces', () => {
    expect(run(lesson('M3', undefined, read('C5', 'D5')))).toEqual([])
  })

  it('accepts notes introduced in this or an earlier lesson', () => {
    expect(
      run(lesson('M11', ['A4', 'B4'], read('A4', 'B4')), lesson('M12', ['E5'], read('A4', 'E5'))),
    ).toEqual([])
  })

  it('finds a note that comes too early, in a step and in the mic exercise', () => {
    const early = lessonSchema.parse({
      id: 'M11',
      titleRo: 'x',
      summaryRo: 'y',
      introduces: ['A4'],
      steps: [explain, read('A4', 'C5')],
      micExercise: {
        type: 'micNotes',
        promptRo: 'x',
        events: 'A4:q D5:q A4:h',
        timeSig: '4/4',
        bpm: 60,
      },
    })
    expect(introducedProblems([{ lessons: [early] }]).map((p) => p.message)).toEqual([
      'C5 has not been introduced yet in M11 or the lessons before it',
      'D5 has not been introduced yet in M11 or the lessons before it',
    ])
  })

  it('does not check the pitches of rhythm taps, which only carry the rhythm', () => {
    const tap = {
      type: 'rhythmTap',
      promptRo: 'x',
      events: 'G2:q G2:q G2:h',
      timeSig: '4/4',
      bpm: 60,
    } as const
    expect(run(lesson('C12', ['B3'], tap))).toEqual([])
  })

  it('counts enharmonic spellings as the same note', () => {
    expect(run(lesson('M25', ['F#4'], read('Gb4')))).toEqual([])
  })
})
