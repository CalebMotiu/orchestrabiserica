/**
 * E7-01, E7-08 — The live input card of mic exercises (docs/design/05
 * Exercițiu la microfon): "Te aud · Aud: Sol" with a level meter, and the
 * "prea mult zgomot" hint when the room is too loud.
 */
import { MicIcon } from '@/components/ui/icons'
import { useSettingsStore } from '@/features/progress/settingsStore'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { micInput, type MicInput } from './input'
import { gateFor, isTooNoisy, meterLevel } from './noise'
import { useMicLevel, useMicState } from './useMic'

const BARS = 12

export interface MicLevelProps {
  /** Name of the note heard (Do-Re-Mi), or null. */
  heard?: string | null
  className?: string
  mic?: MicInput
}

export function MicLevel({ heard, className, mic = micInput }: MicLevelProps) {
  const level = useMicLevel(true, mic)
  const { ambientRms } = useMicState(mic)
  const sensitivity = useSettingsStore((s) => s.micSensitivity)
  const open = level >= gateFor(sensitivity, ambientRms)
  const lit = Math.round(meterLevel(level) * BARS)
  const noisy = isTooNoisy(ambientRms)
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-3 rounded-xl border-2 border-line bg-surface-raised p-3">
        <span
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-pill',
            open ? 'bg-success-soft text-success-strong' : 'bg-surface-sunken text-ink-muted',
          )}
        >
          <MicIcon size={22} />
        </span>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p
            className={cn(
              'text-body font-extrabold',
              open ? 'text-success-strong' : 'text-ink-muted',
            )}
          >
            {open ? ro.mic.hearing : ro.mic.notHearing}
          </p>
          <p className="truncate text-small font-bold text-ink-muted">
            {heard ? ro.mic.hears(heard) : ambientRms === null ? ro.mic.measuring : '\u00a0'}
          </p>
        </div>
        <div
          role="meter"
          aria-label={ro.mic.level}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(meterLevel(level) * 100)}
          className="flex h-8 items-end gap-1"
        >
          {Array.from({ length: BARS }, (_, i) => (
            <span
              key={i}
              data-lit={i < lit || undefined}
              className={cn(
                'w-1.5 rounded-pill',
                i < lit ? (open ? 'bg-success' : 'bg-line-strong') : 'bg-surface-sunken',
              )}
              style={{ height: `${35 + (65 * i) / (BARS - 1)}%` }}
            />
          ))}
        </div>
      </div>
      {noisy && (
        <p
          role="status"
          className="rounded-md bg-warning-soft px-3 py-2 text-small font-bold text-warning-ink"
        >
          {ro.mic.tooNoisy}
        </p>
      )}
    </div>
  )
}
