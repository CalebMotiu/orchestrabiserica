/**
 * E10-02 — A light MusicXML reader (score-partwise): parts, measures, notes with
 * ties, rests, chord symbols (<harmony>), tempo marks and repeats expanded into one
 * linear play order. Rendering is left to OpenSheetMusicDisplay; this is the data
 * for playback, scrolling and the instrument visuals.
 *
 * Works with the browser's DOMParser or any compatible one (the manifest script in
 * Node passes @xmldom/xmldom), so no querySelector: plain child walking only.
 */
import { formatChordSymbol, parseChordSymbol } from '@/core/chords'
import type { Alter, Pitch, Step } from '@/core/pitch'
import { parseKey } from '@/core/scales'
import type {
  PlayMeasure,
  ScoreChord,
  ScoreEvent,
  ScoreInstrument,
  ScoreModel,
  ScorePart,
  ScoreTempo,
} from './model'

export interface XmlParser {
  parseFromString(text: string, type: string): Document
}

export class ScoreParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ScoreParseError'
  }
}

type El = Element

const kids = (el: El, name?: string): El[] =>
  Array.from(el.childNodes).filter(
    (n): n is El => n.nodeType === 1 && (!name || (n as El).nodeName === name),
  )
const child = (el: El | undefined, name: string): El | undefined =>
  el ? kids(el, name)[0] : undefined
const text = (el: El | undefined, name?: string): string | undefined => {
  const target = name ? child(el, name) : el
  const value = target?.textContent?.trim()
  return value ? value : undefined
}
const num = (el: El | undefined, name: string): number | undefined => {
  const value = text(el, name)
  const n = value === undefined ? NaN : Number(value)
  return Number.isFinite(n) ? n : undefined
}

/** Lower case, no diacritics: 'Mandolină' → 'mandolina'. */
export const plain = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Part name → instrument ("mandolin"/"mandolină", "guitar"/"chitară"); null otherwise. */
export function instrumentOfPart(name: string): ScoreInstrument | null {
  const n = plain(name)
  if (n.includes('mandolin')) return 'mandolin'
  if (n.includes('guitar') || n.includes('chitar')) return 'guitar'
  return null
}

const MAJOR_KEYS = [
  'Cb',
  'Gb',
  'Db',
  'Ab',
  'Eb',
  'Bb',
  'F',
  'C',
  'G',
  'D',
  'A',
  'E',
  'B',
  'F#',
  'C#',
]
const MINOR_KEYS = [
  'Abm',
  'Ebm',
  'Bbm',
  'Fm',
  'Cm',
  'Gm',
  'Dm',
  'Am',
  'Em',
  'Bm',
  'F#m',
  'C#m',
  'G#m',
  'D#m',
  'A#m',
]

/** Key in letters from the key signature: (1, major) → 'G', (0, minor) → 'Am'. */
export function keyFromFifths(fifths: number, mode?: string): string | null {
  if (!Number.isInteger(fifths) || fifths < -7 || fifths > 7) return null
  const minor = mode === 'minor'
  const name = (minor ? MINOR_KEYS : MAJOR_KEYS)[fifths + 7]
  return name ?? null
}

const KIND_SUFFIX: Record<string, string> = {
  major: '',
  minor: 'm',
  dominant: '7',
  'major-seventh': 'maj7',
  'minor-seventh': 'm7',
  diminished: 'dim',
}

/** Chord symbol of a <harmony> element. */
function chordOf(h: El): { symbol: string; known: boolean } {
  const root = child(h, 'root')
  const step = text(root, 'root-step') ?? '?'
  const alter = num(root, 'root-alter') ?? 0
  const accidental = alter > 0 ? '#' : alter < 0 ? 'b' : ''
  const kind = text(h, 'kind') ?? 'major'
  const suffix = KIND_SUFFIX[kind]
  const raw = `${step}${accidental}${suffix ?? `(${kind})`}`
  if (suffix === undefined) return { symbol: raw, known: false }
  try {
    return {
      symbol: formatChordSymbol(parseChordSymbol(`${step}${accidental}${suffix}`)),
      known: true,
    }
  } catch {
    return { symbol: raw, known: false }
  }
}

function pitchOf(note: El): Pitch | undefined {
  const p = child(note, 'pitch')
  if (!p) return undefined
  const step = text(p, 'step') as Step | undefined
  const octave = num(p, 'octave')
  if (!step || octave === undefined) return undefined
  return { step, alter: (num(p, 'alter') ?? 0) as Alter, octave }
}

