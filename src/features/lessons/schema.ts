/**
 * E6-01 — Lesson content schema.
 *
 * Lessons are data: each unit is a TypeScript file in src/content/<instrument>/
 * that default-exports `defineUnit({...})`. Content is written with the compact
 * E3 spellings ('A4', 'q', 'G7', 'D', 'A4:q r:h') and the schema turns them into
 * the E3 types (Pitch, Duration, Chord, Key, MusicEvent[]), so the engine never
 * parses strings itself.
 *
 * Types are inferred from the schemas: `LessonInput` is what authors write,
 * `Lesson` is what the loader returns. Deeper music checks (ranges, complete
 * measures, chord shapes) come with E6-11.
 */
import { z } from 'zod'
import { INSTRUMENTS, getInstrument } from '@/content/instruments'
import { formatChordSymbol, parseChordSymbol, transposeChord, type Chord } from '@/core/chords'
import { parse as parsePitch } from '@/core/pitch'
import { TIME_SIGNATURES, measureTicks, parseDuration, parseEvents, ticksOf } from '@/core/rhythm'
import { degreeOf, formatKey, parseKey } from '@/core/scales'
import type { InstrumentId } from '@/i18n/ro'
import { chordShapeOf } from './steps/explainModel'

// ---------------------------------------------------------------------------
// Musical values, written as strings and parsed with the E3 parsers.

/** A string field parsed by `fn`; a throw becomes a validation issue with its message. */
function parsed<T>(fn: (text: string) => T) {
  return z.string().transform((text, ctx): T => {
    try {
      return fn(text)
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        message: error instanceof Error ? error.message : String(error),
        input: text,
      })
      return z.NEVER
    }
  })
}

/** Scientific pitch: 'A4', 'F#3', 'Bb4'. Sounding pitch, like all internal music data. */
export const noteSchema = parsed(parsePitch)
/** Duration code: 'w', 'h.', 'q', '8', '16'. */
export const durationSchema = parsed(parseDuration)
/** Chord symbol in letters: 'G', 'Am', 'D7', 'F#m'. */
export const chordSchema = parsed(parseChordSymbol)
/** Key in letters: 'C', 'G', 'Bb', 'Am'. */
export const keySchema = parsed(parseKey)
/** Compact events: 'G4:q A4:q r:h C4+E4+G4:w'. */
export const eventsSchema = parsed(parseEvents)

const timeSigNames = Object.keys(TIME_SIGNATURES) as [
  keyof typeof TIME_SIGNATURES,
  ...(keyof typeof TIME_SIGNATURES)[],
]
/** '4/4', '3/4', '2/4', '6/8' → { beats, beatValue }. */
export const timeSigSchema = z.enum(timeSigNames).transform((name) => TIME_SIGNATURES[name])

export const bpmSchema = z.number().int().min(40).max(200)

/** Romanian text shown to the kid. */
const textRo = z.string().trim().min(1)

/** A place on the fretboard: `string` 0 = lowest string, as in E3-05. */
export const positionSchema = z.strictObject({
  string: z.number().int().min(0),
  fret: z.number().int().min(0).max(24),
})

const markerSchema = positionSchema.extend({
  /** Text in the dot; defaults to the note name. */
  label: z.string().optional(),
  finger: z.number().int().min(0).max(4).optional(),
})

const staffSnippet = {
  events: eventsSchema,
  key: keySchema.optional(),
  timeSig: timeSigSchema.optional(),
  showNoteLabels: z.boolean().optional(),
  /** Down/up picking arrows under the notes (E8-05: eighths and sixteenths). */
  picking: z.boolean().optional(),
  /** E9: chord symbol above the event with the same index (null = none). */
  chords: z.array(chordSchema.nullable()).optional(),
  /** E9: explicit strum arrows under the events (null = none); wins over `picking`. */
  arrows: z.array(z.enum(['down', 'up', 'ghostDown', 'ghostUp']).nullable()).optional(),
}

