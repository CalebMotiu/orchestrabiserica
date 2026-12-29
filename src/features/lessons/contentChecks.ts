/**
 * E6-11 — Music checks on lesson content, beyond what the Zod schema can see:
 * notes within the instrument's range, fretboard positions that exist (and play
 * the note they claim), complete measures for the time signature, a shape for
 * every guitar chord the child plays or sees, and lesson ids numbered 1, 2, 3…
 * in course order. Pure: run by `npm run validate-content` (CI) and by tests.
 */
import { formatChordSymbol, type Chord } from '@/core/chords'
import {
  getInstrumentConfig,
  isPlayable,
  pitchAt,
  range,
  type InstrumentConfig,
} from '@/core/instruments'
import { format, toMidi, type Pitch } from '@/core/pitch'
import {
  TICKS_PER_WHOLE,
  measureTicks,
  ticksOf,
  type MusicEvent,
  type TimeSignature,
} from '@/core/rhythm'
import { getInstrument } from '@/content/instruments'
import type { InstrumentId } from '@/i18n/ro'
import {
  LESSON_ID_RE,
  type IdProblem,
  type Lesson,
  type Sound,
  type Step,
  type Visual,
} from './schema'
import { scaleTarget } from './steps/buildModel'
import { boardRange, chordShapeOf, isFretted } from './steps/explainModel'

type Path = (string | number)[]
type Position = { string: number; fret: number }

/** Collects problems while walking one course. */
class Checker {
  readonly problems: IdProblem[] = []

  readonly instrument: InstrumentId
  readonly config: InstrumentConfig | undefined

  constructor(instrument: InstrumentId, config: InstrumentConfig | undefined) {
    this.instrument = instrument
    this.config = config
  }

  add(path: Path, message: string) {
    this.problems.push({ path, message })
  }

  note(pitch: Pitch, path: Path) {
    const { config } = this
    if (!config || isPlayable(pitch, config)) return
    const { lowest, highest } = range(config)
    this.add(
      path,
      `${format(pitch)} is out of the ${this.instrument} range (${format(lowest)}–${format(highest)})`,
    )
  }

  events(events: readonly MusicEvent[], path: Path, timeSig?: TimeSignature) {
    events.forEach((event, i) => {
      if (event.kind === 'note') event.pitches.forEach((p) => this.note(p, [...path, i]))
    })
    if (timeSig) this.measures(events, timeSig, path)
  }

  /** Every measure full: no note across a bar line, and a complete last measure. */
  measures(events: readonly MusicEvent[], timeSig: TimeSignature, path: Path) {
    const measure = measureTicks(timeSig)
    const beat = TICKS_PER_WHOLE / timeSig.beatValue
    let start = 0
    events.forEach((event, i) => {
      const end = start + ticksOf(event.duration)
      const bar = Math.floor(start / measure)
      if (Math.floor((end - 1) / measure) !== bar) {
        this.add([...path, i], `event ${i + 1} crosses the bar line after measure ${bar + 1}`)
      }
      start = end
    })
    const rest = start % measure
    if (rest !== 0) {
      this.add(
        path,
        `the last measure has ${rest / beat} of ${timeSig.beats} beats (${timeSig.beats}/${timeSig.beatValue})`,
      )
    }
  }

  position(position: Position, path: Path) {
    const { config } = this
    if (!config) return
    if (position.string >= config.strings.length) {
      this.add(
        path,
        `string ${position.string} does not exist (the ${this.instrument} has ${config.strings.length}, 0–${config.strings.length - 1})`,
      )
    } else if (position.fret > config.frets) {
      this.add(path, `fret ${position.fret} is beyond the last fret (${config.frets})`)
    }
  }

  fretRange(fretRange: readonly [number, number] | undefined, path: Path) {
    if (!fretRange || !this.config) return
    const [low, high] = fretRange
    if (low >= high) this.add(path, `fret range ${low}–${high} is empty`)
    if (high > this.config.frets) {
      this.add(path, `fret range ends at ${high}, beyond the last fret (${this.config.frets})`)
    }
  }

  /** Guitar: a chord the child plays or sees needs a diagram (E3-06). */
  chord(chord: Chord, path: Path) {
    if (this.instrument !== 'guitar' || chordShapeOf(chord, 'guitar')) return
    this.add(path, `no guitar chord diagram for ${formatChordSymbol(chord)}`)
  }

