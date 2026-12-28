/**
 * E7-07 — Mic exercise "chord changes" (guitar chord and rhythm lessons): a
 * staff line with chord symbols and strum arrows, the diagram of the current
 * and the next chord, count-in and metronome. Each measure is checked for the
 * chord (E7-06) and for strums on the beats (E7-04); fingerpicking measures
 * are checked for the chord only.
 */
import { useMemo, useRef, useState } from 'react'
import { ChordDiagram } from '@/components/instruments/ChordDiagram'
import { Staff } from '@/components/notation/Staff'
import { displayChordSymbol, formatChordSymbol } from '@/core/chords'
import { shapeFor } from '@/core/chordShapes'
import { getInstrumentConfig, writtenToSounding } from '@/core/instruments'
import { parse } from '@/core/pitch'
import { averageChroma, matchChord, STRUM_WINDOW } from '@/features/mic/chroma'
import { MicExerciseShell } from '@/features/mic/exercise/MicExerciseShell'
import { useMicRun } from '@/features/mic/exercise/useMicRun'
import {
  beatsPerMeasure,
  capoShapeSymbol,
  chordStaff,
  judgeChords,
  strumPositions,
  techniqueOf,
  type ChordExercise,
  type ChordFrame,
  type ChordsResult,
} from '@/features/mic/micChordsModel'
import { useMicAnalysis } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepProps } from '../player/steps'
import type { StepOf } from '../schema'
import { isFretted } from './explainModel'

type MicChordsData = StepOf<'micChords'>

/** Frames kept for judging: enough for the longest exercise. */
const MAX_FRAMES = 20000