/** Something to look at: a fretboard, a chord diagram, a staff snippet or an image. */
export const visualSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('fretboard'),
    markers: z.array(markerSchema).default([]),
    fretRange: z.tuple([z.number().int().min(0), z.number().int().min(1)]).optional(),
    /** Also show the notes on a staff above the board (the animated ones, else the markers). */
    showStaff: z.boolean().default(false),
  }),
  z.strictObject({
    kind: z.literal('chordDiagram'),
    chord: chordSchema,
    /** Which shape to draw when a chord has more than one (G: 'open' or 'easy'; F: 'mini' or 'barre'). */
    variant: z.enum(['open', 'easy', 'mini', 'barre']).optional(),
  }),
  z.strictObject({ kind: z.literal('staff'), ...staffSnippet }),
  z.strictObject({
    kind: z.literal('image'),
    /** Path under public/, e.g. '/images/mandolin-parts.svg'. */
    src: z.string().startsWith('/'),
    altRo: textRo,
  }),
])

/** Something to hear: one note, one chord, or a sequence at a tempo. */
export const soundSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('note'), note: noteSchema }),
  z.strictObject({
    kind: z.literal('chord'),
    chord: chordSchema,
    strum: z.enum(['down', 'up']).default('down'),
  }),
  z.strictObject({ kind: z.literal('sequence'), events: eventsSchema, bpm: bpmSchema }),
])

const strumSchema = z.enum(['down', 'up', 'rest', 'ghost'])

/** Optional stable id, used for exercise results and reviews (E6-10). */
const stepId = z
  .string()
  .regex(/^[a-z0-9-]{1,40}$/)
  .optional()

// ---------------------------------------------------------------------------
// Steps.

export const explainStepSchema = z.strictObject({
  type: z.literal('explain'),
  id: stepId,
  /** Heading; defaults to the lesson title. */
  titleRo: textRo.optional(),
  textRo,
  visual: visualSchema.optional(),
  listen: soundSchema.optional(),
  /** Positions highlighted one by one, each with its sound. */
  animate: z
    .strictObject({ positions: z.array(positionSchema).min(1), bpm: bpmSchema.default(60) })
    .optional(),
})

const answerSchema = z.union([
  z.strictObject({ textRo }),
  /** A chord: its symbol (G, Am) or, on guitar, its diagram. */
  z.strictObject({ chord: chordSchema, show: z.enum(['symbol', 'diagram']).default('symbol') }),
  /** A note: its name (Do-Re-Mi) or the note on a small staff. */
  z.strictObject({ note: noteSchema, show: z.enum(['name', 'staff']).default('name') }),
])

export const multipleChoiceStepSchema = z
  .strictObject({
    type: z.literal('multipleChoice'),
    id: stepId,
    promptRo: textRo,
    /** Shown or played with the question: staff snippet, fretboard, or a sound. */
    prompt: z
      .discriminatedUnion('kind', [
        visualSchema.options[0],
        visualSchema.options[1],
        visualSchema.options[2],
        z.strictObject({ kind: z.literal('sound'), sound: soundSchema }),
      ])
      .optional(),
    /** Small caption under the prompt, e.g. "Nota e cântată pe coarda Mi." */
    hintRo: textRo.optional(),
    answers: z.array(answerSchema).min(2).max(4),
    /** Index in `answers` of the right one (answers are shuffled at runtime). */
    correct: z.number().int().min(0),
    explanationRo: textRo.optional(),
  })
  .superRefine((step, ctx) => {
    if (step.correct >= step.answers.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['correct'],
        message: `correct is ${step.correct} but there are only ${step.answers.length} answers`,
      })
    }
  })

export const fretboardTapStepSchema = z.strictObject({
  type: z.literal('fretboardTap'),
  id: stepId,
  promptRo: textRo,
  target: z.discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('note'),
      note: noteSchema,
      /** Only this position is accepted; otherwise any position of the note is. */
      position: positionSchema.optional(),
    }),
    z.strictObject({
      kind: z.literal('chord'),
      chord: chordSchema,
      /** Finger positions to tap; defaults to the chord's shape from E3-06. */
      positions: z.array(positionSchema).min(1).optional(),
    }),
  ]),
  /** Show the target note on a staff as the prompt. */
  showStaff: z.boolean().default(true),
  fretRange: z.tuple([z.number().int().min(0), z.number().int().min(1)]).optional(),
})

export const staffReadStepSchema = z.strictObject({
  type: z.literal('staffRead'),
  id: stepId,
  promptRo: textRo,
  /** Notes the run is drawn from. */
  notePool: z.array(noteSchema).min(1),
  /** Notes in the run. */
  count: z.number().int().min(1).max(50),
  key: keySchema.optional(),
  /** Show the ♯/♭ answer buttons. */
  accidentals: z.boolean().default(false),
  /** Timer mode ("10 note pe timp"): the run must be read within `seconds`. */
  timed: z.strictObject({ seconds: z.number().int().min(5).max(300) }).optional(),
})

