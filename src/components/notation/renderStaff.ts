/**
 * E4-03 — VexFlow renderer for the Staff component. Lazy-loaded (VexFlow + Bravura ≈ 1 MB),
 * so it never weighs on the first paint of screens without music.
 *
 * Draws clef, key and time signatures, notes, rests, dots, ties, accidentals,
 * beams and bar lines into an SVG, and returns where every note and line ended up
 * so React can draw chord symbols, strum arrows, note names, the highlight and tap
 * targets on top.
 */
import {
  Accidental,
  BarlineType,
  Beam,
  Dot,
  Formatter,
  Fraction,
  Renderer,
  Stave,
  StaveNote,
  StaveTie,
  Voice,
} from 'vexflow/bravura'
import type { InstrumentConfig } from '@/core/instruments'
import { toMidi } from '@/core/pitch'
import type { MusicEvent, TimeSignature } from '@/core/rhythm'
import type { Key } from '@/core/scales'
import {
  accidentalsFor,
  beamGroup,
  planLines,
  splitMeasures,
  tieContinuations,
  toWritten,
  vexDuration,
  vexKey,
  vexKeySpec,
  type IndexedEvent,
} from './staffModel'

export interface StaffRenderInput {
  events: readonly MusicEvent[]
  timeSig: TimeSignature
  key: Key
  instrument?: InstrumentConfig
  width: number
  /** Which overlay rows to reserve room for. */
  rows: { chords: boolean; arrows: boolean; labels: boolean }
}

export interface RenderedNote {
  index: number
  line: number
  /** Centre of the notehead. */
  x: number
  /** Tap-target bounds: halfway to the neighbouring notes. */
  left: number
  right: number
}

export interface RenderedLine {
  top: number
  bottom: number
  staffTop: number
  staffBottom: number
  chordY: number
  arrowY: number
  labelY: number
}

export interface StaffRenderResult {
  width: number
  height: number
  measures: number
  lines: RenderedLine[]
  notes: RenderedNote[]
  /** Time spent rendering, in ms. */
  ms: number
}

const CHORD_ROW = 26
const ROW = 22
const LINE_GAP = 8
/** Rest positions: whole rests hang from the 4th line, others sit in the middle. */
const REST_KEY = { w: 'd/5', other: 'b/4' }

interface BuiltMeasure {
  notes: StaveNote[]
  voice: Voice
  beams: Beam[]
  /** Joined once; reused for the minimum width and the final layout. */
  formatter: Formatter
}

function buildMeasure(
  measure: readonly IndexedEvent[],
  input: StaffRenderInput,
  continues: readonly boolean[],
): BuiltMeasure {
  const written = measure.map(({ event }) =>
    event.kind === 'rest'
      ? event
      : {
          ...event,
          // Low → high, the order VexFlow keeps keys in, so modifier indexes line up.
          pitches: event.pitches
            .map((p) => toWritten(p, input.instrument))
            .sort((a, b) => toMidi(a) - toMidi(b)),
        },
  )
  const accidentals = accidentalsFor(
    written,
    input.key,
    measure.map(({ index }) => continues[index] ?? false),
  )
  const notes = written.map((event, i) => {
    const rest = event.kind === 'rest'
    const note = new StaveNote({
      keys: rest
        ? [event.duration.value === 'w' ? REST_KEY.w : REST_KEY.other]
        : event.pitches.map(vexKey),
      duration: vexDuration(event.duration, rest),
      clef: 'treble',
      autoStem: true,
    })
    accidentals[i]?.forEach((sign, k) => {
      if (sign) note.addModifier(new Accidental(sign), k)
    })
    for (let d = 0; d < event.duration.dots; d++) Dot.buildAndAttach([note], { all: true })
    note.addClass(`ob-n-${measure[i]?.index ?? 0}`)
    return note
  })
  const voice = new Voice({ numBeats: input.timeSig.beats, beatValue: input.timeSig.beatValue })
  voice.setMode(Voice.Mode.SOFT)
  voice.addTickables(notes)
  const [num, den] = beamGroup(input.timeSig)
  const beams = Beam.generateBeams(notes, { groups: [new Fraction(num, den)] })
  const formatter = new Formatter().joinVoices([voice])
  return { notes, voice, beams, formatter }
}

/** Minimum comfortable width of a measure's notes: VexFlow's minimum plus room for kids' eyes and labels. */
function minMeasureWidth(built: BuiltMeasure): number {
  const raw = built.formatter.preCalculateMinTotalWidth([built.voice])
  return Math.max(raw + 20 + built.notes.length * 16, 72)
}

function leadWidth(keySpec: string, withTime: boolean, timeSig: TimeSignature): number {
  const stave = new Stave(0, 0, 400).addClef('treble').addKeySignature(keySpec)
  if (withTime) stave.addTimeSignature(`${timeSig.beats}/${timeSig.beatValue}`)
  return stave.getNoteStartX() + 6
}

