/**
 * Development-only step components for /lesson/...?demo (E6-03): every
 * not-yet-built step type gets "right" / "wrong" buttons, so the Verifică /
 * Continuă flow, the re-queue and the result screen can be tried by hand.
 * Labels are developer-facing English.
 */
import { DEFAULT_STEPS, type StepRegistry } from '@/features/lessons/player/registry'
import type { StepProps } from '@/features/lessons/player/steps'
import { Button } from '@/components/ui/Button'
import { useState } from 'react'

function StubStep({ step, outcome, onPending, onComplete }: StepProps) {
  const [choice, setChoice] = useState<boolean>()
  const isMic = step.type.startsWith('mic')
  const pick = (correct: boolean) => {
    setChoice(correct)
    onPending(() => ({ correct }))
  }
  return (
    <div className="flex flex-col gap-3 rounded-md border-2 border-dashed border-line p-4">
      <p className="text-small text-ink-muted">
        {isMic ? (
          <>
            Stub for <code>{step.type}</code>: pick what the microphone would have scored. It counts
            in the lesson accuracy (2★ = 67%), so pick 3★ for a perfect run.
          </>
        ) : (
          <>
            Stub for <code>{step.type}</code>: choose the answer, then press Verifică.
          </>
        )}
      </p>
      {isMic ? (
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((stars) => (
            <Button
              key={stars}
              variant="secondary"
              disabled={outcome !== undefined}
              onClick={() => onComplete({ correct: stars > 0, stars, accuracy: stars / 3 })}
            >
              {stars}★ · {Math.round((stars / 3) * 100)}%
            </Button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={choice === true ? 'success' : 'secondary'}
            disabled={outcome !== undefined}
            onClick={() => pick(true)}
          >
            Right
          </Button>
          <Button
            variant={choice === false ? 'danger' : 'secondary'}
            disabled={outcome !== undefined}
            onClick={() => pick(false)}
          >
            Wrong
          </Button>
        </div>
      )}
    </div>
  )
}

export const STUB_STEPS: StepRegistry = {
  ...DEFAULT_STEPS,
  micNotes: StubStep,
  micTremolo: StubStep,
  micChords: StubStep,
}