export const rhythmTapStepSchema = z.strictObject({
  type: z.literal('rhythmTap'),
  id: stepId,
  promptRo: textRo,
  events: eventsSchema,
  timeSig: timeSigSchema,
  bpm: bpmSchema,
  countInMeasures: z.number().int().min(0).max(2).default(1),
  /** Down/up picking arrows under the notes. */
  picking: z.boolean().default(false),
})

export const buildStepSchema = z
  .strictObject({
    type: z.literal('build'),
    id: stepId,
    promptRo: textRo,
    task: z.discriminatedUnion('mode', [
      /** Tap the notes of a scale in order. */
      z.strictObject({
        mode: z.literal('scale'),
        tonic: noteSchema,
        scale: z.enum(['major', 'minor']),
        input: z.enum(['fretboard', 'buttons']).default('buttons'),
        /** Frets shown when building on the fretboard; default first position. */
        fretRange: z.tuple([z.number().int().min(0), z.number().int().min(1)]).optional(),
      }),
      /** Pick the notes of a chord. */
      z.strictObject({ mode: z.literal('chord'), chord: chordSchema }),
      /** Write the degree (I, IV, V…) under each chord. */
      z.strictObject({
        mode: z.literal('degrees'),
        key: keySchema,
        chords: z.array(chordSchema).min(1),
      }),
      /** Given chords in one key, pick them in another. */
      z.strictObject({
        mode: z.literal('transpose'),
        fromKey: keySchema,
        toKey: keySchema,
        chords: z.array(chordSchema).min(1),
      }),
    ]),
  })
  .superRefine(({ task }, ctx) => {
    if (task.mode === 'degrees') {
      task.chords.forEach((chord, i) => {
        if (degreeOf({ ...chord.root, octave: 4 }, task.key) === null) {
          ctx.addIssue({
            code: 'custom',
            path: ['task', 'chords', i],
            message: `${formatChordSymbol(chord)} is not on a degree of ${formatKey(task.key)}`,
          })
        }
      })
    }
    if (task.mode === 'transpose') {
      task.chords.forEach((chord, i) => {
        try {
          transposeChord(chord, task.fromKey, task.toKey)
        } catch (error) {
          ctx.addIssue({
            code: 'custom',
            path: ['task', 'chords', i],
            message: error instanceof Error ? error.message : String(error),
          })
        }
      })
    }
  })

export const micNotesStepSchema = z.strictObject({
  type: z.literal('micNotes'),
  id: stepId,
  promptRo: textRo,
  events: eventsSchema,
  timeSig: timeSigSchema,
  key: keySchema.optional(),
  bpm: bpmSchema,
  /** Fretboard under the staff showing where the current note is played. */
  showFretboard: z.boolean().default(true),
  /** Down/up picking arrows under the notes. */
  picking: z.boolean().default(false),
})

/** E8-01 (M1) — Pluck any string: the app confirms it hears the sound. */
export const micSoundStepSchema = z.strictObject({
  type: z.literal('micSound'),
  id: stepId,
  promptRo: textRo,
  /** How many separate plucks to hear. */
  plucks: z.number().int().min(1).max(8).default(3),
})

/** E8-01 (M2) — The tuner flow: tune the given strings until each turns green. */
export const micTuneStepSchema = z.strictObject({
  type: z.literal('micTune'),
  id: stepId,
  promptRo: textRo,
  /** Strings to tune, as indexes (0 = lowest string), in the order shown. */
  strings: z.array(z.number().int().min(0)).min(1),
})

export const micTremoloStepSchema = z.strictObject({
  type: z.literal('micTremolo'),
  id: stepId,
  promptRo: textRo,
  /** 'measured' = 16ths at the tempo (M30); 'free' = fast and even (M31). */
  mode: z.enum(['measured', 'free']),
  /** The sustained note(s) to play in tremolo. */
  events: eventsSchema,
  timeSig: timeSigSchema,
  bpm: bpmSchema,
  /** Overrides the default speed threshold for free tremolo. */
  minStrokesPerSecond: z.number().min(2).max(20).optional(),
})

