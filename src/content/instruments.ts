import type { InstrumentId } from '@/i18n/ro'

export type InstrumentStatus = 'active' | 'soon'

export interface InstrumentInfo {
  id: InstrumentId
  status: InstrumentStatus
  /** Open strings, low to high, in letter names. */
  tuning: readonly string[]
  /** Number of lessons in the curriculum (replaced by the content loader in E6). */
  lessonCount: number
}

export const INSTRUMENTS: readonly InstrumentInfo[] = [
  { id: 'mandolin', status: 'active', tuning: ['G', 'D', 'A', 'E'], lessonCount: 32 },
  { id: 'guitar', status: 'active', tuning: ['E', 'A', 'D', 'G', 'B', 'E'], lessonCount: 45 },
  { id: 'piano', status: 'soon', tuning: [], lessonCount: 0 },
  { id: 'mandola', status: 'soon', tuning: ['C', 'G', 'D', 'A'], lessonCount: 0 },
  { id: 'bass', status: 'soon', tuning: ['E', 'A', 'D', 'G'], lessonCount: 0 },
]

export function getInstrument(id: string | undefined): InstrumentInfo | undefined {
  return INSTRUMENTS.find((i) => i.id === id)
}

export function isActiveInstrument(id: string | undefined): boolean {
  return getInstrument(id)?.status === 'active'
}
