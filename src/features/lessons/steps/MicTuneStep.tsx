/**
 * E8-01 (M2) — The tuner flow inside a lesson: the strings are tuned one after
 * another (lowest first, or as listed); the needle and the green zone are the
 * ones of /tuner. A string is done when it stays within ± 5 cents for a second.
 */
import { useEffect, useRef, useState } from 'react'
import { playNote } from '@/audio/engine'
import { CheckIcon } from '@/components/ui/icons'
import { getInstrumentConfig, stringNameRo, type FrettedInstrumentId } from '@/core/instruments'
import { MicGate } from '@/features/mic/MicGate'
import { MicLevel } from '@/features/mic/MicLevel'
import { tunerReading } from '@/features/mic/tuner'
import { TunerGauge } from '@/features/mic/TunerGauge'
import { startTuning, tuneStep, type TuneProgress } from '@/features/mic/tuneSteps'
import { usePitch } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import type { StepProps } from '../player/steps'
import type { StepOf } from '../schema'
import { isFretted } from './explainModel'

export function MicTuneStep({
  step,
  instrument,
  outcome,
  onComplete,
}: StepProps<StepOf<'micTune'>>) {
  const config = isFretted(instrument)
    ? getInstrumentConfig(instrument as FrettedInstrumentId)
    : undefined
  const [progress, setProgress] = useState<TuneProgress>(startTuning)
  const finished = useRef(false)
  const allDone = progress.done >= step.strings.length
  const target = allDone ? undefined : step.strings[progress.done]
  const pitch = usePitch(!allDone && outcome === undefined)
  const reading =
    config && pitch?.hz && target !== undefined ? tunerReading(pitch.hz, config, target) : null

  // One tuning step per new reading (state adjusted while rendering, not in an effect).
  const [seen, setSeen] = useState<number | null>(null)
  if (pitch && pitch.time !== seen && target !== undefined) {
    setSeen(pitch.time)
    setProgress(tuneStep(progress, pitch.time, reading?.state === 'ok'))
  }

  useEffect(() => {
    if (allDone && !finished.current) {
      finished.current = true
      onComplete({ correct: true, stars: 3, accuracy: 1, message: ro.micTune.done })
    }
  }, [allDone, onComplete])

  if (!config) return null
  return (
    <MicGate onSkip={() => onComplete({ correct: true, skipped: true })}>
      <div className="flex flex-col gap-4">
        <p className="text-body-lg font-bold">{step.promptRo}</p>
        <section className="rounded-xl border-2 border-line bg-surface-raised p-4 shadow-card">
          <TunerGauge
            needle={reading?.needle ?? 0}
            active={reading !== null}
            ok={reading?.state === 'ok'}
          />
          <p className="text-center text-body font-extrabold" aria-live="polite">
            {target !== undefined
              ? ro.micTune.tuneString(stringNameRo(target, config))
              : ro.micTune.done}
          </p>
          <p className="mt-1 text-center text-small text-ink-muted">{ro.micTune.holdHint}</p>
        </section>
        <div
          className="flex gap-2"
          aria-label={ro.micTune.progress(progress.done, step.strings.length)}
        >
          {step.strings.map((string, i) => {
            const done = i < progress.done
            const current = i === progress.done
            return (
              <button
                key={string}
                type="button"
                data-tuned={done}
                aria-label={ro.tuner.stringButton(stringNameRo(string, config))}
                onClick={() => {
                  const open = config.strings[string]
                  if (open) void playNote(open, 1.5)
                }}
                className={cn(
                  'flex min-h-button flex-1 items-center justify-center gap-1 rounded-md border-2 border-b-4 text-body-lg font-extrabold',
                  done
                    ? 'border-success-strong bg-success text-on-color'
                    : current
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-line bg-surface-raised text-ink',
                )}
              >
                {done && <CheckIcon size={18} />}
                {stringNameRo(string, config)}
              </button>
            )
          })}
        </div>
        <MicLevel heard={null} />
      </div>
    </MicGate>
  )
}