export const micChordsStepSchema = z
  .strictObject({
    type: z.literal('micChords'),
    id: stepId,
    promptRo: textRo,
    /** One chord per measure. */
    measures: z.array(chordSchema).min(1),
    timeSig: timeSigSchema,
    bpm: bpmSchema,
    technique: z.enum(['strum', 'fingerpicking']).default('strum'),
    /**
     * E9-09 (C44): the capo fret. `measures` are the chords that SOUND; the diagrams
     * show the shapes to play with the capo on that fret (A with capo 2 → the G shape).
     */
    capo: z.number().int().min(1).max(7).optional(),
    /**
     * E9-04 (C20): the technique of each measure, when one exercise switches mode
     * (verse picked, chorus strummed). Wins over `technique`; both parts are scored.
     */
    techniques: z
      .array(z.enum(['strum', 'fingerpicking']))
      .min(1)
      .optional(),
    /** Strum pattern for one measure: `pattern[i]` lasts `value`. */
    strum: z
      .strictObject({ value: durationSchema, pattern: z.array(strumSchema).min(1) })
      .optional(),
  })
  .superRefine((step, ctx) => {
    if (step.techniques && step.techniques.length !== step.measures.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['techniques'],
        message: `techniques has ${step.techniques.length} entries but there are ${step.measures.length} measures`,
      })
    }
    const strums = step.techniques ? step.techniques.includes('strum') : step.technique === 'strum'
    if (strums && !step.strum) {
      ctx.addIssue({ code: 'custom', path: ['strum'], message: 'a strum step needs a pattern' })
    }
    if (step.strum) {
      const total = ticksOf(step.strum.value) * step.strum.pattern.length
      if (total !== measureTicks(step.timeSig)) {
        ctx.addIssue({
          code: 'custom',
          path: ['strum', 'pattern'],
          message: `the pattern does not fill one ${step.timeSig.beats}/${step.timeSig.beatValue} measure`,
        })
      }
    }
  })

export const stepSchema = z.discriminatedUnion('type', [
  explainStepSchema,
  multipleChoiceStepSchema,
  fretboardTapStepSchema,
  staffReadStepSchema,
  rhythmTapStepSchema,
  buildStepSchema,
  micNotesStepSchema,
  micTremoloStepSchema,
  micChordsStepSchema,
  micSoundStepSchema,
  micTuneStepSchema,
])

/** The end-of-lesson exercise with the microphone. */
export const micExerciseSchema = z.discriminatedUnion('type', [
  micNotesStepSchema,
  micTremoloStepSchema,
  micChordsStepSchema,
  micSoundStepSchema,
  micTuneStepSchema,
])

export const STEP_TYPES = stepSchema.options.map((o) => o.shape.type.value)

// ---------------------------------------------------------------------------
// Lessons, units, courses.

export const LESSON_ID_RE = /^([A-Z]{1,2})(\d{1,3})$/

/** One alternative of a lesson (E9): extra steps and, optionally, another mic exercise. */
export const lessonVariantSchema = z.strictObject({
  steps: z.array(stepSchema).default([]),
  micExercise: micExerciseSchema.optional(),
})

export const lessonSchema = z
  .strictObject({
    /** 'M1', 'C14'. */
    id: z.string().regex(LESSON_ID_RE, 'lesson id must look like M1 or C14'),
    titleRo: textRo,
    summaryRo: textRo,
    kind: z.enum(['normal', 'recap', 'exam']).default('normal'),
    /**
     * Notes this lesson teaches (E8-03). From the first lesson that lists any, no
     * exercise may use a note that has not been introduced by then.
     */
    introduces: z.array(noteSchema).optional(),
    steps: z.array(stepSchema).min(1),
    micExercise: micExerciseSchema.optional(),
    /** Earlier lessons whose exercises come back as reviews here (E6-10). */
    reviewFrom: z
      .array(z.string().regex(LESSON_ID_RE, 'lesson id must look like M1 or C14'))
      .optional(),
    /**
     * E9: alternatives, one picked at random each time the lesson starts (the exam
     * key, C45; the random roots, C38). The picked variant's `steps` follow the
     * lesson's own, and its `micExercise` replaces the lesson's. All variants have
     * the same number of steps, so every step keeps its identity.
     */
    variants: z.array(lessonVariantSchema).min(2).optional(),
  })
  .superRefine((lesson, ctx) => {
    const first = lesson.variants?.[0]
    lesson.variants?.forEach((variant, i) => {
      if (variant.steps.length !== first?.steps.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', i, 'steps'],
          message: `every variant needs ${first?.steps.length} steps like the first one`,
        })
      }
    })
  })

