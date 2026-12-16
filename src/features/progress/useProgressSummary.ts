import { useMemo } from 'react'
import type { InstrumentId } from '@/i18n/ro'
import { INSTRUMENTS } from '@/content/instruments'
import { totalsOf, useProgressStore, type InstrumentTotals } from './progressStore'
import { useStatsStore } from './statsStore'

export type InstrumentProgress = InstrumentTotals

export interface ProgressSummary {
  xp: number
  streakDays: number
  byInstrument: Partial<Record<InstrumentId, InstrumentProgress>>
}

/** Progress shown in the top bar and on the home cards, live from the stores. */
export function useProgressSummary(): ProgressSummary {
  const xp = useStatsStore((s) => s.xpTotal)
  const streakDays = useStatsStore((s) => s.streakCurrent)
  const lessons = useProgressStore((s) => s.lessons)
  const byInstrument = useMemo(() => {
    const out: ProgressSummary['byInstrument'] = {}
    for (const { id } of INSTRUMENTS) out[id] = totalsOf(lessons, id)
    return out
  }, [lessons])
  return { xp, streakDays, byInstrument }
}

/** Lessons done and stars for one instrument. */
export function useInstrumentTotals(instrument: InstrumentId): InstrumentTotals {
  const lessons = useProgressStore((s) => s.lessons)
  return useMemo(() => totalsOf(lessons, instrument), [lessons, instrument])
}
