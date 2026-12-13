/**
 * Demo music for /dev/instruments (E4-03), reused by the Staff tests.
 * Written as SOUNDING pitches, like all internal music data.
 */
import { parse } from '@/core/pitch'
import { parseDuration, TIME_SIGNATURES, type MusicEvent } from '@/core/rhythm'
import type { StaffProps, StrumArrow } from '@/components/notation/Staff'

/**
 * Compact notation for demos: 'C4:q D4:8 r:q F#4:h~ F#4:q C4+E4+G4:h.'
 * r = rest, ~ = tie to the next event, + joins chord tones.
 */
export function seq(text: string): MusicEvent[] {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      const tie = token.endsWith('~')
      const [pitches = '', duration = 'q'] = token.replace(/~$/, '').split(':')
      const d = parseDuration(duration)
      if (pitches === 'r') return { kind: 'rest', duration: d }
      return {
        kind: 'note',
        pitches: pitches.split('+').map(parse),
        duration: d,
        ...(tie ? { tieToNext: true } : {}),
      }
    })
}

/** Aligns sparse annotations with event indexes: at(16, { 0: 'G', 4: 'Am' }). */
export function at<T>(length: number, values: Record<number, T>): (T | undefined)[] {
  return Array.from({ length }, (_, i) => values[i])
}

export const C_MAJOR_SCALE: StaffProps = {
  events: seq('C4:q D4:q E4:q F4:q G4:q A4:q B4:q C5:q'),
  showNoteLabels: true,
}

export const RHYTHM_WITH_RESTS: StaffProps = {
  events: seq(
    'G4:h r:q G4:q  G4:q. G4:8 r:h  G4:8 G4:8 r:8 G4:8 G4:q r:q  G4:16 G4:16 G4:8 r:q G4:h',
  ),
}

const MELODY = seq('G3 B3 D4 B3  A3 C4 E4 C4  F#3 A3 C4 D4  G3:w')
const STRUMS: StrumArrow[] = ['down', 'up', 'down', 'up']

/** The E1-07 example: guitar sounds an octave lower than written, so pass instrument="guitar". */
export const MELODY_WITH_CHORDS: StaffProps = {
  events: MELODY,
  keySignature: 'G',
  instrument: 'guitar',
  chordSymbols: at(MELODY.length, { 0: 'G', 4: 'Am', 8: 'D7', 12: 'G' }),
  strumArrows: MELODY.map((_, i) => (i === 12 ? 'down' : STRUMS[i % 4])),
}

/** D major: F♯ and C♯ come from the key signature; the C natural in bar 2 is printed. */
export const KEY_OF_D: StaffProps = {
  events: seq('D4 E4 F#4 G4  A4 B4 C5 C#5  A4:h D5:h~  D5:w'),
  keySignature: 'D',
  showNoteLabels: true,
}

/** Eight measures in 3/4 with eighths and ties, mandolin range, for the timing check. */
export const EIGHT_MEASURES: StaffProps = {
  events: seq(`
    D5:8 E5:8 F#5:q D5:q  A4:h B4:8 C#5:8  D5:q. E5:8 F#5:q  G5:h~ G5:8 F#5:8
    E5:8 D5:8 C#5:q B4:q  A4:q B4:q C#5:q  D5:8 E5:8 D5:8 C#5:8 B4:q  A4:h.
  `),
  timeSignature: TIME_SIGNATURES['3/4'],
  keySignature: 'D',
  instrument: 'mandolin',
  showNoteLabels: true,
}
