/**
 * E10-04/05/06/09 — The score player screen (design 08): title, part tabs, the staff
 * scrolling under the playhead, the instrument picture, progress and controls.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { BottomSheet } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Slider } from '@/components/ui/Slider'
import { Toggle } from '@/components/ui/Toggle'
import {
  ChevronLeftIcon,
  MetronomeIcon,
  PauseIcon,
  PlayIcon,
  SlidersIcon,
} from '@/components/ui/icons'
import type { FrettedInstrumentId } from '@/core/instruments'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { InstrumentPanel } from './InstrumentPanel'
import { keyNameOf } from './labelsKey'
import type { ScoreModel } from './model'
import { parseScore } from './parse'
import { partLabel, resolveInstrument } from './partLabels'
import { StaffScroller, type ViewPosition } from './StaffScroller'
import { TEMPO_MAX_PCT, TEMPO_MIN_PCT } from './timeline'
import { useScoreTransport } from './useScoreTransport'

export interface ScorePlayerProps {
  score: ScoreModel
  xml: string
  /** Where "back" goes. */
  backTo: string
  /** Link to the conductor view, absent for previews. */
  projectionTo?: string
}

/** Repeats on/off lives here: another play order is another score model, so the screen starts afresh. */
export function ScorePlayer(props: ScorePlayerProps) {
  const [repeats, setRepeats] = useState(true)
  const { score, xml } = props
  const model = useMemo(
    () => (repeats ? score : parseScore(xml, { expandRepeats: false, fallbackTitle: score.title })),
    [repeats, score, xml],
  )
  return (
    <PlayerBody
      key={String(repeats)}
      {...props}
      score={model}
      repeats={repeats}
      onRepeats={setRepeats}
    />
  )
}

