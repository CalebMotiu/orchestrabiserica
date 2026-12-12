/**
 * E3-06 — Guitar chord shape library. Pure TypeScript, no React.
 *
 * Arrays are indexed like the guitar config in instruments.ts:
 * index 0 = low E string … index 5 = high E string.
 */
import { formatChordSymbol, parseChordSymbol, chordTones, type Chord } from './chords'
import { INSTRUMENT_CONFIGS, pitchAt } from './instruments'
import { toMidi, type Pitch } from './pitch'

/** 0 = open or not played, 1 = index, 2 = middle, 3 = ring, 4 = little finger. */
export type Finger = 0 | 1 | 2 | 3 | 4
export type FretValue = number | 'x'

export interface Barre {
  fret: number
  /** String indices covered by the barre, inclusive (from ≤ to). */
  from: number
  to: number
}

export type ShapeVariant = 'open' | 'easy' | 'mini' | 'barre'

export interface ChordShape {
  /** Canonical chord symbol, e.g. 'F', 'C#m'. */
  symbol: string
  variant: ShapeVariant
  frets: readonly FretValue[]
  fingers: readonly Finger[]
  barre?: Barre
  /** First fret shown in the diagram (1 for shapes near the nut). */
  baseFret: number
}

const GUITAR = INSTRUMENT_CONFIGS.guitar
const STRING_COUNT = GUITAR.strings.length
/** Diagrams show 4 frets; shapes that fit in frets 1–4 start the diagram at the nut. */
const DIAGRAM_FRETS = 4

function baseFretOf(frets: readonly FretValue[]): number {
  const fretted = frets.filter((f): f is number => f !== 'x' && f > 0)
  if (fretted.length === 0 || Math.max(...fretted) <= DIAGRAM_FRETS) return 1
  return Math.min(...fretted)
}

function shape(
  symbol: string,
  variant: ShapeVariant,
  frets: FretValue[],
  fingers: Finger[],
  barre?: Barre,
): ChordShape {
  return {
    symbol,
    variant,
    frets,
    fingers,
    ...(barre ? { barre } : {}),
    baseFret: baseFretOf(frets),
  }
}

const x = 'x' as const

/** Hand-written shapes for the guitar curriculum. The first shape of a symbol is its default. */
export const CHORD_SHAPES: readonly ChordShape[] = [
  shape('Em', 'open', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]),
  shape('Am', 'open', [x, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]),
  shape('E', 'open', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]),
  shape('A', 'open', [x, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]),
  shape('D', 'open', [x, x, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]),
  shape('Dm', 'open', [x, x, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]),
  shape('G', 'open', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]),
  shape('G', 'easy', [x, x, 0, 0, 0, 3], [0, 0, 0, 0, 0, 1]),
  shape('C', 'open', [x, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]),
  shape('G7', 'open', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]),
  shape('A7', 'open', [x, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]),
  shape('D7', 'open', [x, x, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]),
  shape('E7', 'open', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]),
  shape('C7', 'open', [x, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]),
  shape('F', 'mini', [x, x, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1], { fret: 1, from: 4, to: 5 }),
  shape('F', 'barre', [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], { fret: 1, from: 0, to: 5 }),
  shape('Bm', 'barre', [x, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], { fret: 2, from: 1, to: 5 }),
]

// ---------------------------------------------------------------- movable barre shapes

export type BarreForm = 'E' | 'A'
const LOW_E = 0
const A_STRING = 1
const LOWEST_BARRE_FRET = 1
const HIGHEST_BARRE_FRET = 12

/** Fret where the root sits on the given open string (1–12; open string → 12). */
function rootFret(chord: Chord, string: number): number {
  const open = GUITAR.strings[string]
  if (!open) throw new RangeError(`no string ${string}`)
  const diff = (((toMidi({ ...chord.root, octave: 4 }) - toMidi(open)) % 12) + 12) % 12
  return diff === 0 ? 12 : diff
}

/**
 * Movable barre shape for any major or minor chord.
 * E-form: root on the low E string (the open E / Em shape moved up).
 * A-form: root on the A string (the open A / Am shape moved up).
 */
export function barreShape(symbol: string, form: BarreForm): ChordShape {
  const chord = parseChordSymbol(symbol)
  if (chord.quality !== 'maj' && chord.quality !== 'min') {
    throw new RangeError(`Barre generator supports major and minor chords, not ${symbol}`)
  }
  const minor = chord.quality === 'min'
  const canonical = formatChordSymbol(chord)
  if (form === 'E') {
    const r = rootFret(chord, LOW_E)
    return shape(
      canonical,
      'barre',
      minor ? [r, r + 2, r + 2, r, r, r] : [r, r + 2, r + 2, r + 1, r, r],
      minor ? [1, 3, 4, 1, 1, 1] : [1, 3, 4, 2, 1, 1],
      { fret: r, from: 0, to: 5 },
    )
  }
  const r = rootFret(chord, A_STRING)
  return shape(
    canonical,
    'barre',
    minor ? [x, r, r + 2, r + 2, r + 1, r] : [x, r, r + 2, r + 2, r + 2, r],
    minor ? [0, 1, 3, 4, 2, 1] : [0, 1, 2, 3, 4, 1],
    { fret: r, from: 1, to: 5 },
  )
}

