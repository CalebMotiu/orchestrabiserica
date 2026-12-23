/**
 * E6-08 — Tap the rhythm (docs/design/04 Pas 5 — ritm): the rhythm on a staff,
 * a count-in and the metronome, and a big pad (or Space) to tap each note on
 * time. The run ends by itself; then every note shows whether it was early,
 * on time or late. The device's latency calibration (settings) is applied.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { playSequence, type PlaybackHandle } from '@/audio/engine'
import { Staff } from '@/components/notation/Staff'
import { SpeakerIcon, StopIcon } from '@/components/ui/icons'
import { getInstrumentConfig } from '@/core/instruments'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepOf } from '../schema'
import type { StepProps } from '../player/steps'
import { isFretted } from './explainModel'
import { pickingArrows } from './picking'
import { createRhythmClock } from './rhythmClock'
import {
  MATCH_WINDOW,
  alignTap,
  beatUnitOf,
  judgeTaps,
  rhythmOutcome,
  rhythmSlots,
  runLength,
  slotAt,
  type NoteJudgement,
  type RhythmJudgement,
} from './rhythmTapModel'

type RhythmTapData = StepOf<'rhythmTap'>

/** How often the screen follows the clock while running, in ms. */
const FRAME_MS = 30

type Phase = 'idle' | 'starting' | 'running' | 'done'

export function RhythmTapStep({ step, instrument, outcome, onComplete }: StepProps<RhythmTapData>) {
  const { timeSig, bpm, events } = step
  const slots = useMemo(() => rhythmSlots(events, timeSig, bpm), [events, timeSig, bpm])
  const noteCount = slots.filter((s) => s.kind === 'note').length
  const end = runLength(slots)
  const beatSeconds = 60 / bpm
  const offsetMs = useSettingsStore((s) => s.latencyOffsetMs)
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined

  const [clock] = useState(createRhythmClock)
  const [phase, setPhase] = useState<Phase>('idle')
  /** Heard time since the downbeat, for the count-in, beat dots and highlight. */
  const [time, setTime] = useState<number | null>(null)
  const [taps, setTaps] = useState<number[]>([])
  const [judgement, setJudgement] = useState<RhythmJudgement>()
  const tapsRef = useRef(taps)
  useEffect(() => {
    tapsRef.current = taps
  }, [taps])

  const done = phase === 'done' || outcome !== undefined

  // The floating metronome shows the exercise's tempo and meter from the start.
  const configure = useMetronomeStore((s) => s.configure)
  useEffect(() => {
    configure({ bpm, beatsPerMeasure: timeSig.beats })
  }, [configure, bpm, timeSig.beats])

  // Leaving the step stops the metronome.
  useEffect(() => () => clock.stop(), [clock])

  const start = () => {
    if (phase !== 'idle') return
    setPhase('starting')
    void clock
      .start({ bpm, beatsPerMeasure: timeSig.beats, countInMeasures: step.countInMeasures })
      .then(() => setPhase((p) => (p === 'starting' ? 'running' : p)))
  }

  // Follow the clock; finish once the last note can no longer be tapped.
  const finishRef = useRef<(() => void) | undefined>(undefined)
  useEffect(() => {
    finishRef.current = () => {
      clock.stop()
      const result = judgeTaps(slots, tapsRef.current)
      setJudgement(result)
      setPhase('done')
      onComplete(rhythmOutcome(result))
    }
  })
  useEffect(() => {
    if (phase !== 'running') return
    const id = setInterval(() => {
      const transport = clock.transport()
      if (transport === null) return
      const heard = alignTap(transport, clock.latency(), 0)
      setTime(heard)
      if (heard >= end) {
        clearInterval(id)
        finishRef.current?.()
      }
    }, FRAME_MS)
    return () => clearInterval(id)
  }, [phase, clock, end])

  const tap = () => {
    if (phase === 'idle') return start()
    if (phase !== 'running') return
    const transport = clock.transport()
    if (transport === null) return
    const t = alignTap(transport, clock.latency(), offsetMs)
    // Taps well before the downbeat are nerves, not notes.
    if (t < -MATCH_WINDOW) return
    setTaps((all) => [...all, t])
  }

  // Space taps too (laptop); held keys do not repeat.
  const tapRef = useRef(tap)
  useEffect(() => {
    tapRef.current = tap
  })
  useEffect(() => {
    if (done) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return
      e.preventDefault()
      if (!e.repeat) tapRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [done])

  const countIn =
    phase === 'starting'
      ? step.countInMeasures * timeSig.beats || null
      : phase === 'running' && time !== null && time < 0
        ? Math.ceil(-time / beatSeconds - 1e-6)
        : null
  const beatIndex =
    phase === 'running' && time !== null
      ? ((Math.floor(time / beatSeconds + 1e-6) % timeSig.beats) + timeSig.beats) % timeSig.beats
      : null
  const current = phase === 'running' && time !== null ? slotAt(slots, time) : null
  const live = judgeTaps(slots, taps)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <BeatDots beats={timeSig.beats} active={beatIndex} />
        <p className="text-small font-bold text-ink-muted">
          {ro.rhythmTap.tempo(bpm, `${timeSig.beats}/${timeSig.beatValue}`)}
        </p>
      </div>

      <div className="rounded-xl border-2 border-line bg-surface-raised p-3">
        <Staff
          events={events}
          timeSignature={timeSig}
          strumArrows={step.picking ? pickingArrows(events, timeSig) : undefined}
          instrument={config}
          highlightIndex={current?.index}
        />
      </div>

      {done && judgement ? (
        <TimingList notes={judgement.notes} restTaps={judgement.restTaps.length} />
      ) : (
        <>
          <Pad
            label={
              countIn !== null
                ? String(countIn)
                : phase === 'idle'
                  ? ro.rhythmTap.start
                  : ro.rhythmTap.pad
            }
            counting={countIn !== null}
            onTap={tap}
          />
          <p
            className="min-h-6 text-center text-small font-bold text-success-strong"
            aria-live="polite"
            data-testid="live"
          >
            {phase === 'running' && time !== null && time >= 0
              ? ro.rhythmTap.live(live.onTime, noteCount)
              : ''}
          </p>
          {phase === 'idle' && (
            <>
              <p className="text-center text-small text-ink-muted">{ro.rhythmTap.padHint}</p>
              <ListenButton events={events} bpm={bpm} beatUnit={beatUnitOf(timeSig)} />
            </>
          )}
        </>
      )}
    </div>
  )
}

