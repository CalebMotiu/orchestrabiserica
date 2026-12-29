import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  /** Stretch to the full width of the parent (used by the bottom CTA). */
  block?: boolean
  size?: 'md' | 'lg'
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-color border-primary-strong',
  secondary: 'bg-surface-raised text-primary border-2 border-line border-b-line-strong',
  ghost: 'bg-transparent text-primary border-transparent hover:bg-primary-soft',
  success: 'bg-success text-on-color border-success-strong',
  danger: 'bg-error text-on-color border-error-strong',
}

/** Chunky "pressable" button from the design system: a 4px darker bottom edge that sinks on press. */
export function Button({
  variant = 'primary',
  block = false,
  size = 'md',
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const pressable = variant !== 'ghost'
  return (
    <button
      type={type}
      data-variant={variant}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-md px-5 text-button',
        'transition-[transform,border-width] duration-75 outline-none',
        'focus-visible:ring-4 focus-visible:ring-primary-strong',
        size === 'lg' ? 'min-h-continue' : 'min-h-button',
        pressable && 'border-b-4 active:translate-y-[2px] active:border-b-2',
        'disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-sunken disabled:text-line-strong disabled:active:translate-y-0',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    />
  )
}
