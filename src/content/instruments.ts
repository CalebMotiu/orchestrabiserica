import type { InstrumentId } from '@/i18n/ro'

export type InstrumentStatus = 'active' | 'soon'

export interface InstrumentInfo {
  id: InstrumentId
  status: InstrumentStatus
  /** Open strings, low to high, in letter names. */
  tuning: readonly string[]
  /** Number of lessons in the curriculum (replaced by the content loader in E6). */
  lessonCount: number
  /** Lesson id prefix: 'M' gives M1…M32. */
  lessonPrefix: string
}

export const INSTRUMENTS: readonly InstrumentInfo[] = [
  {
    id: 'mandolin',
    status: 'active',
    tuning: ['G', 'D', 'A', 'E'],
    lessonCount: 32,
    lessonPrefix: 'M',
  },
  {
    id: 'guitar',
    status: 'active',
    tuning: ['E', 'A', 'D', 'G', 'B', 'E'],
    lessonCount: 45,
    lessonPrefix: 'C',
  },
  { id: 'piano', status: 'soon', tuning: [], lessonCount: 0, lessonPrefix: 'P' },
  {
    id: 'mandola',
    status: 'soon',
    tuning: ['C', 'G', 'D', 'A'],
    lessonCount: 0,
    lessonPrefix: 'MA',
  },
  { id: 'bass', status: 'soon', tuning: ['E', 'A', 'D', 'G'], lessonCount: 0, lessonPrefix: 'B' },
]

export function getInstrument(id: string | undefined): InstrumentInfo | undefined {
  return INSTRUMENTS.find((i) => i.id === id)
}

export function isActiveInstrument(id: string | undefined): boolean {
  return getInstrument(id)?.status === 'active'
}

/**
 * The lesson after `lessonId` in curriculum order (M3 → M4), or undefined after the
 * last one or for an unknown id. Replaced by the E6 content loader's order.
 */
export function nextLessonId(id: string | undefined, lessonId: string): string | undefined {
  const info = getInstrument(id)
  if (!info) return undefined
  const match = new RegExp(`^${info.lessonPrefix}(\\d+)$`).exec(lessonId)
  if (!match) return undefined
  const next = Number(match[1]) + 1
  return next <= info.lessonCount ? `${info.lessonPrefix}${next}` : undefined
}
