import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds hover/press feedback for cards that act as links or buttons. */
  interactive?: boolean
}

export function Card({ interactive = false, className, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border-2 border-line bg-surface-raised shadow-card',
        interactive &&
          'cursor-pointer transition-transform duration-75 hover:border-line-strong active:translate-y-[2px] active:shadow-none',
        className,
      )}
      {...rest}
    />
  )
}
