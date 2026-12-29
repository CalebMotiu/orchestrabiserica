/**
 * E6-09 — Build (docs/design/04 Pas 6 — construiește gama): active theory.
 * (a) a scale, tapping its notes in order on buttons or on the fretboard;
 * (b) the notes of a chord; (c) the degree (I, IV, V…) under each chord of a
 * progression; (d) the same chords moved to another key. The shell's
 * "Verifică" checks the answer once it is complete.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { playChord, playNote, playSequence, type PlaybackHandle } from '@/audio/engine'
import { ACCENT } from '@/components/instruments/accent'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { SpeakerIcon, StopIcon } from '@/components/ui/icons'
import { displayChordSymbol, type Chord } from '@/core/chords'
import { getInstrumentConfig, type InstrumentConfig } from '@/core/instruments'
import { nameRo, toMidi } from '@/core/pitch'
import { keyNameRo, type PitchClass } from '@/core/scales'
import { ro, type InstrumentId } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepOf } from '../schema'
import type { StepOutcome } from '../player/session'
import type { StepProps } from '../player/steps'
import {
  checkChordNotes,
  checkDegrees,
  checkScaleMidis,
  checkScaleNotes,
  checkTranspose,
  chordOptions,
  chordOutcome,
  degreeOptions,
  degreesOutcome,
  pitchAbove,
  sameChord,
  scaleButtons,
  scaleFixes,
  scaleOutcome,
  scaleTarget,
  spellInScale,
  transposeOptions,
  transposeOutcome,
  type SlotCheck,
} from './buildModel'
import { boardRange, chordSound, isFretted, noteRun } from './explainModel'

type BuildData = StepOf<'build'>
type Task = BuildData['task']
type TaskOf<M extends Task['mode']> = Extract<Task, { mode: M }>
type ModeProps<M extends Task['mode']> = Omit<StepProps<BuildData>, 'step'> & { task: TaskOf<M> }

const CARD = 'rounded-xl border-2 border-line bg-surface-raised p-3'
const pcName = (pc: PitchClass) => nameRo({ ...pc, octave: 4 })

export function BuildStep({ step, ...props }: StepProps<BuildData>) {
  const { task } = step
  switch (task.mode) {
    case 'scale':
      return task.input === 'fretboard' && isFretted(props.instrument) ? (
        <ScaleOnBoard {...props} task={task} config={getInstrumentConfig(props.instrument)} />
      ) : (
        <ScaleWithButtons {...props} task={task} />
      )
    case 'chord':
      return <ChordNotes {...props} task={task} />
    case 'degrees':
      return <Degrees {...props} task={task} />
    case 'transpose':
      return <Transpose {...props} task={task} />
  }
}

/** Reports the answer to the shell once it is complete; nothing while it is not. */
function usePending(
  onPending: StepProps['onPending'],
  complete: boolean,
  check: () => StepOutcome,
) {
  const checkRef = useRef(check)
  useEffect(() => {
    checkRef.current = check
  })
  // The check reads the latest answer, so it only needs reporting when completeness changes.
  useEffect(() => {
    onPending(complete ? () => checkRef.current() : null)
  }, [onPending, complete])
}

type ButtonState = 'idle' | 'selected' | 'used' | 'correct' | 'wrong' | 'missed'

const BUTTON: Record<ButtonState, string> = {
  idle: 'border-line border-b-line-strong bg-surface-raised text-primary',
  selected: 'border-primary-strong bg-primary text-on-color',
  used: 'border-surface-sunken bg-surface-sunken text-ink-muted',
  correct: 'border-success bg-success-soft text-success-strong',
  wrong: 'border-error bg-error-soft text-error-strong',
  missed: 'border-dashed border-success bg-surface-raised text-success-strong',
}

