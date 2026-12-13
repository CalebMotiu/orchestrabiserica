/** Demo data for /dev/instruments, reused by the Fretboard snapshot tests. */
import type { FretboardMarker, FretboardProps } from '@/components/instruments/Fretboard'

// Mandolin strings: 0 Sol, 1 Re, 2 La, 3 Mi. Guitar: 0 Mi, 1 La, 2 Re, 3 Sol, 4 Si, 5 Mi.

/** The E1-07 mandolin example: fingers 1–4, target Mi on Re, next Fa♯, wrong at fret 4. */
export const MANDOLIN_DEMO: FretboardProps = {
  instrument: 'mandolin',
  fretRange: [0, 12],
  openMuted: ['muted', null, null, 'open'],
  markers: [
    { string: 3, fret: 2, label: 'Fa♯', state: 'next' },
    { string: 2, fret: 2, finger: 1, state: 'neutral' },
    { string: 2, fret: 4, finger: 2, state: 'neutral' },
    { string: 2, fret: 5, finger: 3, state: 'neutral' },
    { string: 3, fret: 7, finger: 4, state: 'neutral' },
    { string: 1, fret: 2, label: 'Mi', state: 'target' },
    { string: 1, fret: 4, state: 'wrong' },
    { string: 0, fret: 9, state: 'correct' },
  ],
}

/** The E1-07 guitar example: building Am. */
export const GUITAR_DEMO: FretboardProps = {
  instrument: 'guitar',
  fretRange: [0, 12],
  openMuted: ['muted', 'open', null, null, null, 'open'],
  markers: [
    { string: 4, fret: 1, finger: 1, state: 'neutral' },
    { string: 2, fret: 2, finger: 2, state: 'neutral' },
    { string: 3, fret: 2, label: 'La', state: 'target' },
    { string: 3, fret: 3, state: 'wrong' },
    { string: 5, fret: 0, label: 'Mi', state: 'correct' },
  ],
}

/** Every note in first position, to check note names with showNoteNames. */
export function allPositions(strings: number, frets: number): FretboardMarker[] {
  return Array.from({ length: strings }, (_, s) =>
    Array.from({ length: frets + 1 }, (_, f) => ({
      string: s,
      fret: f,
      state: 'neutral' as const,
    })),
  ).flat()
}
