import { useId } from 'react'
import { cn } from '@/lib/cn'

export interface ToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

export function Toggle({ label, checked, onChange, disabled }: ToggleProps) {
  const id = useId()
  return (
    <div className="flex min-h-tap items-center justify-between gap-4">
      <label htmlFor={id} className="text-body">
        {label}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-8 w-14 shrink-0 rounded-pill border-2 transition-colors outline-none',
          'focus-visible:ring-4 focus-visible:ring-primary-strong disabled:opacity-50',
          checked ? 'border-primary-strong bg-primary' : 'border-line-strong bg-surface-sunken',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-6 rounded-pill bg-surface-raised shadow-card transition-transform',
            checked && 'translate-x-6',
          )}
        />
      </button>
    </div>
  )
}