export function renderStaff(target: HTMLDivElement, input: StaffRenderInput): StaffRenderResult {
  const started = performance.now()
  target.replaceChildren()
  const renderer = new Renderer(target, Renderer.Backends.SVG)
  const ctx = renderer.getContext()
  const keySpec = vexKeySpec(input.key)
  const timeSpec = `${input.timeSig.beats}/${input.timeSig.beatValue}`
  const measures = splitMeasures(input.events, input.timeSig)
  const continues = tieContinuations(input.events)

  // Pass 1: minimum widths, then line breaks.
  const builtMeasures = measures.map((m) => buildMeasure(m, input, continues))
  const minWidths = builtMeasures.map(minMeasureWidth)
  const leads = [leadWidth(keySpec, true, input.timeSig), leadWidth(keySpec, false, input.timeSig)]
  const plan = planLines(
    minWidths,
    input.width - 1,
    (line) => (line === 0 ? leads[0] : leads[1]) ?? 0,
  )

  // Pass 2: lay the same notes out on their staves and draw line by line.
  const notesByIndex = new Map<number, { note: StaveNote; line: number }>()
  const lines: RenderedLine[] = []
  const allNotes: RenderedNote[] = []
  let y = 0
  let totalWidth = 0

  plan.forEach((linePlan, lineIndex) => {
    const top = y
    const chordRow = input.rows.chords ? CHORD_ROW : 0
    // VexFlow leaves 4 line-spaces (40 px) above the top line; keep 26 px of it for
    // notes above the staff (mandolin up to C6) and give the rest to the chord row.
    const staveY = top + chordRow - 14
    let x = 0
    const drawn: { stave: Stave; built: BuiltMeasure; measure: IndexedEvent[] }[] = []
    linePlan.measures.forEach((m, k) => {
      const measure = measures[m] ?? []
      const width = linePlan.widths[k] ?? 0
      const stave = new Stave(x, staveY, width)
      if (k === 0) {
        stave.addClef('treble').addKeySignature(keySpec)
        if (lineIndex === 0) stave.addTimeSignature(timeSpec)
      }
      if (m === measures.length - 1) stave.setEndBarType(BarlineType.END)
      stave.setContext(ctx)
      const built = builtMeasures[m] ?? buildMeasure(measure, input, continues)
      built.voice.setStave(stave)
      built.notes.forEach((note) => note.setStave(stave))
      built.formatter.formatToStave([built.voice], stave)
      drawn.push({ stave, built, measure })
      x += width
    })
    totalWidth = Math.max(totalWidth, x)

    const first = drawn[0]?.stave
    const staffTop = first ? first.getYForLine(0) : staveY
    const staffBottom = first ? first.getYForLine(4) : staveY
    let lowest = staffBottom
    for (const { built } of drawn) {
      for (const note of built.notes) {
        const box = note.getBoundingBox()
        lowest = Math.max(lowest, box.getY() + box.getH())
      }
    }
    let row = lowest + 16
    const arrowY = input.rows.arrows ? row + ROW / 2 : row
    if (input.rows.arrows) row += ROW
    const labelY = input.rows.labels ? row + ROW / 2 : row
    if (input.rows.labels) row += ROW
    const bottom = row + LINE_GAP

    for (const { stave, built, measure } of drawn) {
      stave.draw()
      built.voice.draw(ctx, stave)
      built.beams.forEach((b) => b.setContext(ctx).draw())
      built.notes.forEach((note, i) => {
        const index = measure[i]?.index
        if (index !== undefined) notesByIndex.set(index, { note, line: lineIndex })
      })
    }

    // Note centres and tap bounds (halfway to the neighbours on this line).
    const lineNotes = drawn.flatMap(({ built, measure }) =>
      built.notes.map((note, i) => ({
        index: measure[i]?.index ?? 0,
        x: (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2,
      })),
    )
    const lineLeft = first ? first.getNoteStartX() - 4 : 0
    lineNotes.forEach((n, i) => {
      const prev = lineNotes[i - 1]
      const next = lineNotes[i + 1]
      allNotes.push({
        index: n.index,
        line: lineIndex,
        x: n.x,
        left: prev ? (prev.x + n.x) / 2 : Math.max(lineLeft, n.x - 24),
        right: next ? (n.x + next.x) / 2 : Math.min(x, n.x + 24),
      })
    })

    lines.push({ top, bottom, staffTop, staffBottom, chordY: top + 13, arrowY, labelY })
    y = bottom
  })

  // Ties: within a line as one arc; across a line break as two half arcs.
  input.events.forEach((event, index) => {
    if (event.kind !== 'note' || !event.tieToNext || !continues[index + 1]) return
    const from = notesByIndex.get(index)
    const to = notesByIndex.get(index + 1)
    if (!from || !to) return
    const indexes = event.pitches.map((_, k) => k)
    if (from.line === to.line) {
      new StaveTie({
        firstNote: from.note,
        lastNote: to.note,
        firstIndexes: indexes,
        lastIndexes: indexes,
      })
        .setContext(ctx)
        .draw()
    } else {
      new StaveTie({
        firstNote: from.note,
        lastNote: null,
        firstIndexes: indexes,
        lastIndexes: indexes,
      })
        .setContext(ctx)
        .draw()
      new StaveTie({
        firstNote: null,
        lastNote: to.note,
        firstIndexes: indexes,
        lastIndexes: indexes,
      })
        .setContext(ctx)
        .draw()
    }
  })

  const height = Math.ceil(y)
  const width = Math.ceil(Math.max(totalWidth, 1)) + 1
  renderer.resize(width, height)
  return {
    width,
    height,
    measures: measures.length,
    lines,
    notes: allNotes.sort((a, b) => a.index - b.index),
    ms: performance.now() - started,
  }
}
