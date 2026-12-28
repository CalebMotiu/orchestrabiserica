/**
 * E10-07 — "Previzualizează un fișier": the conductor opens a MusicXML file from the
 * device to check it before putting it in public/scores. Nothing is saved or
 * uploaded; the file lives in memory until the page closes.
 */
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { ro } from '@/i18n/ro'
import { xmlOf } from './manifestBuild'
import type { ScoreModel } from './model'
import { parseScore, ScoreParseError } from './parse'
import { ScorePlayer } from './ScorePlayer'

interface Opened {
  name: string
  score: ScoreModel
  xml: string
}

/** Reads a user's file into a score; throws ScoreParseError with a Romanian message. */
export async function openScoreFile(file: File): Promise<Opened> {
  const xml = xmlOf(file.name, new Uint8Array(await file.arrayBuffer()))
  return {
    name: file.name,
    xml,
    score: parseScore(xml, { fallbackTitle: file.name.replace(/\.[^.]+$/, '') }),
  }
}

export function ScorePreview() {
  const input = useId()
  const [opened, setOpened] = useState<Opened | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    setProblem(null)
    try {
      setOpened(await openScoreFile(file))
    } catch (error) {
      setOpened(null)
      setProblem(error instanceof ScoreParseError ? error.message : ro.preview.unreadable)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {opened ? (
        <>
          <p
            role="status"
            className="rounded-md border-2 border-warning bg-warning-soft px-4 py-2 text-center font-extrabold text-warning-ink"
          >
            {ro.preview.banner}
          </p>
          <div className="rounded-md border-2 border-line bg-surface-raised p-3 text-small">
            <p className="font-extrabold">{ro.preview.warnings}</p>
            {opened.score.warnings.length === 0 ? (
              <p className="text-ink-muted">{ro.preview.noWarnings}</p>
            ) : (
              <ul className="list-disc pl-5">
                {opened.score.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
            <label
              htmlFor={input}
              className="mt-2 inline-block cursor-pointer font-extrabold text-primary underline"
            >
              {ro.preview.again}
            </label>
          </div>
          <ScorePlayer
            key={opened.name + opened.xml.length}
            score={opened.score}
            xml={opened.xml}
            backTo="/scores"
          />
        </>
      ) : (
        <section className="flex flex-col items-start gap-3">
          <h1 className="text-title">{ro.preview.title}</h1>
          <p className="text-ink-muted">{ro.library.previewHint}</p>
          <label
            htmlFor={input}
            className="inline-flex min-h-button cursor-pointer items-center rounded-md border-b-4 border-primary-strong bg-primary px-5 text-button text-on-color"
          >
            {ro.preview.pick}
          </label>
          <p className="text-small text-ink-muted">{ro.preview.drop}</p>
          {problem && (
            <p role="alert" className="font-bold text-error">
              {problem}
            </p>
          )}
          <Link to="/scores" className="text-small font-extrabold text-primary underline">
            {ro.scorePlayer.back}
          </Link>
        </section>
      )}
      <input
        id={input}
        type="file"
        accept=".musicxml,.mxl,.xml"
        className="sr-only"
        onChange={(e) => {
          void pick(e.target.files?.[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}
