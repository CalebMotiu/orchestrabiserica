import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { BoltIcon, FlameIcon } from './icons'

const CHIP =
  'inline-flex items-center gap-1.5 rounded-pill border-2 px-3 py-1 text-small font-extrabold whitespace-nowrap'

export function XpChip({ xp, gained = false }: { xp: number; gained?: boolean }) {
  return (
    <span className={cn(CHIP, 'border-secondary bg-secondary-soft text-ink')}>
      <BoltIcon size={16} className="text-secondary-strong" />
      {gained ? ro.rewards.xpGained(xp) : ro.rewards.xp(xp)}
    </span>
  )
}

export function StreakChip({ days }: { days: number }) {
  const active = days > 0
  return (
    <span
      aria-label={ro.rewards.streakLabel(days)}
      className={cn(
        CHIP,
        active
          ? 'border-transparent bg-warning-soft text-warning-ink'
          : 'border-transparent bg-surface-sunken text-ink-muted',
      )}
    >
      <FlameIcon size={16} className={active ? 'text-warning' : 'text-line-strong'} />
      {ro.rewards.streakDays(days)}
    </span>
  )
}
