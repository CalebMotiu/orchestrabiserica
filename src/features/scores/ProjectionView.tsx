/**
 * E10-08 — Conductor / projection mode (design 09): landscape, a big staff line,
 * a panel per chosen part (mandolin fretboard, guitar chord diagram with the rhythm),
 * and one bottom bar: restart, play/pause, progress, tempo − / +, metronome.
 */
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { CloseIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon } from '@/components/ui/icons'
import type { FrettedInstrumentId } from '@/core/instruments'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { InstrumentPanel } from './InstrumentPanel'
import { keyNameOf } from './labelsKey'
import { measureAt, metronomeBeats } from './timeline'
import type { ScoreModel } from './model'
import { partLabel, resolveInstrument } from './partLabels'
import { useFullscreen, useShortcuts, useWakeLock } from './projectionControls'
import { StaffScroller, type ViewPosition } from './StaffScroller'
import { useScoreTransport } from './useScoreTransport'

export interface ProjectionViewProps {
  score: ScoreModel
  xml: string
  backTo: string
}

/** Beat arrows under the guitar chord: one down-stroke per beat, the current one lit. */
function RhythmRow({ beats, current }: { beats: number; current: number }) {
  return (
    <div className="flex flex-col items-center gap-1" data-testid="rhythm">
      <span className="text-small font-extrabold tracking-wide text-ink-muted">
        {ro.projection.rhythm}
      </span>
      <div className="flex gap-3" aria-label={ro.projection.strum}>
        {Array.from({ length: beats }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={cn(
              'flex size-12 items-center justify-center rounded-md text-heading font-extrabold',
              i === current ? 'bg-primary text-on-color' : 'bg-surface-sunken text-ink-muted',
            )}
          >
            ↓
          </span>
        ))}
      </div>
    </div>
  )
}

const ignorePosition = () => undefined