function PlayerBody({
  score,
  xml,
  backTo,
  projectionTo,
  repeats,
  onRepeats,
}: ScorePlayerProps & { repeats: boolean; onRepeats(on: boolean): void }) {
  const { transport, state } = useScoreTransport(score)
  const [partIndex, setPartIndex] = useState(0)
  const [picked, setPicked] = useState<Record<string, FrettedInstrumentId>>({})
  const [position, setPosition] = useState<ViewPosition>({ beat: 0, measure: 0 })
  const [sheet, setSheet] = useState(false)
  const [error, setError] = useState(false)

  const part = score.parts[partIndex] ?? score.parts[0]
  // The chosen instrument is the one you hear: the other parts stay silent.
  const firstId = score.parts[0]?.id
  useEffect(() => {
    if (firstId && score.parts.length > 1) transport.setSolo(firstId)
  }, [transport, firstId, score.parts.length])
  const choosePart = (index: number) => {
    setPartIndex(index)
    const id = score.parts[index]?.id
    if (id && state.solo !== id) transport.setSolo(id)
  }
  const onPosition = useCallback((p: ViewPosition) => setPosition(p), [])
  const onError = useCallback(() => setError(true), [])

  if (!part) return null
  const instrument = resolveInstrument(part, picked)
  const total = part.measures.length

  if (error) {
    return (
      <p role="alert" className="py-10 text-center">
        {ro.scorePlayer.error}
      </p>
    )
  }

  const playing = state.status === 'playing' || state.status === 'counting'
  const subtitle = [
    keyNameOf(score.key),
    score.timeSig,
    ro.scorePlayer.measureOf(position.measure + 1, total),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <section className="flex flex-col gap-4 pb-28">
      <header className="flex items-center gap-2">
        <Link
          to={backTo}
          aria-label={ro.scorePlayer.back}
          className="flex size-tap shrink-0 items-center justify-center rounded-pill text-ink-muted"
        >
          <ChevronLeftIcon />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-heading">{score.title}</h1>
          <p className="text-small text-ink-muted">{subtitle}</p>
        </div>
        {projectionTo && (
          <Link
            to={projectionTo}
            className="min-h-tap rounded-pill border-2 border-line px-3 py-2 text-small font-extrabold text-primary"
          >
            {ro.scorePlayer.projection}
          </Link>
        )}
      </header>

      {score.parts.length > 1 && (
        <div role="tablist" aria-label={ro.scorePlayer.partTabs} className="flex gap-2">
          {score.parts.map((p, i) => (
            <button
              key={p.id}
              role="tab"
              type="button"
              aria-selected={i === partIndex}
              onClick={() => choosePart(i)}
              className={cn(
                'min-h-tap rounded-pill border-2 px-4 text-small font-extrabold',
                i === partIndex
                  ? 'border-primary bg-primary-soft text-ink'
                  : 'border-line bg-surface-raised text-ink-muted',
              )}
            >
              {partLabel(score, p, picked)}
            </button>
          ))}
        </div>
      )}

      <StaffScroller
        xml={xml}
        partIndex={partIndex}
        part={part}
        transport={transport}
        onPosition={onPosition}
        onError={onError}
      />

      {instrument ? (
        <InstrumentPanel key={part.id} part={part} instrument={instrument} beat={position.beat} />
      ) : (
        <div className="flex flex-col gap-2">
          <p>{ro.scorePlayer.pickInstrument}</p>
          <div className="flex gap-2">
            {(['mandolin', 'guitar'] as const).map((i) => (
              <Button
                key={i}
                variant="secondary"
                onClick={() => setPicked({ ...picked, [part.id]: i })}
              >
                {ro.instruments[i]}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-20 border-t-2 border-line bg-surface-raised px-4 py-3">
        <div className="mx-auto flex max-w-xl flex-col gap-2">
          <div className="flex items-baseline justify-between text-small font-bold">
            <span>{ro.scorePlayer.measureProgress(position.measure + 1, total)}</span>
            <span className="text-ink-muted">{ro.metronome.bpm(state.bpm)}</span>
          </div>
          <ProgressBar value={(position.measure + 1) / total} />
          <div className="flex items-center justify-between gap-2">
            <Button variant="secondary" onClick={() => transport.restart()}>
              {ro.scorePlayer.restart}
            </Button>
            <Button
              onClick={() => void transport.toggle()}
              aria-label={playing ? ro.scorePlayer.pause : ro.scorePlayer.play}
              className="min-w-32"
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
              {playing ? ro.scorePlayer.pause : ro.scorePlayer.play}
            </Button>
            <Button
              variant="secondary"
              aria-label={ro.metronome.open}
              onClick={() => setSheet(true)}
            >
              <SlidersIcon />
              <MetronomeIcon />
            </Button>
          </div>
        </div>
      </div>

      <BottomSheet open={sheet} onClose={() => setSheet(false)} title={ro.scorePlayer.tempo}>
        <div className="flex max-h-[70dvh] flex-col gap-4 overflow-y-auto">
          <Slider
            label={ro.scorePlayer.tempo}
            value={state.percent}
            min={TEMPO_MIN_PCT}
            max={TEMPO_MAX_PCT}
            step={5}
            onChange={(v) => transport.setPercent(v)}
            valueText={ro.scorePlayer.tempoValue(state.percent, state.bpm)}
          />
          <Toggle
            label={ro.scorePlayer.metronome}
            checked={state.metronomeOn}
            onChange={(on) => transport.setMetronomeOn(on)}
          />
          <Toggle
            label={ro.scorePlayer.countIn}
            checked={state.countInOn}
            onChange={(on) => transport.setCountInOn(on)}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-subheading">{ro.scorePlayer.section}</legend>
            <Toggle label={ro.scorePlayer.repeats} checked={repeats} onChange={onRepeats} />
            {(['from', 'to'] as const).map((edge) => (
              <label key={edge} className="flex items-center justify-between gap-4">
                <span>
                  {edge === 'from' ? ro.scorePlayer.fromMeasure : ro.scorePlayer.toMeasure}
                </span>
                <select
                  value={state[edge]}
                  onChange={(e) =>
                    edge === 'from'
                      ? transport.setRange(Number(e.target.value), state.to)
                      : transport.setRange(state.from, Number(e.target.value))
                  }
                  className="min-h-tap rounded-md border-2 border-line bg-surface-raised px-3"
                >
                  {part.measures.map((_, i) => (
                    <option
                      key={i}
                      value={i}
                      disabled={edge === 'from' ? i > state.to : i < state.from}
                    >
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
          <label className="flex items-center justify-between gap-4">
            <span>{ro.scorePlayer.jumpTo}</span>
            <select
              value={position.measure}
              onChange={(e) => transport.seekMeasure(Number(e.target.value))}
              className="min-h-tap rounded-md border-2 border-line bg-surface-raised px-3"
            >
              {part.measures.map((_, i) => (
                <option key={i} value={i}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          {score.parts.length > 1 && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-subheading">{ro.scorePlayer.sound}</legend>
              {score.parts.map((p) => {
                const name = partLabel(score, p, picked)
                const muted = state.muted.includes(p.id)
                return (
                  <div key={p.id} className="flex items-center justify-between gap-2">
                    <span className="font-bold">{name}</span>
                    <span className="flex gap-2">
                      <button
                        type="button"
                        aria-pressed={muted}
                        aria-label={muted ? ro.scorePlayer.unmute(name) : ro.scorePlayer.mute(name)}
                        onClick={() => transport.toggleMute(p.id)}
                        className={cn(
                          'min-h-tap rounded-pill border-2 px-3 text-small font-extrabold',
                          muted ? 'border-error text-error' : 'border-line',
                        )}
                      >
                        {muted ? '🔇' : '🔊'}
                      </button>
                      <button
                        type="button"
                        aria-pressed={state.solo === p.id}
                        aria-label={ro.scorePlayer.solo(name)}
                        onClick={() => transport.setSolo(p.id)}
                        className={cn(
                          'min-h-tap rounded-pill border-2 px-3 text-small font-extrabold',
                          state.solo === p.id ? 'border-primary bg-primary-soft' : 'border-line',
                        )}
                      >
                        {ro.scorePlayer.solo(name)}
                      </button>
                    </span>
                  </div>
                )
              })}
            </fieldset>
          )}
        </div>
      </BottomSheet>
    </section>
  )
}
