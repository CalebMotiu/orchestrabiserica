import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/Button'
import { Mascot, type MascotMood } from '@/components/ui/Mascot'
import { cn } from '@/lib/cn'

export interface StatusMessageProps {
  /** Loading and empty states are polite announcements; errors interrupt. */
  tone?: 'info' | 'error'
  mood?: MascotMood
  title?: string
  message: ReactNode
  /** A link (`to`) or a button (`onClick`) that gets the kid out of the dead end. */
  action?: { label: string; to?: string; onClick?: () => void }
  className?: string
}

/** Empty, loading and error states: Figaro, one sentence and a way out (E11-04). */
export function StatusMessage({
  tone = 'info',
  mood = 'encouraging',
  title,
  message,
  action,
  className,
}: StatusMessageProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex flex-col items-center gap-3 px-4 py-10 text-center', className)}
    >
      <Mascot mood={mood} size={88} />
      {title && <h2 className="text-heading">{title}</h2>}
      <p className="text-body text-ink-muted">{message}</p>
      {action?.to && (
        <Link
          to={action.to}
          className="inline-flex min-h-button items-center rounded-md border-b-4 border-primary-strong bg-primary px-5 text-button text-on-color"
        >
          {action.label}
        </Link>
      )}
      {action?.onClick && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
