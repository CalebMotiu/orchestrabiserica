import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'

export interface BeatDotsProps {
  beatsPerMeasure: number
  /** 0-based beat being heard, or null when stopped. */
  current: number | null
  /** Draws the first dot larger (the accented beat). */
  accentFirst?: boolean
  /** Changes on every beat so the pulse restarts even on the same dot. */
  pulseKey?: number
  size?: 'sm' | 'md'
  className?: string
}

/** E4-05 — One dot per beat; the beat being heard is filled and pulses. */
export function BeatDots({
  beatsPerMeasure,
  current,
  accentFirst = true,
  pulseKey,
  size = 'md',
  className,
}: BeatDotsProps) {
  const dot = size === 'sm' ? 'size-3' : 'size-4'
  const big = size === 'sm' ? 'size-4' : 'size-5'
  return (
    <div
      role="img"
      aria-label={
        current === null ? ro.metronome.stopped : ro.metronome.beat(current + 1, beatsPerMeasure)
      }
      className={cn('flex items-center gap-2', className)}
    >
      {Array.from({ length: beatsPerMeasure }, (_, i) => {
        const on = i === current
        return (
          <span
            key={on ? `on-${pulseKey ?? 0}` : `off-${i}`}
            data-beat={i}
            data-on={on || undefined}
            className={cn(
              'shrink-0 rounded-pill border-2 transition-colors',
              accentFirst && i === 0 ? big : dot,
              on
                ? 'border-primary-strong bg-primary motion-safe:animate-beat-pulse'
                : 'border-line-strong bg-surface-raised',
            )}
          />
        )
      })}
    </div>
  )
}
