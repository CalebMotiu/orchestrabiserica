/**
 * E7-04 — Latency calibration (Settings): after a count-in the metronome
 * clicks 8 times; the kid plucks a string on each click. Where the onsets fall
 * after the clicks (beyond the output latency the browser reports) is the
 * device's offset, saved in settings and used by rhythm and mic exercises.
 */
import { useEffect, useRef, useState } from 'react'
import { metronome } from '@/audio/metronome'
import { Button } from '@/components/ui/Button'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { MicGate } from './MicGate'
import { MicLevel } from './MicLevel'
import {
  CALIBRATION_BPM,
  CALIBRATION_CLICKS,
  measureLatency,
  type CalibrationResult,
} from './timing'
import { useMicAnalysis } from './useMic'

type Phase = { name: 'intro' } | { name: 'running' } | { name: 'done'; result: CalibrationResult }

export interface LatencyCalibrationProps {
  onSave(offsetMs: number): void
}

export function LatencyCalibration({ onSave }: LatencyCalibrationProps) {
  return (
    <MicGate layout="page">
      <Calibration onSave={onSave} />
    </MicGate>
  )
}

function Calibration({ onSave }: LatencyCalibrationProps) {
  const [phase, setPhase] = useState<Phase>({ name: 'intro' })
  const [beat, setBeat] = useState<number | null>(null)
  const onsets = useRef<number[]>([])
  const run = useRef(0)

  useMicAnalysis(
    (a) => {
      if (a.onset !== null) onsets.current.push(a.onset)
    },
    { enabled: phase.name === 'running' },
  )

  // Leaving the screen stops the clicks and drops a measurement in progress.
  useEffect(
    () => () => {
      run.current++
      metronome.stop()
    },
    [],
  )

  const start = async () => {
    const token = ++run.current
    onsets.current = []
    setBeat(null)
    setPhase({ name: 'running' })
    const unsubscribe = metronome.subscribe((e) => {
      if (e.type === 'beat' && token === run.current) setBeat(e.beat)
    })
    const started = await metronome.start({
      bpm: CALIBRATION_BPM,
      beatsPerMeasure: 4,
      accentFirst: true,
      countInMeasures: 1,
      clicks: 'always',
    })
    if (!started || token !== run.current) {
      unsubscribe()
      return
    }
    const clicks = Array.from(
      { length: CALIBRATION_CLICKS },
      (_, i) => metronome.timeOfBeat(i) ?? started.downbeat,
    )
    const latency = metronome.outputLatency()
    const lastClick = clicks.at(-1) ?? started.downbeat
    // From now (before the count-in) until the last click has been heard and played.
    const now = metronome.getTransportTime() ?? 0
    const wait = (lastClick - started.downbeat - now + latency + 0.6) * 1000
    setTimeout(() => {
      if (token !== run.current) return
      unsubscribe()
      metronome.stop()
      setBeat(null)
      setPhase({ name: 'done', result: measureLatency(clicks, onsets.current, latency) })
    }, wait)
  }

  if (phase.name === 'running') {
    const counting = beat !== null && beat < 0
    const n = beat === null ? 0 : Math.min(CALIBRATION_CLICKS, beat + 1)
    return (
      <div className="flex flex-col items-center gap-4 py-2" aria-live="polite">
        <p className="text-heading">
          {counting ? String(-(beat ?? 0)) : ro.calibration.listening(n, CALIBRATION_CLICKS)}
        </p>
        <ol className="flex gap-2" aria-hidden>
          {Array.from({ length: CALIBRATION_CLICKS }, (_, i) => (
            <li
              key={i}
              className={cn(
                'size-4 rounded-pill border-2',
                i < n ? 'border-primary bg-primary' : 'border-line-strong',
              )}
            />
          ))}
        </ol>
        <MicLevel className="w-full" />
      </div>
    )
  }

  if (phase.name === 'done') {
    const { result } = phase
    return (
      <div className="flex flex-col gap-4">
        <p
          role="status"
          className={cn(
            'text-body font-bold',
            result.ok ? 'text-success-strong' : 'text-error-strong',
          )}
        >
          {result.ok
            ? ro.calibration.result(result.offsetMs)
            : ro.calibration.failed[result.reason]}
        </p>
        {result.ok && (
          <Button block onClick={() => onSave(result.offsetMs)}>
            {ro.calibration.save}
          </Button>
        )}
        <Button block variant="secondary" onClick={() => void start()}>
          {ro.calibration.again}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body">{ro.calibration.intro(CALIBRATION_CLICKS)}</p>
      <MicLevel />
      <Button block size="lg" onClick={() => void start()}>
        {ro.calibration.start}
      </Button>
    </div>
  )
}