function BeatDots({ beats, active }: { beats: number; active: number | null }) {
  return (
    <ol className="flex gap-2" aria-hidden data-testid="beat-dots">
      {Array.from({ length: beats }, (_, i) => (
        <li
          key={i}
          data-active={i === active || undefined}
          className={cn(
            'size-5 rounded-full border-2',
            i === active
              ? 'border-primary bg-primary ring-4 ring-primary-soft'
              : 'border-ink-muted bg-transparent',
          )}
        />
      ))}
    </ol>
  )
}

/** The big round pad: reacts on pointer down, which is earlier than a click. */
function Pad({ label, counting, onTap }: { label: string; counting: boolean; onTap(): void }) {
  return (
    <div className="flex justify-center py-2">
      <div className="rounded-pill bg-primary-soft p-4">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault()
            onTap()
          }}
          // Keyboard users: Space is handled for the whole page; Enter starts.
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onTap()
            }
          }}
          className={cn(
            'flex size-52 touch-manipulation items-center justify-center rounded-pill border-b-8 border-primary-strong bg-primary font-extrabold text-on-color outline-none select-none',
            'focus-visible:ring-4 focus-visible:ring-primary active:translate-y-[3px] active:border-b-4',
            counting ? 'text-[5rem] leading-none' : 'text-heading',
          )}
        >
          {label}
        </button>
      </div>
    </div>
  )
}

const TIMING_STYLE: Record<NoteJudgement['timing'], string> = {
  ok: 'border-success bg-success-soft text-success-strong',
  early: 'border-warning bg-warning-soft text-warning-ink',
  late: 'border-warning bg-warning-soft text-warning-ink',
  missed: 'border-error bg-error-soft text-error-strong',
}

/** After the run: each note, early / on time / late / missed. */
function TimingList({ notes, restTaps }: { notes: NoteJudgement[]; restTaps: number }) {
  return (
    <section aria-label={ro.rhythmTap.feedback} className="flex flex-col gap-2">
      <ol className="flex flex-wrap gap-2">
        {notes.map((note, i) => (
          <li
            key={note.index}
            data-timing={note.timing}
            className={cn(
              'rounded-pill border-2 px-3 py-1 text-small font-bold',
              TIMING_STYLE[note.timing],
            )}
          >
            {ro.rhythmTap.noteTiming(i + 1, ro.rhythmTap.timing[note.timing])}
            {note.error !== undefined && note.timing !== 'ok' && (
              <span className="font-normal"> ({formatMs(note.error)})</span>
            )}
          </li>
        ))}
      </ol>
      {restTaps > 0 && (
        <p className="text-small font-bold text-error-strong">{ro.rhythmTap.restTaps(restTaps)}</p>
      )}
    </section>
  )
}

const formatMs = (seconds: number) => {
  const ms = Math.round(seconds * 1000)
  return `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(ms)} ms`
}

function ListenButton({
  events,
  bpm,
  beatUnit,
}: {
  events: RhythmTapData['events']
  bpm: number
  beatUnit: ReturnType<typeof beatUnitOf>
}) {
  const [playing, setPlaying] = useState(false)
  const handle = useRef<PlaybackHandle | undefined>(undefined)
  useEffect(() => () => handle.current?.stop(), [])
  const toggle = () => {
    if (handle.current) {
      handle.current.stop()
      return
    }
    const h = playSequence(events, bpm, { beatUnit })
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
      {ro.rhythmTap.listen}
    </button>
  )
}
