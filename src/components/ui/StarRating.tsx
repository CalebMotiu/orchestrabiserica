import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { clampStars } from '@/lib/clamp'
import { StarIcon } from './icons'

export interface StarRatingProps {
  value: number
  size?: 'sm' | 'md' | 'lg'
  /** Pops the earned stars in one after another (result screen). */
  animated?: boolean
  className?: string
}

const SIZE = { sm: 18, md: 28, lg: 52 } as const

export function StarRating({ value, size = 'md', animated = false, className }: StarRatingProps) {
  const stars = clampStars(value)
  return (
    <div
      role="img"
      aria-label={ro.rewards.starsOf(stars)}
      className={cn('flex items-end gap-1', className)}
    >
      {[0, 1, 2].map((i) => {
        const earned = i < stars
        // On the big result screen the middle star sits higher, as in the design.
        const lift = size === 'lg' && i === 1 ? '-translate-y-3' : ''
        return (
          <span
            key={i}
            data-earned={earned}
            className={cn(lift, earned && animated && 'animate-star-pop')}
            style={earned && animated ? { animationDelay: `${i * 250}ms` } : undefined}
          >
            <StarIcon
              size={SIZE[size]}
              filled={earned}
              className={earned ? 'text-secondary stroke-secondary-strong' : 'text-line-strong'}
            />
          </span>
        )
      })}
    </div>
  )
}