export function MicChordsStep({ step, instrument, outcome, onComplete }: StepProps<MicChordsData>) {
  const { measures, timeSig, bpm, technique, techniques } = step
  const exercise: ChordExercise = useMemo(
    () => ({ measures, timeSig, technique, techniques, strum: step.strum }),
    [measures, timeSig, technique, techniques, step.strum],
  )
  const symbols = useMemo(() => measures.map(formatChordSymbol), [measures])
  // With a capo the measures are the sounding chords; the diagrams show the shapes to play.
  const shapes = useMemo(
    () => measures.map((c) => (step.capo ? capoShapeSymbol(c, step.capo) : formatChordSymbol(c))),
    [measures, step.capo],
  )
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined
  // Strums are drawn on the middle line of the staff.
  const slash = config ? writtenToSounding(parse('B4'), config) : parse('B4')
  const staff = useMemo(() => chordStaff(exercise, symbols, slash), [exercise, symbols, slash])
  const B = beatsPerMeasure(timeSig)
  const positions = strumPositions(exercise)

  const input = useRef({ onsets: [] as number[], frames: [] as ChordFrame[] })
  const [result, setResult] = useState<ChordsResult | null>(null)
  const [heard, setHeard] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)
  const done = useRef(false)

  const run = useMicRun({
    bpm,
    beatsPerMeasure: timeSig.beats,
    onTick: (now) => {
      if (done.current) return
      const r = judgeChords(exercise, input.current, run.bpm, now)
      setResult(r)
      // What the last strum sounded like, once its first 300 ms are in.
      const window = (STRUM_WINDOW * run.bpm) / 60
      const last = input.current.onsets.at(-1)
      const measure = Math.min(measures.length - 1, Math.max(0, Math.floor(now / B)))
      const expected = measures[measure]
      if (last !== undefined && expected && now > last + window) {
        const chroma = averageChroma(
          input.current.frames
            .filter((f) => f.time > last && f.time <= last + window)
            .map((f) => f.chroma),
        )
        if (chroma) setHeard(displayChordSymbol(matchChord(chroma, expected)))
      }
      if (!r.done) return
      done.current = true
      run.finish()
      setCompleted(true)
      onComplete({
        correct: r.stars >= 1,
        stars: r.stars,
        accuracy: r.chordScore,
        score: r.stars / 3,
        message:
          !techniques?.includes('strum') && technique === 'fingerpicking'
            ? ro.micChords.fingerpickingSummary(r.chordScore)
            : ro.micChords.summary(r.chordScore, r.changeScore, r.rhythmScore ?? 0),
      })
    },
  })

  useMicAnalysis(
    (a) => {
      if (a.onset !== null) {
        const beat = run.beatOf(a.onset)
        if (beat !== null) input.current.onsets.push(beat)
      }
      if (a.chroma) {
        const beat = run.beatOf(a.time)
        if (beat !== null && input.current.frames.length < MAX_FRAMES) {
          input.current.frames.push({ time: beat, chroma: a.chroma })
        }
      }
    },
    { enabled: run.phase === 'running' && !completed, chroma: true },
  )

  const start = () => {
    input.current = { onsets: [], frames: [] }
    setResult(null)
    setHeard(null)
    void run.start()
  }

  const running = run.phase === 'running'
  const now = run.now ?? 0
  const measure = running ? Math.min(measures.length - 1, Math.max(0, Math.floor(now / B))) : 0
  const currentSymbol = symbols[measure]
  const currentShape = shapes[measure]
  const nextShape = shapes[measure + 1]
  // The event being played: its strum position in the measure.
  const inMeasure = now - measure * B
  const strumIndex = positions.length
    ? Math.max(0, positions.filter((p) => p.at <= inMeasure + 0.1).length - 1)
    : 0
  const eventOffset =
    step.strum && techniqueOf(exercise, measure) === 'strum'
      ? step.strum.pattern.findIndex(
          (_, i, all) =>
            all.slice(0, i + 1).filter((s) => s !== 'rest' && s !== 'ghost').length ===
            strumIndex + 1,
        )
      : 0
  const highlight =
    running && now >= 0 ? (staff.measureStart[measure] ?? 0) + Math.max(0, eventOffset) : undefined
  const marks = staff.events.map((_, i) => {
    const m = staff.measureStart.indexOf(i)
    const mark = m >= 0 ? result?.measures[m]?.mark : null
    return mark === 'correct' ? 'correct' : mark ? 'wrong' : null
  })

  const diagram = (symbol: string | undefined, label: string, soft: boolean) => {
    const shape = symbol && instrument === 'guitar' ? shapeFor(symbol) : undefined
    // The capo moves the sound, not the shape: say which shape is drawn.
    return (
      <div className={cn('flex flex-1 flex-col items-center gap-1', soft && 'opacity-60')}>
        <p className="text-caption text-ink-muted uppercase">{label}</p>
        {shape ? (
          <ChordDiagram shape={shape} width={110} showStringNames={false} />
        ) : (
          <p className="py-6 text-display font-extrabold">{symbol ?? '–'}</p>
        )}
      </div>
    )
  }

  return (
    <MicExerciseShell
      run={run}
      lessonBpm={bpm}
      timeSig={timeSig}
      heard={heard}
      countInHint={currentSymbol}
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
          events={staff.events}
          timeSignature={timeSig}
          instrument={config}
          chordSymbols={staff.chordSymbols}
          strumArrows={staff.strumArrows}
          highlightIndex={highlight}
          noteMarks={marks}
        />
        <p className="text-small font-bold text-ink-muted">
          {ro.micChords.measure(measure + 1, measures.length)}
          {step.capo ? ` · ${ro.micChords.capo(step.capo)}` : ''}
        </p>
        <div className="flex gap-3">
          {diagram(currentShape, ro.micChords.now, false)}
          {diagram(nextShape, ro.micChords.next, true)}
        </div>
        <ol className="flex flex-wrap gap-2" aria-live="polite">
          {symbols.map((symbol, m) => {
            const mark = result?.measures[m]?.mark
            if (!mark) return null
            return (
              <li
                key={m}
                data-mark={mark}
                className={cn(
                  'rounded-pill border-2 px-3 py-1 text-small font-bold',
                  mark === 'correct'
                    ? 'border-success bg-success-soft text-success-strong'
                    : 'border-error bg-error-soft text-error-strong',
                )}
              >
                {ro.micChords.measureStatus(m + 1, symbol, ro.micChords.marks[mark])}
              </li>
            )
          })}
        </ol>
      </div>
    </MicExerciseShell>
  )
}