function PadButton({
  state,
  disabled,
  pressed,
  label,
  onClick,
  children,
}: {
  state: ButtonState
  disabled?: boolean
  pressed?: boolean
  label?: string
  onClick(): void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      data-state={state}
      aria-pressed={pressed}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'min-h-14 rounded-lg border-2 border-b-4 px-1 text-body-lg font-extrabold outline-none',
        'transition-transform duration-75 focus-visible:ring-4 focus-visible:ring-primary-strong',
        !disabled && 'active:translate-y-[2px] active:border-b-2',
        BUTTON[state],
      )}
    >
      {children}
    </button>
  )
}

/** The design's slots: filled in the instrument colour, the next one dashed with "?", the rest numbered. */
function NoteSlots({
  instrument,
  notes,
  total,
  check,
  disabled,
  onRemove,
}: {
  instrument: InstrumentId
  notes: readonly PitchClass[]
  total: number
  check: SlotCheck | undefined
  disabled: boolean
  onRemove(index: number): void
}) {
  const accent = ACCENT[instrument]
  return (
    <ol className={cn(CARD, 'grid grid-cols-4 gap-2')}>
      {Array.from({ length: total }, (_, i) => {
        const note = notes[i]
        const result = check ? (check.slots[i] ? 'correct' : 'wrong') : undefined
        if (note) {
          return (
            <li key={i}>
              <button
                type="button"
                data-slot={i}
                data-result={result}
                disabled={disabled}
                aria-label={ro.build.slotFilled(i + 1, pcName(note))}
                onClick={() => onRemove(i)}
                className={cn(
                  'h-12 w-full rounded-lg text-body-lg font-extrabold text-on-color',
                  result === 'correct' ? 'bg-success' : result === 'wrong' ? 'bg-error' : accent.bg,
                )}
              >
                {pcName(note)}
              </button>
            </li>
          )
        }
        const next = i === notes.length && !check
        return (
          <li
            key={i}
            data-slot={i}
            data-result={result}
            aria-label={ro.build.slot(i + 1)}
            className={cn(
              'flex h-12 items-center justify-center rounded-lg text-body font-bold',
              next
                ? cn('border-2 border-dashed', accent.border, accent.text)
                : result === 'wrong'
                  ? 'border-2 border-error bg-error-soft text-error-strong'
                  : 'bg-surface-sunken text-ink-muted',
            )}
          >
            {next ? '?' : i + 1}
          </li>
        )
      })}
    </ol>
  )
}

function ListenButton({
  label,
  play,
}: {
  label: string
  /** A handle for a sequence (Stop while it plays); undefined for a one-shot sound. */
  play(): PlaybackHandle | undefined
}) {
  const [playing, setPlaying] = useState(false)
  const handle = useRef<PlaybackHandle | undefined>(undefined)
  useEffect(() => () => handle.current?.stop(), [])
  const toggle = () => {
    if (handle.current) {
      handle.current.stop()
      return
    }
    const h = play()
    if (!h) return
    handle.current = h
    setPlaying(true)
    void h.finished.then(() => {
      if (handle.current === h) handle.current = undefined
      setPlaying(false)
    })
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="mx-auto flex min-h-tap items-center gap-2 rounded-pill px-4 font-bold text-primary"
    >
      {playing ? <StopIcon size={20} /> : <SpeakerIcon size={22} />}
      {label}
    </button>
  )
}

const Instruction = ({ children }: { children: string }) => (
  <p className="text-body-lg font-bold">{children}</p>
)

// ---------------------------------------------------------------- (a) scale, buttons

