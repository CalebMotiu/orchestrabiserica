import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { CloseIcon } from './icons'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  /** Small line above the title, e.g. "Lecția 12 · Mandolină". */
  eyebrow?: ReactNode
  children?: ReactNode
  /** 'center' = dialog card; 'sheet' = bottom sheet sliding up (lesson node sheet, feedback). */
  variant?: 'center' | 'sheet'
  /** Hides the X button (e.g. result modal that must be answered). */
  hideClose?: boolean
}

/** Accessible modal / bottom sheet: Escape and backdrop close, focus moves inside and returns after. */
export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  variant = 'center',
  hideClose,
}: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-50 flex bg-ink/50 animate-fade-in',
        variant === 'sheet' ? 'items-end justify-center' : 'items-center justify-center p-4',
      )}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative w-full max-w-md bg-surface-raised shadow-modal outline-none',
          variant === 'sheet'
            ? 'rounded-t-xl px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] animate-sheet-up'
            : 'rounded-xl p-6',
        )}
      >
        {variant === 'sheet' && (
          <span className="absolute top-2 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-pill bg-line" />
        )}
        {!hideClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={ro.common.close}
            className="absolute top-3 right-3 flex size-tap items-center justify-center rounded-pill text-ink-muted hover:bg-surface-sunken"
          >
            <CloseIcon />
          </button>
        )}
        {eyebrow && <p className="pr-10 text-caption uppercase">{eyebrow}</p>}
        <h2 id={titleId} className="pr-10 text-heading">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function BottomSheet(props: Omit<ModalProps, 'variant'>) {
  return <Modal {...props} variant="sheet" />
}
