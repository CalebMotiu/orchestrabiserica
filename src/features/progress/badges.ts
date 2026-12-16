/**
 * E5-05 — Badge definitions and the pure check that decides which are earned.
 *
 * Names and hints are in ro.badges; the screen and the toast read them by id.
 * "Done" means a lesson finished with at least one star.
 */
import { NOTE_READING_LESSONS, SPECIAL_LESSONS, UNITS } from '@/content/curriculum'
import type { LessonProgress } from '@/db/db'
import type { InstrumentId } from '@/i18n/ro'
import { lessonKey, type LessonKey } from './progressStore'

export const BADGE_IDS = [
  'prima-lectie',
  'primul-acord',
  'prima-melodie',
  'serie-3',
  'serie-7',
  'serie-30',
  'unitate-3-stele',
  'cititor-de-note',
  'maestrul-tremolo',
  'mandolinist',
  'chitarist',
] as const

export type BadgeId = (typeof BADGE_IDS)[number]

export function isBadgeId(id: string): id is BadgeId {
  return (BADGE_IDS as readonly string[]).includes(id)
}

export interface BadgeInput {
  /** Longest streak ever (so a broken streak keeps its badge). */
  streakBest: number
  lessons: Partial<Record<LessonKey, LessonProgress>>
}

type Lessons = BadgeInput['lessons']

function row(lessons: Lessons, instrument: InstrumentId, lessonId: string) {
  return lessons[lessonKey(instrument, lessonId)]
}

function done(lessons: Lessons, ref: { instrument: InstrumentId; lessonId: string }) {
  return row(lessons, ref.instrument, ref.lessonId)?.completedAt != null
}

function stars(lessons: Lessons, instrument: InstrumentId, lessonId: string) {
  return row(lessons, instrument, lessonId)?.bestStars ?? 0
}

const INSTRUMENTS_WITH_CONTENT = Object.keys(UNITS) as InstrumentId[]

/** Rule per badge: true when earned. */
export const BADGE_RULES: Record<BadgeId, (input: BadgeInput) => boolean> = {
  'prima-lectie': ({ lessons }) => Object.values(lessons).some((r) => r?.completedAt != null),
  'primul-acord': ({ lessons }) => done(lessons, SPECIAL_LESSONS.firstChord),
  'prima-melodie': ({ lessons }) => SPECIAL_LESSONS.firstMelody.some((ref) => done(lessons, ref)),
  'serie-3': ({ streakBest }) => streakBest >= 3,
  'serie-7': ({ streakBest }) => streakBest >= 7,
  'serie-30': ({ streakBest }) => streakBest >= 30,
  'unitate-3-stele': ({ lessons }) =>
    INSTRUMENTS_WITH_CONTENT.some((instrument) =>
      (UNITS[instrument] ?? []).some((unit) =>
        unit.every((id) => stars(lessons, instrument, id) === 3),
      ),
    ),
  'cititor-de-note': ({ lessons }) =>
    INSTRUMENTS_WITH_CONTENT.some((instrument) => {
      const ids = NOTE_READING_LESSONS[instrument] ?? []
      return ids.length > 0 && ids.every((id) => stars(lessons, instrument, id) >= 2)
    }),
  'maestrul-tremolo': ({ lessons }) => {
    const { instrument, lessonId } = SPECIAL_LESSONS.freeTremolo
    return stars(lessons, instrument, lessonId) === 3
  },
  mandolinist: ({ lessons }) => done(lessons, SPECIAL_LESSONS.mandolinExam),
  chitarist: ({ lessons }) => done(lessons, SPECIAL_LESSONS.guitarExam),
}

/** Every badge the progress qualifies for, in display order. */
export function evaluate(input: BadgeInput): BadgeId[] {
  return BADGE_IDS.filter((id) => BADGE_RULES[id](input))
}

/** Badges earned now that were not before. */
export function newlyEarned(input: BadgeInput, already: Iterable<string>): BadgeId[] {
  const have = new Set(already)
  return evaluate(input).filter((id) => !have.has(id))
}

/** The first badge (display order) not yet earned, for "Următoarea: …". */
export function nextBadge(earned: Iterable<string>): BadgeId | undefined {
  const have = new Set(earned)
  return BADGE_IDS.find((id) => !have.has(id))
}