function ScaleWithButtons({ task, instrument, outcome, onPending }: ModeProps<'scale'>) {
  const target = useMemo(() => scaleTarget(task.tonic, task.scale), [task.tonic, task.scale])
  const [buttons] = useState(() => scaleButtons(target))
  /** Button ids, in slot order. */
  const [picked, setPicked] = useState<number[]>([])
  const checked = outcome !== undefined
  const notes = picked.map((id) => buttons.find((b) => b.id === id)?.note as PitchClass)
  const check = () => checkScaleNotes(target, notes)
  usePending(onPending, picked.length === target.length, () =>
    scaleOutcome(check(), task.tonic, task.scale),
  )

  const pick = (id: number, note: PitchClass) => {
    if (picked.length >= target.length) return
    const slot = target[picked.length]
    const sameAsSlot = slot && slot.step === note.step && slot.alter === note.alter
    void playNote(sameAsSlot ? slot : pitchAbove(note, task.tonic), 0.8)
    setPicked([...picked, id])
  }

  return (
    <div className="flex flex-col gap-4">
      <Instruction>{ro.build.scaleInstruction(nameRo(task.tonic))}</Instruction>
      <NoteSlots
        instrument={instrument}
        notes={notes}
        total={target.length}
        check={checked ? check() : undefined}
        disabled={checked}
        onRemove={(i) => setPicked(picked.filter((_, k) => k !== i))}
      />
      <div className="grid grid-cols-4 gap-3" role="group" aria-label={ro.build.notes}>
        {buttons.map(({ id, note }) => {
          const used = picked.includes(id)
          return (
            <PadButton
              key={id}
              state={used ? 'used' : 'idle'}
              disabled={checked || used}
              onClick={() => pick(id, note)}
            >
              {pcName(note)}
            </PadButton>
          )
        })}
      </div>
      <ListenButton label={ro.build.listenScale} play={() => playSequence(noteRun(target), 100)} />
    </div>
  )
}

// ---------------------------------------------------------------- (a) scale, fretboard