  visual(visual: Visual | undefined, path: Path) {
    if (!visual) return
    switch (visual.kind) {
      case 'fretboard':
        visual.markers.forEach((m, i) => this.position(m, [...path, 'markers', i]))
        this.fretRange(visual.fretRange, [...path, 'fretRange'])
        break
      case 'chordDiagram':
        this.chord(visual.chord, [...path, 'chord'])
        break
      case 'staff':
        this.events(visual.events, [...path, 'events'], visual.timeSig)
        break
      case 'image':
        break
    }
  }

  sound(sound: Sound | undefined, path: Path) {
    if (!sound) return
    if (sound.kind === 'note') this.note(sound.note, [...path, 'note'])
    if (sound.kind === 'chord') this.chord(sound.chord, [...path, 'chord'])
    if (sound.kind === 'sequence') this.events(sound.events, [...path, 'events'])
  }

  step(step: Step, path: Path) {
    switch (step.type) {
      case 'explain':
        this.visual(step.visual, [...path, 'visual'])
        this.sound(step.listen, [...path, 'listen'])
        step.animate?.positions.forEach((p, i) =>
          this.position(p, [...path, 'animate', 'positions', i]),
        )
        break
      case 'multipleChoice': {
        const prompt = step.prompt
        // Chord diagrams in questions are checked by the schema's course rules.
        if (prompt?.kind === 'sound') this.sound(prompt.sound, [...path, 'prompt', 'sound'])
        else if (prompt && prompt.kind !== 'chordDiagram') this.visual(prompt, [...path, 'prompt'])
        step.answers.forEach((answer, i) => {
          if ('note' in answer) this.note(answer.note, [...path, 'answers', i])
          if ('chord' in answer && answer.show === 'symbol')
            this.chord(answer.chord, [...path, 'answers', i])
        })
        break
      }
      case 'fretboardTap': {
        const { target } = step
        this.fretRange(step.fretRange, [...path, 'fretRange'])
        if (target.kind === 'note') {
          this.note(target.note, [...path, 'target', 'note'])
          if (target.position)
            this.notePosition(target.note, target.position, [...path, 'target', 'position'])
        } else {
          target.positions?.forEach((p, i) => this.position(p, [...path, 'target', 'positions', i]))
        }
        break
      }
      case 'staffRead':
        step.notePool.forEach((p, i) => this.note(p, [...path, 'notePool', i]))
        break
      case 'rhythmTap':
      case 'micNotes':
      case 'micTremolo':
        this.events(step.events, [...path, 'events'], step.timeSig)
        break
      case 'micChords':
        step.measures.forEach((c, i) => this.chord(c, [...path, 'measures', i]))
        break
      case 'micTune':
        step.strings.forEach((string, i) =>
          this.position({ string, fret: 0 }, [...path, 'strings', i]),
        )
        break
      case 'micSound':
        break
      case 'build':
        if (step.task.mode === 'scale' && step.task.input === 'fretboard')
          this.scaleOnBoard(step.task, [...path, 'task'])
        break
    }
  }

  /** A required position must exist and play the note. */
  notePosition(note: Pitch, position: Position, path: Path) {
    const before = this.problems.length
    this.position(position, path)
    if (!this.config || this.problems.length > before) return
    const played = pitchAt(position.string, position.fret, this.config)
    if (toMidi(played) !== toMidi(note)) {
      this.add(
        path,
        `string ${position.string} fret ${position.fret} plays ${format(played)}, not ${format(note)}`,
      )
    }
  }

  /** Every note of the scale can be tapped on the frets shown. */
  scaleOnBoard(task: Extract<Step, { type: 'build' }>['task'] & { mode: 'scale' }, path: Path) {
    const { config } = this
    if (!config) return
    this.fretRange(task.fretRange, [...path, 'fretRange'])
    const [low, high] = boardRange(config, [], task.fretRange)
    const missing = scaleTarget(task.tonic, task.scale).filter(
      (p) =>
        !config.strings.some((open) => {
          const fret = toMidi(p) - toMidi(open)
          return fret >= low && fret <= high
        }),
    )
    if (missing.length) {
      this.add(
        [...path, 'tonic'],
        `${missing.map(format).join(', ')} cannot be played on frets ${low}–${high}`,
      )
    }
  }
}

