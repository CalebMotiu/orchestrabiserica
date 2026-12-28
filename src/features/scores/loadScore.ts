import { loadManifest, SCORES_BASE } from './manifest'
import { xmlOf } from './manifestBuild'
import type { ScoreModel } from './model'
import { parseScore } from './parse'

export interface LoadedScore {
  id: string
  score: ScoreModel
  /** The MusicXML text, for the engraver. */
  xml: string
}

/** Loads one published score by id (manifest → file → model). Returns null for an unknown id. */
export async function loadScore(
  id: string,
  fetcher: typeof fetch = fetch,
): Promise<LoadedScore | null> {
  const manifest = await loadManifest(fetcher)
  const entry = manifest.scores.find((s) => s.id === id)
  if (!entry) return null
  const response = await fetcher(`${SCORES_BASE}${encodeURIComponent(entry.file)}`)
  if (!response.ok) throw new Error(`${entry.file}: ${response.status}`)
  const xml = xmlOf(entry.file, new Uint8Array(await response.arrayBuffer()))
  return { id, score: parseScore(xml, { fallbackTitle: entry.title }), xml }
}