const samePitch = (a: Pitch, b: Pitch) =>
  a.step === b.step && a.alter === b.alter && a.octave === b.octave

interface RawEvent {
  at: number
  beats: number
  pitches: Pitch[]
  tieStop: boolean[]
  tieStart: boolean[]
}

interface RawMeasure {
  number: string
  beats: number
  events: RawEvent[]
  chords: { at: number; symbol: string; known: boolean }[]
  tempos: { at: number; bpm: number }[]
  label?: string
  repeatForward: boolean
  repeatBackward?: { times: number }
  ending?: { numbers: number[]; start: boolean; stop: boolean }
}

interface RawPart {
  id: string
  name: string
  measures: RawMeasure[]
  warnings: string[]
}

function readPart(
  part: El,
  names: Map<string, string>,
  timeSigOut: { value?: string; key?: string | null },
): RawPart {
  const id = part.getAttribute('id') ?? '?'
  const out: RawPart = { id, name: names.get(id) ?? id, measures: [], warnings: [] }
  let divisions = 1
  let beatsPerMeasure = 4
  let beatType = 4
  for (const measure of kids(part, 'measure')) {
    const number = measure.getAttribute('number') ?? String(out.measures.length + 1)
    const raw: RawMeasure = {
      number,
      beats: 0,
      events: [],
      chords: [],
      tempos: [],
      repeatForward: false,
    }
    let pos = 0
    let max = 0
    let last: RawEvent | undefined
    for (const node of kids(measure)) {
      switch (node.nodeName) {
        case 'attributes': {
          divisions = num(node, 'divisions') ?? divisions
          const time = child(node, 'time')
          if (time) {
            beatsPerMeasure = num(time, 'beats') ?? beatsPerMeasure
            beatType = num(time, 'beat-type') ?? beatType
            timeSigOut.value ??= `${beatsPerMeasure}/${beatType}`
          }
          const key = child(node, 'key')
          if (key && timeSigOut.key === undefined) {
            timeSigOut.key = keyFromFifths(num(key, 'fifths') ?? 0, text(key, 'mode'))
          }
          break
        }
        case 'direction': {
          const sound = child(node, 'sound')
          const tempo = sound ? Number(sound.getAttribute('tempo')) : NaN
          if (Number.isFinite(tempo) && tempo > 0)
            raw.tempos.push({ at: pos / divisions, bpm: tempo })
          const type = child(node, 'direction-type')
          const mark = text(child(type, 'rehearsal') ?? child(type, 'words'))
          if (mark && !raw.label) raw.label = mark
          break
        }
        case 'sound': {
          const tempo = Number(node.getAttribute('tempo'))
          if (Number.isFinite(tempo) && tempo > 0)
            raw.tempos.push({ at: pos / divisions, bpm: tempo })
          break
        }
        case 'harmony': {
          const chord = chordOf(node)
          if (!chord.known)
            out.warnings.push(`Acord necunoscut „${chord.symbol}” (măsura ${number})`)
          raw.chords.push({ at: pos / divisions, ...chord })
          break
        }
        case 'barline': {
          const repeat = child(node, 'repeat')
          if (repeat) {
            if (repeat.getAttribute('direction') === 'forward') raw.repeatForward = true
            else raw.repeatBackward = { times: Number(repeat.getAttribute('times')) || 2 }
          }
          const ending = child(node, 'ending')
          if (ending) {
            const numbers = (ending.getAttribute('number') ?? '')
              .split(/[,\s]+/)
              .map(Number)
              .filter((n) => Number.isInteger(n) && n > 0)
            const type = ending.getAttribute('type')
            raw.ending = {
              numbers: raw.ending?.numbers.length ? raw.ending.numbers : numbers,
              start: raw.ending?.start || type === 'start',
              stop: raw.ending?.stop || type === 'stop' || type === 'discontinue',
            }
          }
          break
        }
        case 'backup':
          pos -= num(node, 'duration') ?? 0
          break
        case 'forward':
          pos += num(node, 'duration') ?? 0
          break
        case 'note': {
          if (child(node, 'grace')) break
          const duration = num(node, 'duration') ?? 0
          const pitch = pitchOf(node)
          const isChordTone = !!child(node, 'chord')
          const ties = kids(node, 'tie').map((t) => t.getAttribute('type'))
          if (isChordTone && last && pitch) {
            last.pitches.push(pitch)
            last.tieStop.push(ties.includes('stop'))
            last.tieStart.push(ties.includes('start'))
            break
          }
          const event: RawEvent = {
            at: pos / divisions,
            beats: duration / divisions,
            pitches: pitch ? [pitch] : [],
            tieStop: pitch ? [ties.includes('stop')] : [],
            tieStart: pitch ? [ties.includes('start')] : [],
          }
          if (!child(node, 'rest') && !pitch) {
            out.warnings.push(`Notă fără înălțime (măsura ${number})`)
          }
          raw.events.push(event)
          last = event
          pos += duration
          max = Math.max(max, pos)
          break
        }
        default:
          break
      }
    }
    // Measure length: what the notes fill, but at least the time signature says.
    raw.beats = Math.max(max / divisions, (beatsPerMeasure * 4) / beatType)
    // A short last measure (pickup at the end, or a pickup at the start) keeps its real length.
    if (max / divisions < (beatsPerMeasure * 4) / beatType && max > 0) raw.beats = max / divisions
    out.measures.push(raw)
  }
  return out
}