export const unitSchema = z.strictObject({
  /** 'unit-01': the file name without extension. */
  id: z.string().regex(/^unit-\d{2}$/, 'unit id must look like unit-01'),
  titleRo: textRo,
  lessons: z.array(lessonSchema).min(1),
})

const instrumentIds = INSTRUMENTS.map((i) => i.id) as [InstrumentId, ...InstrumentId[]]

export interface IdProblem {
  path: (string | number)[]
  message: string
}

/**
 * Course-wide rules on lesson ids: each starts with the instrument's prefix
 * (M for mandolin, C for guitar) and appears once.
 */
export function lessonIdProblems(
  instrument: InstrumentId,
  units: readonly { lessons: readonly { id: string }[] }[],
): IdProblem[] {
  const prefix = getInstrument(instrument)?.lessonPrefix
  const seen = new Set<string>()
  const problems: IdProblem[] = []
  units.forEach((unit, u) =>
    unit.lessons.forEach(({ id }, l) => {
      const path = ['units', u, 'lessons', l, 'id']
      if (LESSON_ID_RE.exec(id)?.[1] !== prefix) {
        problems.push({ path, message: `${id} does not start with "${prefix}" (${instrument})` })
      }
      if (seen.has(id)) problems.push({ path, message: `duplicate lesson id ${id}` })
      seen.add(id)
    }),
  )
  return problems
}

/**
 * Chord shapes the content relies on must exist for the course's instrument (only
 * guitar has them, E3-06): a multiple-choice diagram (the explanation step can fall
 * back to the chord's name, but in a question the name would give the answer away),
 * and a fretboard-tap chord without its own positions.
 */
export function diagramProblems(
  instrument: InstrumentId,
  units: readonly { lessons: readonly { steps: readonly Step[] }[] }[],
): IdProblem[] {
  const problems: IdProblem[] = []
  const check = (chord: Chord, path: (string | number)[]) => {
    if (!chordShapeOf(chord, instrument)) {
      problems.push({
        path,
        message: `no ${instrument} chord diagram for ${formatChordSymbol(chord)}`,
      })
    }
  }
  units.forEach((unit, u) =>
    unit.lessons.forEach((lesson, l) =>
      lesson.steps.forEach((step, s) => {
        const at = ['units', u, 'lessons', l, 'steps', s]
        if (
          step.type === 'fretboardTap' &&
          step.target.kind === 'chord' &&
          !step.target.positions &&
          !chordShapeOf(step.target.chord, instrument)
        ) {
          problems.push({
            path: [...at, 'target'],
            message: `no ${instrument} shape for ${formatChordSymbol(step.target.chord)}: give the positions`,
          })
        }
        if (step.type !== 'multipleChoice') return
        if (step.prompt?.kind === 'chordDiagram') check(step.prompt.chord, [...at, 'prompt'])
        step.answers.forEach((answer, a) => {
          if ('chord' in answer && answer.show === 'diagram') {
            check(answer.chord, [...at, 'answers', a])
          }
        })
      }),
    ),
  )
  return problems
}

/** reviewFrom names lessons that exist and come earlier in the course. */
export function reviewFromProblems(
  units: readonly { lessons: readonly { id: string; reviewFrom?: readonly string[] }[] }[],
): IdProblem[] {
  const order = units.flatMap((u) => u.lessons.map((l) => l.id))
  const problems: IdProblem[] = []
  units.forEach((unit, u) =>
    unit.lessons.forEach((lesson, l) =>
      lesson.reviewFrom?.forEach((id, r) => {
        const path = ['units', u, 'lessons', l, 'reviewFrom', r]
        const at = order.indexOf(id)
        if (at === -1) problems.push({ path, message: `no lesson ${id} in this course` })
        else if (at >= order.indexOf(lesson.id)) {
          problems.push({ path, message: `${id} does not come before ${lesson.id}` })
        }
      }),
    ),
  )
  return problems
}

