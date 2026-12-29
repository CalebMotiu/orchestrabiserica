/**
 * E10-01 — Builds the manifest from the score files (.musicxml and .mxl). Pure
 * apart from the parser it is given, so the script, the tests and the preview
 * (E10-07) share it. A malformed file stops the build with its name in the message.
 */
import { strFromU8, unzipSync } from 'fflate'
import type { Manifest, ManifestScore } from './manifest'
import { parseScore, plain, ScoreParseError, type XmlParser } from './parse'

export class ScoreFileError extends Error {
  readonly file: string
  constructor(file: string, message: string) {
    super(`${file}: ${message}`)
    this.name = 'ScoreFileError'
    this.file = file
  }
}

/** `/scores/preview` opens the file preview, so no published score may use this id. */
export const RESERVED_ID = 'preview'

export const SCORE_EXTENSIONS = ['.musicxml', '.mxl'] as const

/** Slug used as the score's id and in its URL: '09 O MÂNTUITORULE.mxl' → '09-o-mantuitorule'. */
export function scoreId(fileName: string): string {
  return (
    plain(fileName.replace(/\.[^.]+$/, ''))
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'partitura'
  )
}

/** The MusicXML text of a file: .musicxml as it is, .mxl unzipped (container.xml names the score). */
export function xmlOf(fileName: string, bytes: Uint8Array): string {
  if (!fileName.toLowerCase().endsWith('.mxl')) return strFromU8(bytes)
  let entries: Record<string, Uint8Array>
  try {
    entries = unzipSync(bytes)
  } catch {
    throw new ScoreParseError('Fișierul .mxl nu e un arhivă ZIP validă.')
  }
  const container = entries['META-INF/container.xml']
  const named = container ? /full-path="([^"]+)"/.exec(strFromU8(container))?.[1] : undefined
  const path =
    (named && entries[named] ? named : undefined) ??
    Object.keys(entries).find((n) => !n.startsWith('META-INF/') && /\.(musicxml|xml)$/i.test(n))
  const entry = path ? entries[path] : undefined
  if (!entry) throw new ScoreParseError('Arhiva .mxl nu conține o partitură MusicXML.')
  return strFromU8(entry)
}

export interface ScoreFile {
  name: string
  bytes: Uint8Array
}

export function manifestEntry(file: ScoreFile, parser: XmlParser): ManifestScore {
  try {
    const score = parseScore(xmlOf(file.name, file.bytes), {
      parser,
      fallbackTitle: file.name.replace(/\.[^.]+$/, ''),
    })
    const first = score.parts[0]
    return {
      id: scoreId(file.name),
      file: file.name,
      title: score.title,
      ...(score.subtitle ? { subtitle: score.subtitle } : {}),
      ...(score.composer ? { composer: score.composer } : {}),
      key: score.key,
      timeSig: score.timeSig,
      bpm: score.bpm,
      measures: first?.measures.length ?? 0,
      parts: score.parts.map((p) => ({
        id: p.id,
        name: p.name,
        instrument: p.instrument,
        hasChords: p.hasChords,
        hasNotes: p.hasNotes,
      })),
    }
  } catch (error) {
    throw new ScoreFileError(file.name, error instanceof Error ? error.message : String(error))
  }
}

export function buildManifest(files: readonly ScoreFile[], parser: XmlParser): Manifest {
  const scores = [...files]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((f) => manifestEntry(f, parser))
  const seen = new Map<string, string>()
  for (const s of scores) {
    if (s.id === RESERVED_ID) {
      throw new ScoreFileError(
        s.file,
        `numele „${RESERVED_ID}” e rezervat pentru previzualizare; redenumește fișierul`,
      )
    }
    const clash = seen.get(s.id)
    if (clash)
      throw new ScoreFileError(
        s.file,
        `are același nume ca ${clash} (după ce se scot spațiile și diacriticele)`,
      )
    seen.set(s.id, s.file)
  }
  return { version: 1, scores }
}
