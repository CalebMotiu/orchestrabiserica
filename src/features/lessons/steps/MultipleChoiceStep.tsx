/**
 * E6-05 — Multiple choice (docs/design/04 Pas 2 — alegere multiplă): a question
 * with an optional prompt (sound, staff snippet, fretboard or chord diagram) and
 * 2–4 answers as text or small visuals, in a random order drawn when the question
 * is shown. Picking an answer hands it to the shell; "Verifică" checks it.
 */
import { useEffect, useRef, useState } from 'react'
import { playChord, playNote, playSequence, type PlaybackHandle } from '@/audio/engine'
import { ChordDiagram } from '@/components/instruments/ChordDiagram'
import { Fretboard } from '@/components/instruments/Fretboard'
import { Staff } from '@/components/notation/Staff'
import { SpeakerIcon, TurtleIcon } from '@/components/ui/icons'
import { displayChordSymbol } from '@/core/chords'
import { getInstrumentConfig, type InstrumentConfig } from '@/core/instruments'
import { nameRo } from '@/core/pitch'
import { ro, type InstrumentId } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { Sound, StepOf, Visual } from '../schema'
import type { StepProps } from '../player/steps'
import { VisualCard } from './ExplainStep'
import { boardRange, chordShapeOf, chordSound, isFretted, noteRun } from './explainModel'
import {
  SLOW_SPREAD_MS,
  SLOW_TEMPO,
  answerLabel,
  hasSlowVersion,
  shuffledOrder,
  type Answer,
} from './multipleChoiceModel'
import { parseRichText } from './richText'

type MultipleChoiceData = StepOf<'multipleChoice'>
type Prompt = NonNullable<MultipleChoiceData['prompt']>

/** How long a prompt note rings, in seconds. */
const NOTE_SECONDS = 1.5

