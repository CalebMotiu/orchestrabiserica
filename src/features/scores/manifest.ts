/**
 * E10-01 — The score manifest: what public/scores/manifest.json says about each
 * file, built at build time (scripts/build-score-manifest.mjs) and read by the library.
 */
import type { ScoreInstrument } from './model'

export interface ManifestPart {
  id: string
  name: string
  instrument: ScoreInstrument | null
  hasChords: boolean
  hasNotes: boolean
}

export interface ManifestScore {
  /** Slug of the file name: '09-o-mantuitorule'. */
  id: string
  /** File name inside public/scores. */
  file: string
  title: string
  subtitle?: string
  composer?: string
  key: string | null
  timeSig: string
  bpm: number
  measures: number
  parts: ManifestPart[]
}

export interface Manifest {
  version: 1
  scores: ManifestScore[]
}

export const SCORES_BASE = '/scores/'
export const MANIFEST_URL = `${SCORES_BASE}manifest.json`

/** Reads the manifest (cached by the service worker, so it works offline). */
export async function loadManifest(fetcher: typeof fetch = fetch): Promise<Manifest> {
  const response = await fetcher(MANIFEST_URL)
  if (!response.ok) throw new Error(`manifest.json: ${response.status}`)
  const data = (await response.json()) as Manifest
  if (data.version !== 1 || !Array.isArray(data.scores))
    throw new Error('manifest.json is not valid')
  return data
}