/** The order the measures are played in: repeats (with `times`) and numbered endings. */
export function playOrder(measures: readonly RawMeasureLike[]): number[] {
  const order: number[] = []
  let i = 0
  let start = 0
  let pass = 1
  const played = new Map<number, number>()
  let guard = 0
  while (i < measures.length && guard++ < measures.length * 50) {
    const m = measures[i] as RawMeasureLike
    if (m.repeatForward && start !== i) {
      start = i
      pass = 1
    }
    if (m.ending?.start && !m.ending.numbers.includes(pass)) {
      // Skip this ending: up to and including the measure that closes it.
      let j = i
      while (j < measures.length && !(measures[j] as RawMeasureLike).ending?.stop) j++
      i = j + 1
      continue
    }
    order.push(i)
    if (m.repeatBackward) {
      const done = (played.get(i) ?? 0) + 1
      if (done < m.repeatBackward.times) {
        played.set(i, done)
        pass = done + 1
        i = start
        continue
      }
      played.delete(i)
      pass = 1
      start = i + 1
    }
    i++
  }
  return order
}

type RawMeasureLike = Pick<RawMeasure, 'repeatForward' | 'repeatBackward' | 'ending'>

/** Notes tied to the next one become a single longer event. */
function mergeTies(
  events: ScoreEvent[],
  tieStart: WeakMap<ScoreEvent, boolean[]>,
  tieStop: WeakMap<ScoreEvent, boolean[]>,
): ScoreEvent[] {
  const out: ScoreEvent[] = []
  let open: ScoreEvent[] = []
  const sameNotes = (a: ScoreEvent, b: ScoreEvent) =>
    a.pitches.length === b.pitches.length &&
    b.pitches.every((p, k) => a.pitches[k] && samePitch(a.pitches[k] as Pitch, p))
  for (const event of events) {
    const stops = tieStop.get(event) ?? []
    const starts = tieStart.get(event) ?? []
    const target =
      stops.length > 0 && stops.every(Boolean)
        ? open.find(
            (o) => Math.abs(o.startBeat + o.beats - event.startBeat) < 1e-6 && sameNotes(o, event),
          )
        : undefined
    if (target) {
      target.beats += event.beats
      open = open.filter((o) => o !== target)
      if (starts.some(Boolean)) open.push(target)
      continue
    }
    out.push(event)
    if (starts.some(Boolean)) open.push(event)
  }
  return out
}

export interface ParseOptions {
  parser?: XmlParser
  /** Used when the file has no title. */
  fallbackTitle?: string
  /** Play repeats and endings (default) or each written measure once. */
  expandRepeats?: boolean
}

