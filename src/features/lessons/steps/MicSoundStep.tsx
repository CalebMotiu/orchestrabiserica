/**
 * E8-01 (M1) — "Pluck any string": the app confirms it hears the sound. Each
 * separate pluck is counted; after `plucks` of them the step is done (3 stars:
 * there is nothing to get wrong, only to hear).
 */
import { useRef, useState } from 'react'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { CheckIcon } from '@/components/ui/icons'
import { MicGate } from '@/features/mic/MicGate'
import { MicLevel } from '@/features/mic/MicLevel'
import { countPluck } from '@/features/mic/tuneSteps'
import { useMicAnalysis } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import type { StepProps } from '../player/steps'
import type { StepOf } from '../schema'

export function MicSoundStep({ step, outcome, onComplete }: StepProps<StepOf<'micSound'>>) {
  const [count, setCount] = useState(0)
  const last = useRef<number | null>(null)
  const finished = useRef(false)
  const plucksSeen = useRef(0)
  const done = count >= step.plucks

  useMicAnalysis(
    (a) => {
      if (a.onset === null || finished.current || !countPluck(last.current, a.onset)) return
      last.current = a.onset
      setCount((n) => n + 1)
      if (++plucksSeen.current >= step.plucks) {
        finished.current = true
        onComplete({ correct: true, stars: 3, accuracy: 1, message: ro.micSound.done })
      }
    },
    { enabled: !done && outcome === undefined },
  )

  return (
    <MicGate onSkip={() => onComplete({ correct: true, skipped: true })}>
      <div className="flex flex-col gap-4">
        <p className="text-body-lg font-bold">{step.promptRo}</p>
        <ol
          className="flex justify-center gap-3"
          aria-label={ro.micSound.heard(count, step.plucks)}
        >
          {Array.from({ length: step.plucks }, (_, i) => (
            <li
              key={i}
              data-heard={i < count}
              className={
                i < count
                  ? 'flex size-12 items-center justify-center rounded-full bg-success text-on-color'
                  : 'flex size-12 items-center justify-center rounded-full border-2 border-line text-ink-muted'
              }
            >
              {i < count ? <CheckIcon size={22} /> : i + 1}
            </li>
          ))}
        </ol>
        <p className="text-center text-body font-bold text-ink-muted" aria-live="polite">
          {done
            ? ro.micSound.done
            : count === 0
              ? ro.micSound.waiting
              : ro.micSound.heard(count, step.plucks)}
        </p>
        <MicLevel heard={null} />
        {done && outcome === undefined && (
          <BottomCta>
            <Button block size="lg" disabled>
              {ro.micSound.done}
            </Button>
          </BottomCta>
        )}
      </div>
    </MicGate>
  )
}
