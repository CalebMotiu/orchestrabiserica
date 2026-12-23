/**
 * E7-05 — Mic exercise "tremolo" (docs/design/05 Tremolo — viteză și
 * regularitate): hold the note(s) on the staff in tremolo; live gauges show the
 * speed (strokes per second) and how even the strokes are, with a tip. Measured
 * tremolo (M30) asks for 16ths at the tempo; free tremolo (M31) for at least 8
 * strokes a second. Thresholds: src/features/mic/tremoloConfig.ts.
 */
import { useMemo, useRef, useState } from 'react'
import { ACCENT } from '@/components/instruments/accent'
import { Staff } from '@/components/notation/Staff'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { getInstrumentConfig, preferredPosition, stringNameRo } from '@/core/instruments'
import { fromMidi, nameRo } from '@/core/pitch'
import { MicExerciseShell } from '@/features/mic/exercise/MicExerciseShell'
import { LevelGauge } from '@/features/mic/exercise/LevelGauge'
import { useMicRun } from '@/features/mic/exercise/useMicRun'
import { noteSlots, runEnd } from '@/features/mic/micNotesModel'
import { TREMOLO_CONFIG } from '@/features/mic/tremoloConfig'
import {
  judgeTremolo,
  regularityGauge,
  speedGauge,
  targetSpeed,
  tremoloStats,
  type TremoloInput,
  type TremoloStats,
} from '@/features/mic/tremoloModel'
import { useMicAnalysis } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepProps } from '../player/steps'
import type { StepOf } from '../schema'
import { isFretted } from './explainModel'

type MicTremoloData = StepOf<'micTremolo'>

export function MicTremoloStep({
  step,
  instrument,
  outcome,
  onComplete,
}: StepProps<MicTremoloData>) {
  const { events, timeSig, bpm, mode } = step
  const slots = useMemo(() => noteSlots(events, timeSig), [events, timeSig])
  const notes = slots.filter((s) => s.kind === 'note')
  const end = runEnd(slots)
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined

  const input = useRef<
    TremoloInput & { onsets: number[]; pitches: { time: number; midi: number }[] }
  >({
    onsets: [],
    pitches: [],
  })
  const [heard, setHeard] = useState<number | null>(null)
  const [live, setLive] = useState<TremoloStats | null>(null)
  const [completed, setCompleted] = useState(false)
  const done = useRef(false)

  const run = useMicRun({
    bpm,
    beatsPerMeasure: timeSig.beats,
    onTick: (now) => {
      if (done.current) return
      if (now < end) {
        // Live gauges: the strokes of the last moment.
        const span = (TREMOLO_CONFIG.liveSeconds * run.bpm) / 60
        setLive(
          now > 0
            ? tremoloStats(slots, input.current, run.bpm, { from: now - span, to: now })
            : null,
        )
        return
      }
      done.current = true
      run.finish()
      setCompleted(true)
      const target = targetSpeed(mode, run.bpm, step.minStrokesPerSecond)
      const r = judgeTremolo(tremoloStats(slots, input.current, run.bpm), target)
      onComplete({
        correct: r.stars >= 1,
        stars: r.stars,
        accuracy: r.heldShare,
        score: r.stars / 3,
        message: [
          r.held ? ro.micTremolo.noteHeld : ro.micTremolo.noteNotHeld,
          ro.micTremolo.summary(r.speed ?? 0, r.regularity ?? 0),
        ].join(' '),
      })
    },
  })

  useMicAnalysis(
    (a) => {
      if (a.onset !== null) {
        const beat = run.beatOf(a.onset)
        if (beat !== null) input.current.onsets.push(beat)
      }
      if (a.pitch.midi !== null) {
        const beat = run.beatOf(a.time)
        if (beat !== null) input.current.pitches.push({ time: beat, midi: a.pitch.midi })
        setHeard(a.pitch.midi)
      }
    },
    { enabled: run.phase === 'running' && !completed },
  )

  const start = () => {
    input.current = { onsets: [], pitches: [] }
    setHeard(null)
    setLive(null)
    void run.start()
  }

  const now = run.now ?? 0
  const running = run.phase === 'running'
  const target = targetSpeed(mode, run.bpm, step.minStrokesPerSecond)
  const speed = speedGauge(live?.speed ?? null, target)
  const regularity = regularityGauge(live?.regularity ?? null)
  const current = notes.find((n) => now >= n.start && now < n.end) ?? notes[0]
  const currentPitch = current ? fromMidi(current.midi[0] ?? 60) : undefined
  const place = currentPitch && config ? preferredPosition(currentPitch, config) : undefined
  const where =
    place && config
      ? place.fret === 0
        ? ro.micTremolo.open(stringNameRo(place.string, config))
        : ro.micTremolo.fretted(stringNameRo(place.string, config), place.fret)
      : undefined
  const beatInMeasure = Math.max(0, Math.floor(now)) % timeSig.beats

  const tip = !live?.speed
    ? null
    : live.heldShare < TREMOLO_CONFIG.noteHeldShare
      ? ro.micTremolo.tips.wrongNote
      : speed.level !== 'good'
        ? ro.micTremolo.tips.slow
        : regularity.level !== 'good'
          ? ro.micTremolo.tips.uneven
          : ro.micTremolo.tips.good

  return (
    <MicExerciseShell
      run={run}
      lessonBpm={bpm}
      timeSig={timeSig}
      heard={heard !== null ? nameRo(fromMidi(heard)) : null}
      countInHint={currentPitch && where ? `${nameRo(currentPitch)} · ${where}` : undefined}
      onStart={start}
      onSkip={() => {
        done.current = true
        setCompleted(true)
        onComplete({ correct: true, skipped: true })
      }}
      finished={outcome !== undefined || completed}
    >
      <div className="flex flex-col gap-3 rounded-xl border-2 border-line bg-surface-raised p-3">
        <Staff
          events={events}
          timeSignature={timeSig}
          instrument={config}
          highlightIndex={running ? current?.index : undefined}
        />
        <div className="flex items-center justify-between text-small font-bold">
          <span className={ACCENT[instrument].text}>{where}</span>
          {running && now >= 0 && (
            <span className="text-ink-muted">
              {ro.micExercise.beat(beatInMeasure + 1, timeSig.beats)}
            </span>
          )}
        </div>
        <ProgressBar
          value={running ? Math.min(1, Math.max(0, now / end)) : 0}
          tone="success"
          label={ro.player.progress}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <LevelGauge
          label={ro.micTremolo.speed}
          value={live?.speed ? speed.value : null}
          level={speed.level}
          caption={live?.speed ? ro.micTremolo.levels[speed.level] : '–'}
        />
        <LevelGauge
          label={ro.micTremolo.regularity}
          value={live?.regularity ?? null}
          level={regularity.level}
          caption={
            live?.regularity !== null && live?.regularity !== undefined
              ? ro.micTremolo.regularityValue(
                  ro.micTremolo.levels[regularity.level],
                  Math.round(live.regularity * 100),
                )
              : '–'
          }
        />
      </div>

      {tip && (
        <p
          className={cn(
            'rounded-md px-4 py-3 text-body font-bold',
            tip === ro.micTremolo.tips.good
              ? 'bg-success-soft text-success-strong'
              : 'bg-warning-soft text-warning-ink',
          )}
        >
          {tip}
        </p>
      )}
    </MicExerciseShell>
  )
}
