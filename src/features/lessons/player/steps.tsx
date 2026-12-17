/**
 * E6-03 — The contract every lesson step component follows.
 *
 * Every step component gets the same props. Interactive steps report the answer
 * they hold with `onPending` (the shell's "Verifică" checks it); steps that end by
 * themselves (mic exercises, rhythm tapping, timed reading) call `onComplete`.
 * Step types not built yet (E6-04 … E7) use PlaceholderStep; see registry.ts.
 */
import { useEffect } from 'react'
import { ro, type InstrumentId } from '@/i18n/ro'
import type { StepOf, StepType } from '../schema'
import type { StepOutcome } from './session'

export interface StepProps<S = StepOf<StepType>> {
  step: S
  instrument: InstrumentId
  /** Set after "Verifică" (or onComplete), so the step can show right/wrong marks. */
  outcome: StepOutcome | undefined
  /** The answer ready to check, or null while there is none ("Verifică" disabled). */
  onPending(check: (() => StepOutcome) | null): void
  /** For steps that finish by themselves. */
  onComplete(outcome: StepOutcome): void
}

/** Stands in for a step type that is not built yet: it can be passed, and is not scored. */
export function PlaceholderStep({ onPending }: StepProps) {
  useEffect(() => {
    onPending(() => ({ correct: true, skipped: true }))
  }, [onPending])
  return (
    <p className="rounded-md bg-surface-sunken px-4 py-3 text-body text-ink-muted">
      {ro.player.stepInProgress}
    </p>
  )
}