export function MultipleChoiceStep({
  step,
  instrument,
  outcome,
  onPending,
}: StepProps<MultipleChoiceData>) {
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined
  const [order] = useState(() => shuffledOrder(step.answers.length))
  const [selected, setSelected] = useState<number>()
  const checked = outcome !== undefined

  const choose = (index: number) => {
    if (checked) return
    setSelected(index)
    onPending(() => ({ correct: index === step.correct }))
  }

  // Keys 1–4 pick the answer in that place (Enter, handled by the shell, checks it).
  const chooseRef = useRef(choose)
  useEffect(() => {
    chooseRef.current = choose
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const place = Number(e.key)
      const index = Number.isInteger(place) ? order[place - 1] : undefined
      if (index !== undefined) chooseRef.current(index)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [order])

  return (
    <div className="flex flex-col gap-4">
      {step.prompt && <PromptView prompt={step.prompt} instrument={instrument} config={config} />}
      {step.hintRo && (
        <p className="text-center text-small text-ink-muted">
          <Inline text={step.hintRo} />
        </p>
      )}
      <div role="radiogroup" aria-label={ro.choice.answers} className="grid grid-cols-2 gap-3">
        {order.map((index, place) => {
          const answer = step.answers[index]
          return (
            answer && (
              <AnswerTile
                key={index}
                answer={answer}
                place={place + 1}
                state={tileState(index, selected, step.correct, checked)}
                chosen={index === selected}
                instrument={instrument}
                config={config}
                disabled={checked}
                onChoose={() => choose(index)}
              />
            )
          )
        })}
      </div>
    </div>
  )
}

type TileState = 'idle' | 'selected' | 'correct' | 'wrong'

function tileState(
  index: number,
  selected: number | undefined,
  correct: number,
  checked: boolean,
): TileState {
  if (checked && index === correct) return 'correct'
  if (checked && index === selected) return 'wrong'
  return index === selected ? 'selected' : 'idle'
}

const TILE: Record<TileState, string> = {
  idle: 'border-line border-b-line-strong bg-surface-raised text-ink',
  selected: 'border-primary bg-primary-soft text-primary',
  correct: 'border-success bg-success-soft text-success-strong',
  wrong: 'border-error bg-error-soft text-error-strong',
}

function AnswerTile({
  answer,
  place,
  state,
  chosen,
  instrument,
  config,
  disabled,
  onChoose,
}: {
  answer: Answer
  place: number
  state: TileState
  chosen: boolean
  instrument: InstrumentId
  config: InstrumentConfig | undefined
  disabled: boolean
  onChoose(): void
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={chosen}
      aria-label={answerLabel(answer)}
      aria-keyshortcuts={String(place)}
      data-state={state}
      disabled={disabled}
      onClick={onChoose}
      className={cn(
        'flex min-h-[72px] items-center justify-center rounded-lg border-2 border-b-4 px-3 py-2',
        'select-none text-heading outline-none transition-transform duration-75',
        'focus-visible:ring-4 focus-visible:ring-primary-strong',
        !disabled && 'active:translate-y-[2px] active:border-b-2',
        TILE[state],
      )}
    >
      <AnswerContent answer={answer} instrument={instrument} config={config} />
    </button>
  )
}

function AnswerContent({
  answer,
  instrument,
  config,
}: {
  answer: Answer
  instrument: InstrumentId
  config: InstrumentConfig | undefined
}) {
  if ('textRo' in answer) return <Inline text={answer.textRo} />
  if ('note' in answer) {
    if (answer.show === 'staff') {
      return (
        <span className="pointer-events-none w-full">
          <Staff events={noteRun([answer.note])} instrument={config} width={130} />
        </span>
      )
    }
    return <span>{nameRo(answer.note)}</span>
  }
  const shape = answer.show === 'diagram' ? chordShapeOf(answer.chord, instrument) : undefined
  return shape ? (
    // Without its symbol: that would be the answer.
    <ChordDiagram shape={shape} width={96} showSymbol={false} />
  ) : (
    <span>{displayChordSymbol(answer.chord)}</span>
  )
}

/** Rich text on one line: **bold** and the inline note symbols. */
function Inline({ text }: { text: string }) {
  return parseRichText(text).map((segment, i) => {
    const content = segment.kind === 'text' ? segment.text : segment.symbol
    return segment.bold ? <strong key={i}>{content}</strong> : <span key={i}>{content}</span>
  })
}

function PromptView({
  prompt,
  instrument,
  config,
}: {
  prompt: Prompt
  instrument: InstrumentId
  config: InstrumentConfig | undefined
}) {
  if (prompt.kind === 'sound') return <SoundPrompt sound={prompt.sound} instrument={instrument} />
  if (prompt.kind === 'fretboard') {
    return config ? <BoardPrompt board={prompt} config={config} /> : null
  }
  if (prompt.kind === 'chordDiagram') {
    // Without its symbol, which is what the question asks. Content validation
    // (diagramProblems) makes sure the instrument has the shape.
    const shape = chordShapeOf(prompt.chord, instrument)
    return shape ? (
      <div className="flex justify-center rounded-xl border-2 border-line bg-surface-raised p-3">
        <ChordDiagram shape={shape} width={160} showSymbol={false} />
      </div>
    ) : null
  }
  return <VisualCard visual={prompt} instrument={instrument} config={config} />
}

/** The question's dots, lit like a target and without their note names. */
function BoardPrompt({
  board,
  config,
}: {
  board: Extract<Visual, { kind: 'fretboard' }>
  config: InstrumentConfig
}) {
  return (
    <div
      className="rounded-xl border-2 border-line bg-surface-raised p-3"
      data-testid="prompt-board"
    >
      <Fretboard
        instrument={config}
        fretRange={boardRange(config, board.markers, board.fretRange)}
        markers={board.markers.map((m) => ({
          string: m.string,
          fret: m.fret,
          ...(m.label ? { label: m.label } : {}),
          ...(m.finger ? { finger: m.finger } : {}),
          state: 'target' as const,
        }))}
        showFretNumbers
      />
    </div>
  )
}

/** Big "Ascultă" button and the slow one; it plays once by itself when shown. */
function SoundPrompt({ sound, instrument }: { sound: Sound; instrument: InstrumentId }) {
  const handle = useRef<PlaybackHandle | null>(null)

  const play = (slow: boolean) => {
    handle.current?.stop()
    handle.current = null
    if (sound.kind === 'note') {
      void playNote(sound.note, NOTE_SECONDS)
    } else if (sound.kind === 'chord') {
      void playChord(chordSound(sound.chord, instrument), {
        strum: sound.strum,
        ...(slow ? { spreadMs: SLOW_SPREAD_MS, duration: 3 } : {}),
      })
    } else {
      handle.current = playSequence(sound.events, slow ? sound.bpm * SLOW_TEMPO : sound.bpm)
    }
  }

  const played = useRef(false)
  const playRef = useRef(play)
  useEffect(() => {
    playRef.current = play
  })
  useEffect(() => {
    // Once, even when React mounts the effect twice in development.
    if (!played.current) {
      played.current = true
      playRef.current(false)
    }
    return () => handle.current?.stop()
  }, [])

  return (
    <div className="flex items-end justify-center gap-4 py-2">
      <button
        type="button"
        aria-label={ro.choice.play}
        onClick={() => play(false)}
        className={cn(
          'flex size-28 items-center justify-center rounded-xl border-b-4 border-primary-strong',
          'bg-primary text-on-color outline-none transition-transform duration-75',
          'focus-visible:ring-4 focus-visible:ring-primary-strong active:translate-y-[2px] active:border-b-2',
        )}
      >
        <SpeakerIcon size={56} />
      </button>
      {hasSlowVersion(sound) && (
        <button
          type="button"
          aria-label={ro.choice.playSlow}
          onClick={() => play(true)}
          className={cn(
            'flex size-16 items-center justify-center rounded-lg border-2 border-b-4 border-line',
            'border-b-line-strong bg-surface-raised text-primary outline-none transition-transform duration-75',
            'focus-visible:ring-4 focus-visible:ring-primary-strong active:translate-y-[2px] active:border-b-2',
          )}
        >
          <TurtleIcon size={30} />
        </button>
      )}
    </div>
  )
}
