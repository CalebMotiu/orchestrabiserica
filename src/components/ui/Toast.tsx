import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { CheckIcon, CloseIcon, InfoIcon } from './icons'

export type ToastTone = 'success' | 'error' | 'info'

const TONE: Record<ToastTone, { box: string; dot: string; icon: ReactNode }> = {
  success: {
    box: 'border-success bg-success-soft text-success-strong',
    dot: 'bg-success',
    icon: <CheckIcon size={14} strokeWidth={3} />,
  },
  error: {
    box: 'border-error bg-error-soft text-error-strong',
    dot: 'bg-error',
    icon: <CloseIcon size={14} strokeWidth={3} />,
  },
  info: {
    box: 'border-primary bg-primary-soft text-primary-strong',
    dot: 'bg-primary',
    icon: <InfoIcon size={14} strokeWidth={3} />,
  },
}

export interface ToastProps {
  tone?: ToastTone
  message: string
  action?: { label: string; onClick: () => void }
  onClose?: () => void
  className?: string
}

export function Toast({ tone = 'info', message, action, onClose, className }: ToastProps) {
  const t = TONE[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-center gap-3 rounded-md border-2 px-3 py-2.5 text-small font-extrabold shadow-raised animate-fade-in',
        t.box,
        className,
      )}
    >
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-pill text-on-color',
          t.dot,
        )}
      >
        {t.icon}
      </span>
      <span className="flex-1">{message}</span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="rounded-sm px-2 py-1 underline underline-offset-2 hover:bg-surface-raised/60"
        >
          {action.label}
        </button>
      )}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label={ro.ui.toastClose}
          className="flex size-8 items-center justify-center rounded-pill hover:bg-surface-raised/60"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </div>
  )
}