export function ProjectionView({ score, xml, backTo }: ProjectionViewProps) {
  const { transport, state } = useScoreTransport(score)
  const [position, setPosition] = useState<ViewPosition>({ beat: 0, measure: 0 })
  const [picked] = useState<Record<string, FrettedInstrumentId>>({})
  const [shown, setShown] = useState<string[]>(() => score.parts.map((p) => p.id))
  const fullscreen = useFullscreen()
  const currentMeasure = useCallback(() => {
    const first = score.parts[0]
    return first ? measureAt(first, transport.getBeat()) : 0
  }, [score, transport])
  useShortcuts(transport, currentMeasure)
  const playing = state.status === 'playing' || state.status === 'counting'
  useWakeLock(playing)
  const onPosition = useCallback((p: ViewPosition) => setPosition(p), [])
  const [failed, setFailed] = useState(false)

  const visible = score.parts.filter((p) => shown.includes(p.id))
  const first = visible[0] ?? score.parts[0]
  const leadIndex = Math.max(0, first ? score.parts.indexOf(first) : 0)
  const lead = score.parts[leadIndex]
  if (!lead) return null
  const total = lead.measures.length
  const beats = metronomeBeats(score.timeSig)
  const inMeasure = Math.floor(
    Math.max(0, position.beat - (lead.measures[position.measure]?.startBeat ?? 0)),
  )

  if (failed) {
    return (
      <p role="alert" className="p-10 text-center">
        {ro.scorePlayer.error}
      </p>
    )
  }

  const toggle = (id: string) =>
    setShown((s) => (s.includes(id) ? (s.length > 1 ? s.filter((x) => x !== id) : s) : [...s, id]))

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-4">
      <header className="flex flex-wrap items-center gap-3">
        <Link
          to={backTo}
          aria-label={ro.common.close}
          className="flex size-tap items-center justify-center rounded-pill text-ink-muted"
        >
          <CloseIcon />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-title">{score.title}</h1>
          <p className="text-small text-ink-muted">
            {ro.pages.projection} ·{' '}
            {[keyNameOf(score.key), score.timeSig].filter(Boolean).join(' · ')}
          </p>
        </div>
        {score.parts.length > 1 && (
          <div role="group" aria-label={ro.projection.parts} className="flex gap-2">
            {score.parts.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={shown.includes(p.id)}
                onClick={() => toggle(p.id)}
                className={cn(
                  'min-h-tap rounded-pill border-2 px-4 text-small font-extrabold',
                  shown.includes(p.id)
                    ? 'border-primary bg-primary-soft'
                    : 'border-line text-ink-muted',
                )}
              >
                {partLabel(score, p, picked)}
              </button>
            ))}
          </div>
        )}
        {fullscreen.supported && (
          <Button variant="secondary" onClick={fullscreen.toggle}>
            {fullscreen.active ? ro.projection.exitFullscreen : ro.projection.fullscreen}
          </Button>
        )}
      </header>

      {visible.map((p) => {
        const index = score.parts.indexOf(p)
        return (
          <StaffScroller
            key={p.id}
            xml={xml}
            partIndex={index}
            part={p}
            transport={transport}
            zoom={visible.length > 1 ? 1 : 1.3}
            onPosition={p === lead ? onPosition : ignorePosition}
            onError={() => setFailed(true)}
          />
        )
      })}

      <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        {visible.map((p) => {
          const instrument = resolveInstrument(p, picked) ?? 'guitar'
          return (
            <section
              key={p.id}
              aria-label={partLabel(score, p, picked)}
              className="flex flex-col gap-3 rounded-lg border-2 border-line bg-surface-raised p-3"
            >
              <h2 className="text-subheading">{partLabel(score, p, picked)}</h2>
              <InstrumentPanel part={p} instrument={instrument} beat={position.beat} large />
              {instrument === 'guitar' && p.hasChords && (
                <RhythmRow beats={beats} current={inMeasure} />
              )}
            </section>
          )
        })}
      </div>

      <footer className="sticky bottom-2 z-10 flex flex-wrap items-center gap-4 rounded-lg border-2 border-line bg-surface-raised p-3">
        <Button variant="secondary" onClick={() => transport.restart()}>
          {ro.scorePlayer.restart}
        </Button>
        <Button onClick={() => void transport.toggle()} className="min-w-36">
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? ro.scorePlayer.pause : ro.scorePlayer.play}
        </Button>
        <div className="min-w-48 flex-1">
          <p className="text-small font-bold">
            {ro.scorePlayer.measureProgress(position.measure + 1, total)}
          </p>
          <ProgressBar value={(position.measure + 1) / total} />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={ro.projection.slower}
            onClick={() => transport.setPercent(state.percent - 5)}
            className="flex size-tap items-center justify-center rounded-pill bg-surface-sunken text-primary"
          >
            <MinusIcon />
          </button>
          <span className="min-w-20 text-center text-subheading" aria-live="polite">
            {ro.metronome.bpm(state.bpm)}
          </span>
          <button
            type="button"
            aria-label={ro.projection.faster}
            onClick={() => transport.setPercent(state.percent + 5)}
            className="flex size-tap items-center justify-center rounded-pill bg-surface-sunken text-primary"
          >
            <PlusIcon />
          </button>
        </div>
        <button
          type="button"
          aria-pressed={state.metronomeOn}
          onClick={() => transport.setMetronomeOn(!state.metronomeOn)}
          className={cn(
            'min-h-tap rounded-pill border-2 px-4 text-small font-extrabold',
            state.metronomeOn ? 'border-primary bg-primary-soft' : 'border-line text-ink-muted',
          )}
        >
          {state.metronomeOn ? ro.scorePlayer.metronomeOn : ro.scorePlayer.metronomeOff}
        </button>
      </footer>
      <p className="text-center text-small text-ink-muted">{ro.projection.shortcuts}</p>
    </div>
  )
}
