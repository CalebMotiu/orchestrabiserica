import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { CheckIcon, CloseIcon } from './icons'

export type CtaTone = 'default' | 'success' | 'error'

export interface BottomCtaProps {
  tone?: CtaTone
  /** Feedback headline, e.g. "Bravo! Corect." (only for success/error). */
  title?: string
  message?: string
  /** Shown left of the feedback text (Figaro). */
  aside?: ReactNode
  children: ReactNode
  /** Fixed to the bottom of the viewport (default) or inline (for previews). */
  fixed?: boolean
}

const TONE_BG: Record<CtaTone, string> = {
  default: 'bg-surface border-t-2 border-line',
  success: 'bg-success-soft animate-sheet-up',
  error: 'bg-error-soft animate-sheet-up',
}

/** The big "Continuă / Verifică" bar at the bottom of lesson screens, with optional feedback. */
export function BottomCta({
  tone = 'default',
  title,
  message,
  aside,
  children,
  fixed = true,
}: BottomCtaProps) {
  const color = tone === 'success' ? 'text-success' : 'text-error'
  return (
    <div
      role={tone === 'default' ? undefined : 'status'}
      className={cn(
        'px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]',
        TONE_BG[tone],
        fixed && 'fixed inset-x-0 bottom-0 z-30',
      )}
    >
      <div className="mx-auto flex max-w-md flex-col gap-3">
        {tone !== 'default' && title && (
          <div className="flex items-start gap-3">
            {aside}
            <span
              className={cn(
                'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-pill text-on-color',
                tone === 'success' ? 'bg-success' : 'bg-error',
              )}
            >
              {tone === 'success' ? <CheckIcon size={20} /> : <CloseIcon size={20} />}
            </span>
            <div>
              <p className={cn('text-subheading', color)}>{title}</p>
              {message && <p className={cn('text-small', color)}>{message}</p>}
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
