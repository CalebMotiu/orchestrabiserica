/**
 * Curriculum facts from docs/curriculum.md that progress features need before the
 * E6 lesson content exists: unit membership and special lessons. When the content
 * loader lands, these are derived from the lesson files instead.
 */
import type { InstrumentId } from '@/i18n/ro'

function range(prefix: string, from: number, to: number): string[] {
  return Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`)
}

/** Lesson ids of each unit, in order. */
export const UNITS: Partial<Record<InstrumentId, readonly (readonly string[])[]>> = {
  mandolin: [
    range('M', 1, 4),
    range('M', 5, 9),
    range('M', 10, 14),
    range('M', 15, 19),
    range('M', 20, 23),
    range('M', 24, 28),
    range('M', 29, 32),
  ],
  guitar: Array.from({ length: 9 }, (_, u) => range('C', u * 5 + 1, u * 5 + 5)),
}

/** Lessons whose main skill is reading notes on the staff. */
export const NOTE_READING_LESSONS: Partial<Record<InstrumentId, readonly string[]>> = {
  // Staff and clef, open strings on the staff, notes on each string, whole fretboard.
  mandolin: ['M3', 'M4', 'M11', 'M12', 'M15', 'M16', 'M19'],
  // The "Note" lessons: Mi and Si strings, orchestra part reading.
  guitar: ['C14', 'C19', 'C21', 'C22', 'C23'],
}

export const SPECIAL_LESSONS = {
  /** C4 — Primul acord: Em. */
  firstChord: { instrument: 'guitar', lessonId: 'C4' },
  /** M13 — Prima melodie; C14 — first notes played as a tune on guitar. */
  firstMelody: [
    { instrument: 'mandolin', lessonId: 'M13' },
    { instrument: 'guitar', lessonId: 'C14' },
  ],
  /** M31 — Tremolo liber. */
  freeTremolo: { instrument: 'mandolin', lessonId: 'M31' },
  /** Final exams. */
  mandolinExam: { instrument: 'mandolin', lessonId: 'M32' },
  guitarExam: { instrument: 'guitar', lessonId: 'C45' },
} as const satisfies Record<
  string,
  | { instrument: InstrumentId; lessonId: string }
  | readonly { instrument: InstrumentId; lessonId: string }[]
>