export function parseScore(xml: string, options: ParseOptions = {}): ScoreModel {
  const parser = options.parser ?? new DOMParser()
  const doc = parser.parseFromString(xml, 'application/xml')
  const root = doc.documentElement
  if (!root || doc.getElementsByTagName('parsererror').length > 0) {
    throw new ScoreParseError('Fișierul nu e un MusicXML valid (XML stricat).')
  }
  if (root.nodeName !== 'score-partwise') {
    throw new ScoreParseError(
      root.nodeName === 'score-timewise'
        ? 'Formatul „score-timewise” nu e acceptat; exportă partitura ca MusicXML obișnuit.'
        : 'Fișierul nu e un MusicXML (lipsește <score-partwise>).',
    )
  }

  const orderOf = (measures: readonly RawMeasure[]) =>
    options.expandRepeats === false ? measures.map((_, i) => i) : playOrder(measures)
  const names = new Map<string, string>()
  for (const sp of kids(child(root, 'part-list') ?? root, 'score-part')) {
    names.set(sp.getAttribute('id') ?? '', text(sp, 'part-name') ?? sp.getAttribute('id') ?? '')
  }
  const warnings: string[] = []
  const meta: { value?: string; key?: string | null } = {}
  const rawParts = kids(root, 'part').map((p) => readPart(p, names, meta))
  if (rawParts.length === 0) throw new ScoreParseError('Partitura nu are nicio parte (<part>).')
  const firstMeasures = rawParts[0]?.measures ?? []
  if (firstMeasures.length === 0) throw new ScoreParseError('Partitura nu are nicio măsură.')

  const parts: ScorePart[] = rawParts.map((raw) => {
    warnings.push(...raw.warnings)
    const instrument = instrumentOfPart(raw.name)
    if (!instrument)
      warnings.push(`Partea „${raw.name}” nu se potrivește cu mandolina sau chitara.`)
    const order = orderOf(raw.measures)
    const measures: PlayMeasure[] = []
    const events: ScoreEvent[] = []
    const chords: ScoreChord[] = []
    const tieStart = new WeakMap<ScoreEvent, boolean[]>()
    const tieStop = new WeakMap<ScoreEvent, boolean[]>()
    let beat = 0
    order.forEach((src, playIndex) => {
      const m = raw.measures[src] as RawMeasure
      measures.push({
        number: m.number,
        source: src,
        startBeat: beat,
        beats: m.beats,
        ...(m.label ? { label: m.label } : {}),
      })
      for (const e of m.events) {
        const event: ScoreEvent = {
          startBeat: beat + e.at,
          beats: e.beats,
          pitches: e.pitches,
          measure: playIndex,
        }
        tieStop.set(event, e.tieStop)
        tieStart.set(event, e.tieStart)
        events.push(event)
      }
      for (const c of m.chords)
        chords.push({ startBeat: beat + c.at, symbol: c.symbol, known: c.known })
      beat += m.beats
    })
    events.sort((a, b) => a.startBeat - b.startBeat)
    const merged = mergeTies(events, tieStart, tieStop)
    return {
      id: raw.id,
      name: raw.name,
      instrument,
      measures,
      events: merged,
      chords,
      totalBeats: beat,
      hasNotes: merged.some((e) => e.pitches.length > 0),
      hasChords: chords.length > 0,
    }
  })

  // Tempo marks of the first part, mapped into the play order.
  const first = rawParts[0] as RawPart
  const tempos: ScoreTempo[] = []
  const order = orderOf(first.measures)
  let beat = 0
  for (const src of order) {
    const m = first.measures[src] as RawMeasure
    for (const t of m.tempos) tempos.push({ startBeat: beat + t.at, bpm: t.bpm })
    beat += m.beats
  }

  const title =
    text(child(root, 'work'), 'work-title') ?? text(root, 'movement-title') ?? options.fallbackTitle
  const ident = child(root, 'identification')
  const creators = ident ? kids(ident, 'creator') : []
  const composer = creators.find((c) => c.getAttribute('type') === 'composer')
  const arranger = creators.find((c) => c.getAttribute('type') === 'arranger')
  const subtitle = ident
    ? kids(child(ident, 'miscellaneous') ?? ident, 'miscellaneous-field').find(
        (f) => f.getAttribute('name') === 'subtitle',
      )
    : undefined
  if (!title) warnings.push('Partitura nu are titlu.')
  const key = meta.key ?? null
  if (key) {
    try {
      parseKey(key)
    } catch {
      warnings.push(`Tonalitate necunoscută: ${key}`)
    }
  }

  return {
    title: title ?? 'Fără titlu',
    ...(text(subtitle) ? { subtitle: text(subtitle) } : {}),
    ...(text(composer ?? arranger) ? { composer: text(composer ?? arranger) } : {}),
    key,
    timeSig: meta.value ?? '4/4',
    bpm: tempos[0]?.bpm ?? 80,
    tempos,
    parts,
    warnings,
  }
}
