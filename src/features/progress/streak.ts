/**
 * E5-04 — Daily streak rules. Pure functions on local calendar days.
 *
 * - A day counts when at least one lesson or mic exercise is completed.
 * - Practising again the same day changes nothing.
 * - The next calendar day extends the streak; a fully missed day breaks it, and
 *   the next practice starts again at 1.
 * - The best streak is kept.
 * - If the device clock goes back to an earlier day, nothing changes.
 */
import { daysBetween, weekOf, type DateKey } from '@/lib/localDate'

/** Streaks that get a small celebration. */
export const STREAK_MILESTONES = [3, 7, 14, 30] as const

export interface StreakState {
  streakCurrent: number
  streakBest: number
  lastActiveDate: DateKey | null
}

export interface StreakUpdate extends StreakState {
  /** Today was not counted before: the streak grew or (re)started. */
  increased: boolean
  /** The streak just reached one of STREAK_MILESTONES. */
  milestone?: number
}

export function applyActivity(state: StreakState, today: DateKey): StreakUpdate {
  const last = state.lastActiveDate
  const gap = last ? daysBetween(last, today) : Infinity
  if (gap <= 0) {
    const { streakCurrent, streakBest, lastActiveDate } = state
    return { streakCurrent, streakBest, lastActiveDate, increased: false }
  }
  const streakCurrent = gap === 1 ? state.streakCurrent + 1 : 1
  const streakBest = Math.max(state.streakBest, streakCurrent)
  const milestone = isMilestone(streakCurrent) ? streakCurrent : undefined
  return { streakCurrent, streakBest, lastActiveDate: today, increased: true, milestone }
}

/** The streak to show today: still alive if the last practice was today or yesterday. */
export function displayedStreak(state: StreakState, today: DateKey): number {
  if (!state.lastActiveDate) return 0
  const gap = daysBetween(state.lastActiveDate, today)
  return gap === 0 || gap === 1 ? state.streakCurrent : 0
}

export type StreakStatus = 'activeToday' | 'atRisk' | 'none'

/** Practised today, alive but not yet today, or no streak. */
export function streakStatus(state: StreakState, today: DateKey): StreakStatus {
  if (!state.lastActiveDate) return 'none'
  const gap = daysBetween(state.lastActiveDate, today)
  if (gap === 0) return 'activeToday'
  if (gap === 1 && state.streakCurrent > 0) return 'atRisk'
  return 'none'
}

export function isMilestone(days: number): boolean {
  return (STREAK_MILESTONES as readonly number[]).includes(days)
}

export type CalendarDayState = 'practised' | 'missed' | 'today' | 'future'

export interface CalendarDay {
  date: DateKey
  /** Monday = 0 … Sunday = 6. */
  weekday: number
  isToday: boolean
  /** 'today' means today and not yet practised. */
  state: CalendarDayState
}

/** The week (Monday to Sunday) around `today`, marking practised days. */
export function weekCalendar(today: DateKey, activeDays: readonly DateKey[]): CalendarDay[] {
  const practised = new Set(activeDays)
  return weekOf(today).map((date, weekday) => {
    const isToday = date === today
    const state: CalendarDayState = practised.has(date)
      ? 'practised'
      : isToday
        ? 'today'
        : date > today
          ? 'future'
          : 'missed'
    return { date, weekday, isToday, state }
  })
}
