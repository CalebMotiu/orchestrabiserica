/**
 * E6-04 — Explanation step (docs/design/04 Pas 1 — explicație): Romanian text with
 * **bold** and inline note symbols, an optional visual (fretboard with dots, chord
 * diagram, staff snippet or image), an optional "Ascultă" button, and an optional
 * animation that lights the positions one by one, in time with their sound.
 */
import { useEffect, useRef, useState } from 'react'
import { playChord, playNote, playSequence, type PlaybackHandle } from '@/audio/engine'
import { ChordDiagram } from '@/components/instruments/ChordDiagram'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { Staff } from '@/components/notation/Staff'
import { TIME_SIGNATURES } from '@/core/rhythm'
import { pickingArrows } from './picking'
import { Button } from '@/components/ui/Button'
import { SpeakerIcon, StopIcon } from '@/components/ui/icons'
import { chordNameRo, displayChordSymbol, formatChordSymbol } from '@/core/chords'
import { getInstrumentConfig, type InstrumentConfig } from '@/core/instruments'
import { ro, type InstrumentId } from '@/i18n/ro'
import type { Sound, StepOf, Visual } from '../schema'
import type { StepProps } from '../player/steps'
import {
  boardRange,
  chordShapeOf,
  chordSound,
  isFretted,
  noteRun,
  positionPitches,
  type Position,
} from './explainModel'
import { parseRichText } from './richText'

type ExplainStepData = StepOf<'explain'>

/** How long "Ascultă" lets a single note ring, in seconds. */
const NOTE_SECONDS = 1.5

export function RichText({ text }: { text: string }) {
  return (
    <p className="text-body-lg whitespace-pre-line">
      {parseRichText(text).map((segment, i) => {
        const content = segment.kind === 'text' ? segment.text : segment.symbol
        return segment.bold ? <strong key={i}>{content}</strong> : <span key={i}>{content}</span>
      })}
    </p>
  )
}

type Playing = 'listen' | 'animate' | null

export function ExplainStep({ step, instrument }: StepProps<ExplainStepData>) {
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined
  const animated: readonly Position[] = (config && step.animate?.positions) || []
  const [active, setActive] = useState<number>()
  const [playing, setPlaying] = useState<Playing>(null)
  const handle = useRef<PlaybackHandle | null>(null)

  const stop = () => {
    handle.current?.stop()
    handle.current = null
    setPlaying(null)
    setActive(undefined)
  }
  // Leaving the step (Continuă, ✕) silences it.
  useEffect(() => () => handle.current?.stop(), [])

  const runSequence = (kind: Exclude<Playing, null>, start: () => PlaybackHandle) => {
    stop()
    const current = start()
    handle.current = current
    setPlaying(kind)
    void current.finished.then(() => {
      if (handle.current !== current) return
      handle.current = null
      setPlaying(null)
      setActive(undefined)
    })
  }

  const animate = () => {
    if (!config || !step.animate) return
    const events = noteRun(positionPitches(animated, config))
    runSequence('animate', () =>
      playSequence(events, step.animate?.bpm ?? 60, { onEvent: (i) => setActive(i) }),
    )
  }

  const listen = (sound: Sound) => {
    if (sound.kind === 'sequence') {
      runSequence('listen', () => playSequence(sound.events, sound.bpm))
      return
    }
    stop()
    if (sound.kind === 'note') void playNote(sound.note, NOTE_SECONDS)
    else void playChord(chordSound(sound.chord, instrument), { strum: sound.strum })
  }

  // The animation needs a board: the visual's, or one of its own.
  const board =
    step.visual?.kind === 'fretboard'
      ? step.visual
      : animated.length > 0
        ? { kind: 'fretboard' as const, markers: [], showStaff: false }
        : undefined
  const otherVisual = step.visual?.kind === 'fretboard' ? undefined : step.visual

  return (
    <div className="flex flex-col gap-4">
      <RichText text={step.textRo} />

      {otherVisual && <VisualCard visual={otherVisual} instrument={instrument} config={config} />}
      {board && config && (
        <BoardCard board={board} config={config} animated={animated} active={active} />
      )}

      {(step.animate || step.listen) && (
        <div className="flex flex-wrap gap-3">
          {step.animate && animated.length > 0 && (
            <ListenButton
              label={ro.explain.listenNotes}
              playing={playing === 'animate'}
              onPlay={animate}
              onStop={stop}
            />
          )}
          {step.listen && (
            <ListenButton
              label={listenLabel(step.listen)}
              playing={playing === 'listen'}
              onPlay={() => step.listen && listen(step.listen)}
              onStop={stop}
            />
          )}
        </div>
      )}
    </div>
  )
}

