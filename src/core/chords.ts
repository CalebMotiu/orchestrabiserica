/**
 * E3-04 — Chords, scale degrees and transposition. Pure TypeScript, no React.
 *
 * A chord is a root (spelled note name) plus a quality. Chord symbols use
 * letters (C, F#m7, Bb); Roman numerals give the scale degree in a key.
 */
import { ro } from '../i18n/ro'
import { nameLetter, nameRo, STEPS, toMidi, type Alter, type Step } from './pitch'
import {
  addInterval,
  degreeOf,
  intervalBetween,
  scaleOfKey,
  type IntervalName,
  type Key,
  type PitchClass,
} from './scales'

export type ChordQuality = 'maj' | 'min' | '7' | 'maj7' | 'm7' | 'dim'

export interface Chord {
  root: PitchClass
  quality: ChordQuality
}

/** Intervals above the root for each quality. */
export const CHORD_FORMULAS: Record<ChordQuality, readonly IntervalName[]> = {
  maj: ['P1', 'M3', 'P5'],
  min: ['P1', 'm3', 'P5'],
  '7': ['P1', 'M3', 'P5', 'm7'],
  maj7: ['P1', 'M3', 'P5', 'M7'],
  m7: ['P1', 'm3', 'P5', 'm7'],
  dim: ['P1', 'm3', 'd5'],
}

/** Canonical symbol suffix for each quality. */
const SUFFIX: Record<ChordQuality, string> = {
  maj: '',
  min: 'm',
  '7': '7',
  maj7: 'maj7',
  m7: 'm7',
  dim: 'dim',
}

/** Accepted suffix spellings when parsing. */
const SUFFIX_INPUT: Record<string, ChordQuality> = {
  '': 'maj',
  m: 'min',
  min: 'min',
  '7': '7',
  maj7: 'maj7',
  M7: 'maj7',
  Δ7: 'maj7',
  m7: 'm7',
  min7: 'm7',
  dim: 'dim',
  '°': 'dim',
}