/** Every course-wide rule: lesson ids, chord diagrams in questions, reviewFrom. */
export function courseProblems(
  instrument: InstrumentId,
  units: readonly {
    lessons: readonly { id: string; steps: readonly Step[]; reviewFrom?: readonly string[] }[]
  }[],
): IdProblem[] {
  return [
    ...lessonIdProblems(instrument, units),
    ...diagramProblems(instrument, units),
    ...reviewFromProblems(units),
  ]
}

export const courseSchema = z
  .strictObject({
    instrument: z.enum(instrumentIds),
    units: z.array(unitSchema),
  })
  .superRefine((course, ctx) => {
    for (const { path, message } of courseProblems(course.instrument, course.units)) {
      ctx.addIssue({ code: 'custom', path, message })
    }
  })

// ---------------------------------------------------------------------------
// Inferred types.

export type Visual = z.output<typeof visualSchema>
export type Sound = z.output<typeof soundSchema>
export type Step = z.output<typeof stepSchema>
export type StepType = Step['type']
export type StepOf<T extends StepType> = Extract<Step, { type: T }>
export type MicExercise = z.output<typeof micExerciseSchema>
export type Lesson = z.output<typeof lessonSchema>
export type LessonKind = Lesson['kind']
export type Unit = z.output<typeof unitSchema>
export type Course = z.output<typeof courseSchema>

export type StepInput = z.input<typeof stepSchema>
export type LessonInput = z.input<typeof lessonSchema>
export type UnitInput = z.input<typeof unitSchema>

/** Typed helper for content files: `export default defineUnit({ ... })`. */
export function defineUnit(unit: UnitInput): UnitInput {
  return unit
}

// ---------------------------------------------------------------------------
// Validation with readable errors.

export class ContentError extends Error {
  readonly problems: readonly string[]

  constructor(source: string, problems: readonly string[]) {
    super(`Invalid lesson content in ${source}:\n${problems.map((p) => `  • ${p}`).join('\n')}`)
    this.name = 'ContentError'
    this.problems = problems
  }
}

const asRecord = (value: unknown): Record<PropertyKey, unknown> | undefined =>
  value !== null && typeof value === 'object' ? (value as Record<PropertyKey, unknown>) : undefined

const stringField = (value: unknown, name: string): string | undefined => {
  const field = asRecord(value)?.[name]
  return typeof field === 'string' ? field : undefined
}

/**
 * Turns a Zod issue path into words, naming lessons and steps by what the author
 * sees: ['lessons', 0, 'steps', 2, 'correct'] → 'M1 › step 3 (multipleChoice) › correct'.
 */
export function describePath(input: unknown, path: readonly PropertyKey[]): string {
  const parts: string[] = []
  let node: unknown = input
  for (let i = 0; i < path.length; i++) {
    const key = path[i] as PropertyKey
    const next = path[i + 1]
    node = asRecord(node)?.[key]
    const typeOf = (value: unknown) => {
      const type = stringField(value, 'type')
      return type ? ` (${type})` : ''
    }
    if ((key === 'units' || key === 'lessons' || key === 'steps') && typeof next === 'number') {
      node = asRecord(node)?.[next]
      i++
      if (key === 'steps') parts.push(`step ${next + 1}${typeOf(node)}`)
      else parts.push(stringField(node, 'id') ?? `${key.slice(0, -1)} ${next + 1}`)
    } else if (key === 'micExercise') {
      parts.push(`micExercise${typeOf(node)}`)
    } else {
      parts.push(typeof key === 'number' ? `[${key}]` : String(key))
    }
  }
  return parts.join(' › ') || '(root)'
}

function formatIssues(input: unknown, issues: readonly z.core.$ZodIssue[]): string[] {
  return issues.map((issue) => `${describePath(input, issue.path)}: ${issue.message}`)
}

function validateWith<S extends z.ZodType>(schema: S, input: unknown, source: string): z.output<S> {
  const result = schema.safeParse(input)
  if (!result.success) throw new ContentError(source, formatIssues(input, result.error.issues))
  return result.data
}

/** Validates one unit file's export; throws ContentError listing every problem. */
export function validateUnit(input: unknown, source = 'unit'): Unit {
  return validateWith(unitSchema, input, source)
}

/** Validates a whole course; throws ContentError listing every problem. */
export function validateCourse(input: unknown, source = 'course'): Course {
  return validateWith(courseSchema, input, source)
}