function listenLabel(sound: Sound): string {
  if (sound.kind === 'note') return ro.explain.listenNote
  if (sound.kind === 'chord') return ro.explain.listenChord
  return ro.explain.listen
}

function ListenButton({
  label,
  playing,
  onPlay,
  onStop,
}: {
  label: string
  playing: boolean
  onPlay(): void
  onStop(): void
}) {
  return (
    <Button
      variant="secondary"
      aria-pressed={playing}
      onClick={playing ? onStop : onPlay}
      className="w-fit"
    >
      {playing ? <StopIcon size={20} /> : <SpeakerIcon size={22} />}
      {playing ? ro.explain.stop : label}
    </Button>
  )
}

const CARD = 'rounded-xl border-2 border-line bg-surface-raised p-3'

function BoardCard({
  board,
  config,
  animated,
  active,
}: {
  board: Extract<Visual, { kind: 'fretboard' }>
  config: InstrumentConfig
  animated: readonly Position[]
  active: number | undefined
}) {
  const activePosition = active === undefined ? undefined : animated[active]
  const isActive = (p: Position) =>
    activePosition !== undefined &&
    p.string === activePosition.string &&
    p.fret === activePosition.fret

  // The visual's own dots, then the animated positions it does not already show.
  const positions: (Position & { label?: string; finger?: number })[] = [
    ...board.markers,
    ...animated.filter(
      (a) => !board.markers.some((m) => m.string === a.string && m.fret === a.fret),
    ),
  ]
  const markers: FretboardMarker[] = positions.map((p) => ({
    string: p.string,
    fret: p.fret,
    ...(p.label ? { label: p.label } : {}),
    ...(p.finger ? { finger: p.finger } : {}),
    state: isActive(p) ? 'target' : 'neutral',
  }))
  const staffPitches = positionPitches(animated.length ? animated : board.markers, config)

  return (
    <div className={CARD} data-testid="explain-board">
      {board.showStaff && staffPitches.length > 0 && (
        <Staff
          events={noteRun(staffPitches)}
          instrument={config}
          highlightIndex={animated.length ? active : undefined}
        />
      )}
      <Fretboard
        instrument={config}
        fretRange={boardRange(config, positions, board.fretRange)}
        markers={markers}
        showNoteNames
        showFretNumbers
      />
    </div>
  )
}

export function VisualCard({
  visual,
  instrument,
  config,
}: {
  visual: Exclude<Visual, { kind: 'fretboard' }>
  instrument: InstrumentId
  config: InstrumentConfig | undefined
}) {
  if (visual.kind === 'image') {
    return (
      <img
        src={visual.src}
        alt={visual.altRo}
        loading="lazy"
        className="w-full rounded-xl border-2 border-line bg-surface-raised"
      />
    )
  }
  if (visual.kind === 'staff') {
    return (
      <div className={CARD}>
        <Staff
          events={visual.events}
          keySignature={visual.key}
          timeSignature={visual.timeSig}
          showNoteLabels={visual.showNoteLabels}
          chordSymbols={visual.chords?.map((c) => (c ? formatChordSymbol(c) : null))}
          strumArrows={
            visual.arrows ??
            (visual.picking
              ? pickingArrows(visual.events, visual.timeSig ?? TIME_SIGNATURES['4/4'])
              : undefined)
          }
          instrument={config}
        />
      </div>
    )
  }
  const shape = chordShapeOf(visual.chord, instrument, visual.variant)
  return (
    <div className={`${CARD} flex justify-center`}>
      {shape ? (
        <ChordDiagram shape={shape} width={160} />
      ) : (
        // No diagram for this instrument yet: the symbol and its Romanian name.
        <div className="flex flex-col items-center py-4" data-testid="chord-name">
          <span className="text-display">{displayChordSymbol(visual.chord)}</span>
          <span className="text-body text-ink-muted">{chordNameRo(visual.chord)}</span>
        </div>
      )}
    </div>
  )
}
