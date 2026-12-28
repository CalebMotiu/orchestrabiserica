import { xmlOf } from './manifestBuild'
import type { ScoreModel } from './model'
import { parseScore } from './parse'

export interface OpenedScore {
  name: string
  score: ScoreModel
  xml: string
}

/** Reads a user's file into a score; throws ScoreParseError with a Romanian message. */
export async function openScoreFile(file: File): Promise<OpenedScore> {
  const xml = xmlOf(file.name, new Uint8Array(await file.arrayBuffer()))
  return {
    name: file.name,
    xml,
    score: parseScore(xml, { fallbackTitle: file.name.replace(/\.[^.]+$/, '') }),
  }
}
