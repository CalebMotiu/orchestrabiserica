/**
 * E6-06 — Tap on the fretboard (docs/design/04 Pas 3 — atinge pe grif): "where do
 * you play this note / this chord?". A note accepts any of its positions unless the
 * step requires one (that string is then highlighted); a chord needs all its
 * finger dots, in any order. After "Verifică" a wrong tap turns red and the right
 * spot is shown dashed.
 */
import { useState } from 'react'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { Staff } from '@/components/notation/Staff'
import { InfoIcon } from '@/components/ui/icons'
import { displayChordSymbol } from '@/core/chords'
import {
  getInstrumentConfig,
  pitchAt,
  type FretPosition,
  type InstrumentConfig,
} from '@/core/instruments'
import { nameRo } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import type { StepOf } from '../schema'
import type { StepProps } from '../player/steps'
import { boardRange, chordShapeOf, isFretted, noteRun } from './explainModel'
import {
  checkChordTaps,
  checkNoteTap,
  chordTargetPositions,
  compareChordTaps,
  isNoteTapCorrect,
  revealPosition,
  toggleTap,
  type ChordTarget,
  type NoteTarget,
} from './fretboardTapModel'

type FretboardTapData = StepOf<'fretboardTap'>

const CARD = 'rounded-xl border-2 border-line bg-surface-raised p-3'

export function FretboardTapStep(props: StepProps<FretboardTapData>) {
  if (!isFretted(props.instrument)) return null
  const config = getInstrumentConfig(props.instrument)
  const { target } = props.step
  return target.kind === 'note' ? (
    <NoteTap {...props} target={target} config={config} />
  ) : (
    <ChordTap {...props} target={target} config={config} />
  )
}

type TapProps<T> = StepProps<FretboardTapData> & { target: T; config: InstrumentConfig }

function NoteTap({ step, target, config, outcome, onPending }: TapProps<NoteTarget>) {
  const [tap, setTap] = useState<FretPosition>()
  const checked = outcome !== undefined
  const fretRange = boardRange(config, target.position ? [target.position] : [], step.fretRange)

  const onTap = (string: number, fret: number) => {
    const next = { string, fret }
    setTap(next)
    onPending(() => checkNoteTap(target, next, config, fretRange))
  }

  const markers: FretboardMarker[] = []
  if (tap) {
    const label = nameRo(pitchAt(tap.string, tap.fret, config))
    if (!checked) markers.push({ ...tap, state: 'target' })
    else if (isNoteTapCorrect(target, tap, config))
      markers.push({ ...tap, label, state: 'correct' })
    else {
      markers.push({ ...tap, label, state: 'wrong' })
      const reveal = revealPosition(target, tap, config, fretRange)
      if (reveal) markers.push({ ...reveal, label: nameRo(target.note), state: 'next' })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-lg font-bold">
        {ro.fretboardTap.noteInstruction(nameRo(target.note))}
      </p>
      {step.showStaff && (
        <div className={CARD}>
          <Staff events={noteRun([target.note])} instrument={config} />
        </div>
      )}
      <Board
        config={config}
        fretRange={fretRange}
        markers={markers}
        checked={checked}
        onTap={onTap}
        highlightString={target.position?.string}
      />
    </div>
  )
}

function ChordTap({ step, target, config, instrument, outcome, onPending }: TapProps<ChordTarget>) {
  const expected = chordTargetPositions(target, instrument)
  const [taps, setTaps] = useState<FretPosition[]>([])
  const checked = outcome !== undefined
  const fretRange = boardRange(config, expected, step.fretRange)
  const shape = target.positions ? undefined : chordShapeOf(target.chord, instrument)

  const onTap = (string: number, fret: number) => {
    const next = toggleTap(taps, { string, fret })
    setTaps(next)
    onPending(next.length > 0 ? () => checkChordTaps(target, expected, next) : null)
  }

  let markers: FretboardMarker[]
  if (!checked) {
    markers = taps.map((t) => ({ ...t, state: 'target' }))
  } else {
    const { hits, extra, missed } = compareChordTaps(expected, taps)
    markers = [
      ...hits.map((t) => ({ ...t, state: 'correct' as const })),
      ...extra.map((t) => ({ ...t, state: 'wrong' as const })),
      ...missed.map((t) => ({ ...t, state: 'next' as const })),
    ]
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-lg font-bold">
        {ro.fretboardTap.chordInstruction(displayChordSymbol(target.chord))}
      </p>
      <Board
        config={config}
        fretRange={fretRange}
        markers={markers}
        checked={checked}
        onTap={onTap}
        openMuted={shape?.frets.map((f) => (f === 'x' ? 'muted' : f === 0 ? 'open' : null))}
      />
    </div>
  )
}

function Board({
  config,
  fretRange,
  markers,
  checked,
  onTap,
  highlightString,
  openMuted,
}: {
  config: InstrumentConfig
  fretRange: readonly [number, number]
  markers: FretboardMarker[]
  checked: boolean
  onTap(string: number, fret: number): void
  highlightString?: number
  openMuted?: ('open' | 'muted' | null)[]
}) {
  return (
    <>
      <div className={CARD} data-testid="tap-board">
        <Fretboard
          instrument={config}
          fretRange={fretRange}
          markers={markers}
          showFretNumbers
          highlightString={highlightString}
          openMuted={openMuted}
          // Locked once checked.
          onPositionTap={checked ? undefined : onTap}
          soundOnTap={!checked}
        />
      </div>
      <p className="flex items-center gap-2 text-small text-ink-muted">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-current">
          <InfoIcon size={14} />
        </span>
        {ro.fretboardTap.fretNumbers}
      </p>
    </>
  )
}