/** Range, positions, measures and chord shapes in every lesson of a course. */
export function musicProblems(
  instrument: InstrumentId,
  units: readonly { lessons: readonly Lesson[] }[],
): IdProblem[] {
  const checker = new Checker(
    instrument,
    isFretted(instrument) ? getInstrumentConfig(instrument) : undefined,
  )
  units.forEach((unit, u) =>
    unit.lessons.forEach((lesson, l) => {
      const at = ['units', u, 'lessons', l]
      lesson.steps.forEach((step, s) => checker.step(step, [...at, 'steps', s]))
      if (lesson.micExercise) checker.step(lesson.micExercise, [...at, 'micExercise'])
      lesson.variants?.forEach((variant, v) => {
        const vat = [...at, 'variants', v]
        variant.steps.forEach((step, s) => checker.step(step, [...vat, 'steps', s]))
        if (variant.micExercise) checker.step(variant.micExercise, [...vat, 'micExercise'])
      })
    }),
  )
  return checker.problems
}

/**
 * The notes an exercise makes the child read or play (explain steps may preview
 * more). Rhythm taps are left out: their notes only carry the rhythm.
 */
function exerciseNotes(step: Step): Pitch[] {
  const fromEvents = (events: readonly MusicEvent[]) =>
    events.flatMap((e) => (e.kind === 'note' ? e.pitches : []))
  switch (step.type) {
    case 'staffRead':
      return step.notePool
    case 'fretboardTap':
      return step.target.kind === 'note' ? [step.target.note] : []
    case 'micNotes':
    case 'micTremolo':
      return fromEvents(step.events)
    case 'multipleChoice':
      return step.answers.flatMap((a) => ('note' in a ? [a.note] : []))
    default:
      return []
  }
}

/**
 * E8-03 — Exercises use only notes introduced so far. A lesson lists what it
 * teaches in `introduces`; the rule starts with the first lesson that lists
 * any (the earlier lessons, on the staff and the strings in general, are free).
 */
export function introducedProblems(units: readonly { lessons: readonly Lesson[] }[]): IdProblem[] {
  const problems: IdProblem[] = []
  const known = new Set<number>()
  let active = false
  units.forEach((unit, u) =>
    unit.lessons.forEach((lesson, l) => {
      if (lesson.introduces) {
        active = true
        lesson.introduces.forEach((p) => known.add(toMidi(p)))
      }
      if (!active) return
      const at = ['units', u, 'lessons', l]
      const check = (step: Step, path: Path) => {
        for (const pitch of exerciseNotes(step)) {
          if (!known.has(toMidi(pitch))) {
            problems.push({
              path,
              message: `${format(pitch)} has not been introduced yet in ${lesson.id} or the lessons before it`,
            })
          }
        }
      }
      lesson.steps.forEach((step, s) => check(step, [...at, 'steps', s]))
      if (lesson.micExercise) check(lesson.micExercise, [...at, 'micExercise'])
      lesson.variants?.forEach((variant, v) => {
        const vat = [...at, 'variants', v]
        variant.steps.forEach((step, s) => check(step, [...vat, 'steps', s]))
        if (variant.micExercise) check(variant.micExercise, [...vat, 'micExercise'])
      })
    }),
  )
  return problems
}

/** Lesson numbers run 1, 2, 3… across the units, in order (M1, M2…; ids with another prefix are left to lessonIdProblems). */
export function sequenceProblems(
  instrument: InstrumentId,
  units: readonly { lessons: readonly { id: string }[] }[],
): IdProblem[] {
  const prefix = getInstrument(instrument)?.lessonPrefix
  const problems: IdProblem[] = []
  let expected = 1
  units.forEach((unit, u) =>
    unit.lessons.forEach(({ id }, l) => {
      const match = LESSON_ID_RE.exec(id)
      if (!match || match[1] !== prefix) return
      const n = Number(match[2])
      if (n !== expected) {
        problems.push({
          path: ['units', u, 'lessons', l, 'id'],
          message:
            expected === 1
              ? `the course starts at ${id}, expected ${prefix}1`
              : `expected ${prefix}${expected} after ${prefix}${expected - 1}, found ${id}`,
        })
      }
      expected = n + 1
    }),
  )
  return problems
}