const SYMBOL_RE = /^([A-G])(#|♯|b|♭)?(.*)$/u

const pitchClassOf = (pc: PitchClass) => toMidi({ ...pc, octave: 4 })
const mod12 = (n: number) => ((n % 12) + 12) % 12

/** Parses a chord symbol: 'C', 'Am', 'F#m7', 'Bb', 'G7', 'Cmaj7', 'Bdim', 'B°'. Throws on invalid input. */
export function parseChordSymbol(text: string): Chord {
  const match = SYMBOL_RE.exec(text.trim())
  const quality = match ? SUFFIX_INPUT[match[3] ?? ''] : undefined
  if (!match || !quality) throw new SyntaxError(`Invalid chord symbol: "${text}"`)
  const accidental = match[2] ?? ''
  const alter: Alter = accidental === '#' || accidental === '♯' ? 1 : accidental ? -1 : 0
  return { root: { step: match[1] as Step, alter }, quality }
}

/** Canonical ASCII symbol: 'F#m7', 'Bb', 'Bdim'. Inverse of parseChordSymbol. */
export function formatChordSymbol(chord: Chord): string {
  return nameLetter({ ...chord.root, octave: 4 }) + SUFFIX[chord.quality]
}

/** Symbol for display, with real accidentals: 'F♯m7', 'B♭'. */
export function displayChordSymbol(chord: Chord): string {
  return formatChordSymbol(chord)
    .replace(/^([A-G])#/, '$1♯')
    .replace(/^([A-G])b/, '$1♭')
}

/** Romanian name: 'Do major', 'La minor', 'Sol cu septimă', 'Si micșorat'. */
export function chordNameRo(chord: Chord): string {
  return `${nameRo({ ...chord.root, octave: 4 })} ${ro.chordQualities[chord.quality]}`
}

/** Notes of the chord from the root up, spelled correctly: D7 → D F# A C. */
export function chordTones(chord: Chord): PitchClass[] {
  const root = { ...chord.root, octave: 4 }
  return CHORD_FORMULAS[chord.quality].map((interval) => {
    const { step, alter } = addInterval(root, interval)
    return { step, alter }
  })
}

// ---------------------------------------------------------------- degrees

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const
const LOWER_CASE: ReadonlySet<ChordQuality> = new Set(['min', 'm7', 'dim'])
const ROMAN_SUFFIX: Record<ChordQuality, string> = {
  maj: '',
  min: '',
  '7': '7',
  maj7: 'maj7',
  m7: '7',
  dim: '°',
}

function romanFor(degree: number, quality: ChordQuality): string {
  const numeral = ROMAN[degree - 1] ?? '?'
  return (LOWER_CASE.has(quality) ? numeral.toLowerCase() : numeral) + ROMAN_SUFFIX[quality]
}

/** Roman numeral of a chord in a key (G7 in C → 'V7', Bdim in C → 'vii°'); null if the root is not in the key. */
export function romanNumeral(chord: Chord, key: Key): string | null {
  const degree = degreeOf({ ...chord.root, octave: 4 }, key)
  return degree === null ? null : romanFor(degree, chord.quality)
}

/** Quality of the chord built by stacking scale thirds on one degree. */
function stackedQuality(
  third: IntervalName | null,
  fifth: IntervalName | null,
  seventh?: IntervalName | null,
): ChordQuality {
  if (seventh === undefined) {
    if (third === 'M3' && fifth === 'P5') return 'maj'
    if (third === 'm3' && fifth === 'P5') return 'min'
    if (third === 'm3' && fifth === 'd5') return 'dim'
  } else {
    if (third === 'M3' && fifth === 'P5' && seventh === 'M7') return 'maj7'
    if (third === 'M3' && fifth === 'P5' && seventh === 'm7') return '7'
    if (third === 'm3' && fifth === 'P5' && seventh === 'm7') return 'm7'
  }
  throw new RangeError('Unsupported diatonic chord quality')
}

export interface DiatonicChord {
  degree: number
  roman: string
  chord: Chord
  symbol: string
}

/**
 * The seven triads of a key, built from its scale: in a major key
 * I ii iii IV V vi vii°, in C = C Dm Em F G Am Bdim.
 */
export function diatonicChords(key: Key): DiatonicChord[] {
  const scale = [...scaleOfKey(key, 3).slice(0, 7), ...scaleOfKey(key, 4).slice(0, 7)]
  return Array.from({ length: 7 }, (_, i) => {
    const [root, third, fifth] = [scale[i], scale[i + 2], scale[i + 4]]
    if (!root || !third || !fifth) throw new RangeError('scale too short')
    const quality = stackedQuality(intervalBetween(root, third), intervalBetween(root, fifth))
    const chord: Chord = { root: { step: root.step, alter: root.alter }, quality }
    return {
      degree: i + 1,
      roman: romanFor(i + 1, quality),
      chord,
      symbol: formatChordSymbol(chord),
    }
  })
}

/** The four-note chords of a key: in C = Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 (vii is skipped as half-diminished). */
export function diatonicSeventhChords(key: Key): DiatonicChord[] {
  const scale = [...scaleOfKey(key, 3).slice(0, 7), ...scaleOfKey(key, 4).slice(0, 7)]
  const out: DiatonicChord[] = []
  for (let i = 0; i < 7; i++) {
    const [root, third, fifth, seventh] = [scale[i], scale[i + 2], scale[i + 4], scale[i + 6]]
    if (!root || !third || !fifth || !seventh) continue
    let quality: ChordQuality
    try {
      quality = stackedQuality(
        intervalBetween(root, third),
        intervalBetween(root, fifth),
        intervalBetween(root, seventh),
      )
    } catch {
      continue // half-diminished (m7♭5) is not in our quality list
    }
    const chord: Chord = { root: { step: root.step, alter: root.alter }, quality }
    out.push({
      degree: i + 1,
      roman: romanFor(i + 1, quality),
      chord,
      symbol: formatChordSymbol(chord),
    })
  }
  return out
}

// ---------------------------------------------------------------- transposition

/**
 * Moves a chord from one key to another, keeping its function: V7 in C (G7)
 * becomes V7 in G (D7). Spelling follows the letters, so it works for
 * chromatic chords too (E7 in C → B7 in G).
 */
export function transposeChord(chord: Chord, fromKey: Key, toKey: Key): Chord {
  const letterShift = STEPS.indexOf(toKey.tonic.step) - STEPS.indexOf(fromKey.tonic.step)
  const semitoneShift = pitchClassOf(toKey.tonic) - pitchClassOf(fromKey.tonic)
  const step = STEPS[(((STEPS.indexOf(chord.root.step) + letterShift) % 7) + 7) % 7] as Step
  const target = mod12(pitchClassOf(chord.root) + semitoneShift)
  let alter = mod12(target - pitchClassOf({ step, alter: 0 }))
  if (alter > 6) alter -= 12
  if (alter < -2 || alter > 2)
    throw new RangeError(`Cannot spell ${formatChordSymbol(chord)} in the new key`)
  return { root: { step, alter: alter as Alter }, quality: chord.quality }
}

/** Transposes a list of chord symbols: ['C','F','G','C'] from C to G → ['G','C','D','G']. */
export function transposeProgression(
  symbols: readonly string[],
  fromKey: Key,
  toKey: Key,
): string[] {
  return symbols.map((s) => formatChordSymbol(transposeChord(parseChordSymbol(s), fromKey, toKey)))
}
