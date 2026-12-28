/**
 * E10-03 — Library logic: search without diacritics, instrument filter, and
 * "last opened first". The last-opened list is a UI preference kept in localStorage
 * (score ids only, no personal data).
 */
import type { ManifestScore } from './manifest'
import { plain } from './parse'
import type { ScoreInstrument } from './model'

export type InstrumentFilter = 'all' | ScoreInstrument

/** 'Mântuitorul' matches "mantuitorul"; every word of the query must appear. */
export function matchesQuery(score: ManifestScore, query: string): boolean {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = plain([score.title, score.subtitle, score.composer].filter(Boolean).join(' '))
  return words.every((w) => haystack.includes(w))
}

export function hasInstrument(score: ManifestScore, filter: InstrumentFilter): boolean {
  return filter === 'all' || score.parts.some((p) => p.instrument === filter)
}

const RECENT_KEY = 'orchestra.recentScores'
const RECENT_MAX = 20

export function readRecent(storage: Pick<Storage, 'getItem'> = localStorage): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** Moves a score to the top of the recent list and returns the new list. */
export function markOpened(
  id: string,
  storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage,
): string[] {
  const next = [id, ...readRecent(storage).filter((r) => r !== id)].slice(0, RECENT_MAX)
  try {
    storage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {
    // Private mode or full storage: the order is only a convenience.
  }
  return next
}

/** Filtered list: recently opened first (most recent on top), the rest by title. */
export function visibleScores(
  scores: readonly ManifestScore[],
  options: { query: string; filter: InstrumentFilter; recent: readonly string[] },
): ManifestScore[] {
  const rank = (id: string) => {
    const i = options.recent.indexOf(id)
    return i < 0 ? Infinity : i
  }
  return scores
    .filter((s) => hasInstrument(s, options.filter) && matchesQuery(s, options.query))
    .sort(
      (a, b) => rank(a.id) - rank(b.id) || a.file.localeCompare(b.file, 'ro', { numeric: true }),
    )
}