/** Every known shape for a symbol: library shapes first, then E- and A-form barres (lowest fret first). */
export function shapesFor(symbol: string): ChordShape[] {
  const chord = parseChordSymbol(symbol)
  const canonical = formatChordSymbol(chord)
  const library = CHORD_SHAPES.filter((s) => s.symbol === canonical)
  if (chord.quality !== 'maj' && chord.quality !== 'min') return library
  const barres = (['E', 'A'] as const)
    .map((form) => barreShape(canonical, form))
    .filter(
      (b) =>
        (b.barre?.fret ?? 0) >= LOWEST_BARRE_FRET && (b.barre?.fret ?? 0) <= HIGHEST_BARRE_FRET,
    )
    .filter((b) => !library.some((l) => l.frets.join() === b.frets.join()))
    .sort((a, b) => (a.barre?.fret ?? 0) - (b.barre?.fret ?? 0))
  return [...library, ...barres]
}

/**
 * The shape to show for a chord: the curriculum shape if there is one,
 * otherwise the lowest movable barre. Undefined for qualities with no shape.
 */
export function shapeFor(symbol: string, variant?: ShapeVariant): ChordShape | undefined {
  const all = shapesFor(symbol)
  return variant ? all.find((s) => s.variant === variant) : all[0]
}

// ---------------------------------------------------------------- validation

/** Sounding pitches of a shape, low string first (muted strings skipped). */
export function soundingPitches(s: ChordShape): Pitch[] {
  return s.frets.flatMap((fret, string) => (fret === 'x' ? [] : [pitchAt(string, fret, GUITAR)]))
}

const pitchClass = (p: Pitch) => ((toMidi(p) % 12) + 12) % 12

/**
 * Problems with a shape, or an empty list when it is valid:
 * six strings, every sounding string is a chord tone, the root is present,
 * fingers match frets, and the barre covers only fretted strings at or above it.
 */
export function validateShape(s: ChordShape): string[] {
  const problems: string[] = []
  if (s.frets.length !== STRING_COUNT || s.fingers.length !== STRING_COUNT) {
    return [`${s.symbol}: needs ${STRING_COUNT} frets and fingers`]
  }
  const chord = parseChordSymbol(s.symbol)
  const tones = new Set(chordTones(chord).map((pc) => pitchClass({ ...pc, octave: 4 })))
  const root = pitchClass({ ...chord.root, octave: 4 })
  const sounding = soundingPitches(s).map(pitchClass)

  if (sounding.length < 3) problems.push(`${s.symbol}: fewer than 3 strings sound`)
  sounding.forEach((pc) => {
    if (!tones.has(pc)) problems.push(`${s.symbol}: a string sounds a note outside the chord`)
  })
  if (!sounding.includes(root)) problems.push(`${s.symbol}: root missing`)

  s.frets.forEach((fret, i) => {
    const finger = s.fingers[i] ?? 0
    const fretted = fret !== 'x' && fret > 0
    if (fretted && finger === 0) problems.push(`${s.symbol}: string ${i} fretted with no finger`)
    if (!fretted && finger !== 0)
      problems.push(`${s.symbol}: string ${i} has a finger but is not fretted`)
    if (fret !== 'x' && (fret < 0 || fret > GUITAR.frets))
      problems.push(`${s.symbol}: fret ${fret} out of range`)
  })

  // One finger can only press one fret (unless it is the barre finger on the barre fret).
  const fretByFinger = new Map<Finger, number>()
  s.frets.forEach((fret, i) => {
    const finger = s.fingers[i] ?? 0
    if (finger === 0 || fret === 'x') return
    const seen = fretByFinger.get(finger)
    if (seen !== undefined && seen !== fret)
      problems.push(`${s.symbol}: finger ${finger} on two frets`)
    fretByFinger.set(finger, fret)
  })

  if (s.barre) {
    const { fret, from, to } = s.barre
    if (from > to || from < 0 || to >= STRING_COUNT)
      problems.push(`${s.symbol}: barre strings out of range`)
    for (let i = from; i <= to; i++) {
      const f = s.frets[i]
      if (f === 'x' || f === undefined || f < fret)
        problems.push(`${s.symbol}: barre covers string ${i} wrongly`)
    }
    if (s.frets[from] !== fret || s.frets[to] !== fret)
      problems.push(`${s.symbol}: barre ends must sit on the barre fret`)
  }
  return problems
}
