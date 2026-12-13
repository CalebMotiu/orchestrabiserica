/**
 * E3-05 — Instrument configurations and fretboard mapping. Pure TypeScript, no React.
 *
 * One generic model for every fretted instrument: adding mandola or bass is a
 * new config, not new code.
 *
 * Sounding vs written: guitar and bass are written an octave higher than they
 * sound. All fretboard functions here work with SOUNDING pitches; convert notes
 * read from a staff with writtenToSounding() first.
 */
import { ro, type InstrumentId } from '../i18n/ro'
import { fromMidi, nameRo, parse, toMidi, type Pitch } from './pitch'

export type FrettedInstrumentId = Exclude<InstrumentId, 'piano'>

export interface InstrumentConfig {
  id: FrettedInstrumentId
  nameRo: string
  /** Open strings (sounding), index 0 = lowest string. */
  strings: readonly Pitch[]
  /** 2 for double courses (mandolin family): each "string" is a pair tuned in unison. */
  courses: 1 | 2
  /** Highest fret. */
  frets: number
  /**
   * Last fret of first position, used by lessons. It reaches up to the fret just
   * below the next string's open note, so first position has every chromatic note
   * with no gaps: mandolin (fifths) 6, so Sol♯ on the Re string and Re♯ on the La
   * string are included; guitar 5.
   */
  firstPositionFrets: number
  /** Octaves the written note sits above the sounding note (guitar, bass: 1). */
  notationOctaveShift: number
}

const strings = (...names: string[]) => names.map(parse)

export const INSTRUMENT_CONFIGS: Record<FrettedInstrumentId, InstrumentConfig> = {
  mandolin: {
    id: 'mandolin',
    nameRo: ro.instruments.mandolin,
    strings: strings('G3', 'D4', 'A4', 'E5'),
    courses: 2,
    frets: 17,
    firstPositionFrets: 6,
    notationOctaveShift: 0,
  },
  guitar: {
    id: 'guitar',
    nameRo: ro.instruments.guitar,
    strings: strings('E2', 'A2', 'D3', 'G3', 'B3', 'E4'),
    courses: 1,
    frets: 19,
    firstPositionFrets: 5,
    notationOctaveShift: 1,
  },
  mandola: {
    id: 'mandola',
    nameRo: ro.instruments.mandola,
    strings: strings('C3', 'G3', 'D4', 'A4'),
    courses: 2,
    frets: 17,
    firstPositionFrets: 6,
    notationOctaveShift: 0,
  },
  bass: {
    id: 'bass',
    nameRo: ro.instruments.bass,
    strings: strings('E1', 'A1', 'D2', 'G2'),
    courses: 1,
    frets: 20,
    firstPositionFrets: 5,
    notationOctaveShift: 1,
  },
}

export function getInstrumentConfig(id: FrettedInstrumentId): InstrumentConfig {
  return INSTRUMENT_CONFIGS[id]
}

/** Fret range lessons show for first position: [0, 6] on mandolin, [0, 5] on guitar. */
export function firstPositionRange(instrument: InstrumentConfig): [number, number] {
  return [0, instrument.firstPositionFrets]
}

/** A place on the fretboard. `string` is the index in config.strings (0 = lowest). */
export interface FretPosition {
  string: number
  fret: number
}

const shiftOctave = (pitch: Pitch, octaves: number): Pitch => ({
  ...pitch,
  octave: pitch.octave + octaves,
})

/** Note as written on the staff → note that actually sounds (guitar written C5 → C4). */
export function writtenToSounding(written: Pitch, instrument: InstrumentConfig): Pitch {
  return shiftOctave(written, -instrument.notationOctaveShift)
}

/** Sounding note → note as written on the staff (guitar sounding E2 → written E3). */
export function soundingToWritten(sounding: Pitch, instrument: InstrumentConfig): Pitch {
  return shiftOctave(sounding, instrument.notationOctaveShift)
}

function assertString(string: number, instrument: InstrumentConfig): Pitch {
  const open = instrument.strings[string]
  if (!Number.isInteger(string) || !open) {
    throw new RangeError(`${instrument.id} has no string ${string}`)
  }
  return open
}

/** Sounding pitch at a string and fret, spelled with sharps unless preferSharps is false. */
export function pitchAt(
  string: number,
  fret: number,
  instrument: InstrumentConfig,
  preferSharps = true,
): Pitch {
  const open = assertString(string, instrument)
  if (!Number.isInteger(fret) || fret < 0 || fret > instrument.frets) {
    throw new RangeError(`${instrument.id} has no fret ${fret}`)
  }
  return fromMidi(toMidi(open) + fret, preferSharps)
}

/**
 * Every place a sounding pitch can be played, up to maxFret, sorted by fret
 * (lowest first) then by string. Enharmonic spellings give the same places.
 */
export function positionsOf(
  pitch: Pitch,
  instrument: InstrumentConfig,
  maxFret = instrument.frets,
): FretPosition[] {
  const midi = toMidi(pitch)
  const limit = Math.min(maxFret, instrument.frets)
  return instrument.strings
    .map((open, string) => ({ string, fret: midi - toMidi(open) }))
    .filter((p) => p.fret >= 0 && p.fret <= limit)
    .sort((a, b) => a.fret - b.fret || a.string - b.string)
}

/**
 * The position lessons teach for a note: first position, i.e. the lowest fret,
 * which makes open strings win (mandolin D4 = open D string, not G string fret 7).
 * Undefined when the note is out of range.
 */
export function preferredPosition(
  pitch: Pitch,
  instrument: InstrumentConfig,
): FretPosition | undefined {
  return positionsOf(pitch, instrument)[0]
}

/** True when the sounding pitch fits on the instrument. */
export function isPlayable(pitch: Pitch, instrument: InstrumentConfig): boolean {
  return positionsOf(pitch, instrument).length > 0
}

/** Lowest and highest sounding pitches (open lowest string, last fret of highest string). */
export function range(instrument: InstrumentConfig): { lowest: Pitch; highest: Pitch } {
  const lowest = assertString(0, instrument)
  return {
    lowest,
    highest: pitchAt(instrument.strings.length - 1, instrument.frets, instrument),
  }
}

/** Romanian name of a string (its open note): 'Sol', 'Re', 'La', 'Mi'. */
export function stringNameRo(string: number, instrument: InstrumentConfig): string {
  return nameRo(assertString(string, instrument))
}

/**
 * Unambiguous name for spoken labels and text: like stringNameRo, but when two
 * strings share a name (guitar low and high Mi) adds 'grav' / 'acut'.
 */
export function stringLabelRo(string: number, instrument: InstrumentConfig): string {
  const name = stringNameRo(string, instrument)
  const same = instrument.strings
    .map((_, i) => i)
    .filter((i) => stringNameRo(i, instrument) === name)
  if (same.length < 2) return name
  if (string === same[0]) return `${name} ${ro.fretboard.low}`
  if (string === same[same.length - 1]) return `${name} ${ro.fretboard.high}`
  return name
}

/**
 * Conventional string number used in chord diagrams and method books:
 * 1 = highest string. Guitar index 0 (low E) → 6.
 */
export function stringNumber(string: number, instrument: InstrumentConfig): number {
  assertString(string, instrument)
  return instrument.strings.length - string
}
