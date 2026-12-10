import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { clampProgress } from '@/lib/clamp'

export type ProgressTone =
  'primary' | 'success' | 'mandolin' | 'guitar' | 'piano' | 'mandola' | 'bass'

const FILL: Record<ProgressTone, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  mandolin: 'bg-mandolin',
  guitar: 'bg-guitar',
  piano: 'bg-piano',
  mandola: 'bg-mandola',
  bass: 'bg-bass',
}

export interface ProgressBarProps {
  /** 0–1 */
  value: number
  tone?: ProgressTone
  label?: string
  className?: string
}

export function ProgressBar({
  value,
  tone = 'primary',
  label = ro.ui.progress,
  className,
}: ProgressBarProps) {
  const v = clampProgress(value)
  const pct = Math.round(v * 100)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn('h-progress w-full overflow-hidden rounded-pill bg-surface-sunken', className)}
    >
      <div
        className={cn(
          'relative h-full rounded-pill transition-[width] duration-500 ease-out',
          FILL[tone],
        )}
        style={{ width: `${pct}%`, minWidth: v > 0 ? 16 : 0 }}
      >
        {/* Highlight stripe from the design system */}
        <span className="absolute inset-x-2 top-1 h-1 rounded-pill bg-on-color opacity-30" />
      </div>
    </div>
  )
}