function ScaleOnBoard({
  task,
  instrument,
  outcome,
  onPending,
  config,
}: ModeProps<'scale'> & { config: InstrumentConfig }) {
  const target = useMemo(() => scaleTarget(task.tonic, task.scale), [task.tonic, task.scale])
  const [taps, setTaps] = useState<{ string: number; fret: number; midi: number }[]>([])
  const checked = outcome !== undefined
  const midis = taps.map((t) => t.midi)
  const check = () => checkScaleMidis(task.tonic, task.scale, midis)
  usePending(onPending, taps.length === target.length, () =>
    scaleOutcome(check(), task.tonic, task.scale),
  )
  const result = checked ? check() : undefined

  const frets = boardRange(config, [], task.fretRange)
  const markers: FretboardMarker[] = taps.map((t, i) => ({
    string: t.string,
    fret: t.fret,
    label: String(i + 1),
    state: result ? (result.slots[i] ? 'correct' : 'wrong') : 'target',
  }))
  // After checking: the right place of each wrong note, dashed.
  if (result) {
    for (const fix of scaleFixes(task.tonic, task.scale, taps, config, frets)) {
      markers.push({
        string: fix.string,
        fret: fix.fret,
        label: String(fix.slot + 1),
        state: 'next',
      })
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Instruction>{ro.build.scaleOnBoard(nameRo(task.tonic))}</Instruction>
      <NoteSlots
        instrument={instrument}
        notes={midis.map((m) => spellInScale(m, target))}
        total={target.length}
        check={result}
        disabled={checked}
        onRemove={(i) => setTaps(taps.filter((_, k) => k !== i))}
      />
      <div className={CARD}>
        <Fretboard
          instrument={config}
          fretRange={frets}
          markers={markers}
          showFretNumbers
          soundOnTap={!checked}
          onPositionTap={
            checked || taps.length >= target.length
              ? undefined
              : (string, fret, pitch) => setTaps([...taps, { string, fret, midi: toMidi(pitch) }])
          }
        />
      </div>
      <ListenButton label={ro.build.listenScale} play={() => playSequence(noteRun(target), 100)} />
    </div>
  )
}

// ---------------------------------------------------------------- (b) chord

function ChordNotes({ task, instrument, outcome, onPending }: ModeProps<'chord'>) {
  const options = useMemo(() => chordOptions(task.chord), [task.chord])
  const [picked, setPicked] = useState<PitchClass[]>([])
  const checked = outcome !== undefined
  const has = (pc: PitchClass) => picked.some((p) => p.step === pc.step && p.alter === pc.alter)
  usePending(onPending, picked.length > 0, () =>
    chordOutcome(task.chord, checkChordNotes(task.chord, picked)),
  )
  const result = checked ? checkChordNotes(task.chord, picked) : undefined
  const inChord = (pc: PitchClass) =>
    result !== undefined &&
    [...result.hits, ...result.missed].some((t) => t.step === pc.step && t.alter === pc.alter)

  const stateOf = (pc: PitchClass): ButtonState => {
    if (!result) return has(pc) ? 'selected' : 'idle'
    if (has(pc)) return inChord(pc) ? 'correct' : 'wrong'
    return inChord(pc) ? 'missed' : 'idle'
  }

  const toggle = (pc: PitchClass) => {
    if (has(pc)) {
      setPicked(picked.filter((p) => !(p.step === pc.step && p.alter === pc.alter)))
    } else {
      void playNote({ ...pc, octave: 4 }, 0.8)
      setPicked([...picked, pc])
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Instruction>{ro.build.chordInstruction(displayChordSymbol(task.chord))}</Instruction>
      <div className="grid grid-cols-4 gap-3" role="group" aria-label={ro.build.notes}>
        {options.map((pc) => (
          <PadButton
            key={`${pc.step}${pc.alter}`}
            state={stateOf(pc)}
            pressed={has(pc)}
            disabled={checked}
            onClick={() => toggle(pc)}
          >
            {pcName(pc)}
          </PadButton>
        ))}
      </div>
      {checked && (
        <ListenButton
          label={ro.build.listenChord}
          play={() => {
            void playChord(chordSound(task.chord, instrument))
            return undefined
          }}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------- (c) degrees and (d) transpose

/**
 * Chord cards with an answer slot under each: tap a card to choose it (the first
 * empty one is chosen to begin with), then a button to fill it.
 */
function ChordSlots<A>({
  chords,
  answers,
  active,
  check,
  disabled,
  show,
  onSelect,
}: {
  chords: readonly Chord[]
  answers: readonly (A | undefined)[]
  active: number
  check: SlotCheck | undefined
  disabled: boolean
  show(answer: A): string
  onSelect(index: number): void
}) {
  return (
    <ol className="flex flex-wrap justify-center gap-2">
      {chords.map((chord, i) => {
        const answer = answers[i]
        const result = check ? (check.slots[i] ? 'correct' : 'wrong') : undefined
        return (
          <li key={i}>
            <button
              type="button"
              data-slot={i}
              data-result={result}
              aria-pressed={!check && i === active}
              aria-label={ro.build.chordSlot(i + 1, displayChordSymbol(chord))}
              disabled={disabled}
              onClick={() => onSelect(i)}
              className={cn(
                'flex w-18 flex-col items-center gap-1 rounded-xl border-2 bg-surface-raised p-2 outline-none',
                'focus-visible:ring-4 focus-visible:ring-primary-strong',
                !check && i === active ? 'border-primary ring-4 ring-primary-soft' : 'border-line',
              )}
            >
              <span className="text-heading font-extrabold">{displayChordSymbol(chord)}</span>
              <span
                className={cn(
                  'flex h-10 w-full items-center justify-center rounded-lg text-body-lg font-extrabold',
                  result === 'correct'
                    ? 'bg-success text-on-color'
                    : result === 'wrong'
                      ? 'bg-error text-on-color'
                      : answer !== undefined
                        ? 'bg-primary text-on-color'
                        : 'border-2 border-dashed border-line-strong text-ink-muted',
                )}
              >
                {answer !== undefined ? show(answer) : '?'}
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

/** The slot answers and which one is being filled. */
function useSlots<A>(count: number) {
  const [answers, setAnswers] = useState<(A | undefined)[]>(() => Array(count).fill(undefined))
  const [active, setActive] = useState(0)
  const fill = (answer: A) => {
    const next = answers.map((a, i) => (i === active ? answer : a))
    setAnswers(next)
    // On to the next empty slot (after this one, then from the start).
    const order = [...next.keys()].map((k) => (active + 1 + k) % count)
    const empty = order.find((i) => next[i] === undefined)
    if (empty !== undefined) setActive(empty)
  }
  const complete = answers.every((a) => a !== undefined)
  return { answers, active, setActive, fill, complete }
}

function Degrees({ task, outcome, onPending }: ModeProps<'degrees'>) {
  const options = useMemo(() => degreeOptions(task.key), [task.key])
  const slots = useSlots<number>(task.chords.length)
  const checked = outcome !== undefined
  const check = () => checkDegrees(task.key, task.chords, slots.answers)
  usePending(onPending, slots.complete, () => degreesOutcome(check(), task.key, task.chords))
  const roman = (degree: number) => options.find((o) => o.degree === degree)?.roman ?? '?'

  return (
    <div className="flex flex-col gap-4">
      <Instruction>{ro.build.degreesInstruction(keyNameRo(task.key))}</Instruction>
      <ChordSlots
        chords={task.chords}
        answers={slots.answers}
        active={slots.active}
        check={checked ? check() : undefined}
        disabled={checked}
        show={roman}
        onSelect={slots.setActive}
      />
      <div className="grid grid-cols-4 gap-3" role="group" aria-label={ro.build.degrees}>
        {options.map(({ degree, roman: label }) => (
          <PadButton
            key={degree}
            state={slots.answers[slots.active] === degree && !checked ? 'selected' : 'idle'}
            disabled={checked}
            onClick={() => slots.fill(degree)}
          >
            {label}
          </PadButton>
        ))}
      </div>
      <ProgressionListen chords={task.chords} />
    </div>
  )
}

function Transpose({ task, outcome, onPending }: ModeProps<'transpose'>) {
  const options = useMemo(
    () => transposeOptions(task.fromKey, task.toKey, task.chords),
    [task.fromKey, task.toKey, task.chords],
  )
  const slots = useSlots<Chord>(task.chords.length)
  const checked = outcome !== undefined
  const check = () => checkTranspose(task.fromKey, task.toKey, task.chords, slots.answers)
  usePending(onPending, slots.complete, () =>
    transposeOutcome(check(), task.fromKey, task.toKey, task.chords),
  )
  const current = slots.answers[slots.active]

  return (
    <div className="flex flex-col gap-4">
      <Instruction>
        {ro.build.transposeInstruction(keyNameRo(task.fromKey), keyNameRo(task.toKey))}
      </Instruction>
      <ChordSlots
        chords={task.chords}
        answers={slots.answers}
        active={slots.active}
        check={checked ? check() : undefined}
        disabled={checked}
        show={displayChordSymbol}
        onSelect={slots.setActive}
      />
      <div className="grid grid-cols-4 gap-3" role="group" aria-label={ro.build.chords}>
        {options.map((chord) => (
          <PadButton
            key={displayChordSymbol(chord)}
            state={current && sameChord(current, chord) && !checked ? 'selected' : 'idle'}
            disabled={checked}
            onClick={() => slots.fill(chord)}
          >
            {displayChordSymbol(chord)}
          </PadButton>
        ))}
      </div>
    </div>
  )
}

/** Plays the progression, one chord per half note, on the piano. */
function ProgressionListen({ chords }: { chords: readonly Chord[] }) {
  return (
    <ListenButton
      label={ro.build.listen}
      play={() =>
        playSequence(
          chords.map((c) => ({
            kind: 'note' as const,
            pitches: chordSound(c, 'piano'),
            duration: { value: 'h' as const, dots: 0 as const },
          })),
          90,
        )
      }
    />
  )
}
