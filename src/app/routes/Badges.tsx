/**
 * E5-05 — Badges screen (docs/design/06 Insigne): count and next badge, then a grid
 * of every badge, earned ones in color with the date, the rest locked with a hint.
 */
import { useNavigate } from 'react-router'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { BadgeMedal } from '@/features/progress/BadgeMedal'
import { BADGE_IDS, nextBadge, type BadgeId } from '@/features/progress/badges'
import { useBadgesStore } from '@/features/progress/badgesStore'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { dateParts, daysBetween, localDateKey, type DateKey } from '@/lib/localDate'
import { useToday } from '@/lib/useToday'

function earnedLabel(at: number, today: DateKey): string {
  const day = localDateKey(at)
  const ago = daysBetween(day, today)
  if (ago === 0) return ro.badges.today
  if (ago === 1) return ro.badges.yesterday
  const { day: d, month } = dateParts(day)
  return ro.badges.shortDate(d, month)
}

function BadgeCard({ id, earnedAt, today }: { id: BadgeId; earnedAt?: number; today: DateKey }) {
  const earned = earnedAt !== undefined
  const name = ro.badges.names[id]
  const detail = earned ? ro.badges.earnedOn(earnedLabel(earnedAt, today)) : ro.badges.hints[id]
  return (
    <li
      aria-label={`${name}: ${earned ? detail : `${ro.badges.locked}. ${detail}`}`}
      data-earned={earned}
      className={cn(
        'flex flex-col items-center gap-2 rounded-lg px-2 py-4 text-center',
        earned
          ? 'border-2 border-line bg-surface-raised'
          : 'border-2 border-dashed border-line bg-transparent',
      )}
    >
      <BadgeMedal id={id} earned={earned} size={72} />
      <span aria-hidden className={cn('text-body font-extrabold', !earned && 'text-ink-muted')}>
        {name}
      </span>
      <span aria-hidden className="text-small text-ink-muted">
        {detail}
      </span>
    </li>
  )
}

export function Component() {
  const navigate = useNavigate()
  const today = useToday()
  const earned = useBadgesStore((s) => s.earned)
  const count = BADGE_IDS.filter((id) => earned[id] !== undefined).length
  const next = nextBadge(Object.keys(earned))

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8">
      <header className="flex items-center gap-2">
        <button
          type="button"
          aria-label={ro.common.back}
          onClick={() => navigate(-1)}
          className="flex size-tap items-center justify-center rounded-pill text-ink-muted"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-heading">{ro.badges.title}</h1>
      </header>

      <section className="mt-4 flex items-center gap-4 rounded-lg border-2 border-secondary bg-secondary-soft px-4 py-4">
        <p className="text-title leading-tight">
          {ro.badges.summaryCount(count, BADGE_IDS.length)}
        </p>
        <p className="text-body font-bold">
          {ro.badges.summaryText}{' '}
          {next ? ro.badges.next(ro.badges.names[next]) : ro.badges.allEarned}
        </p>
      </section>

      <h2 className="mt-6 mb-3 text-caption text-ink-muted uppercase">{ro.badges.allHeading}</h2>
      <ul className="grid grid-cols-3 gap-3">
        {BADGE_IDS.map((id) => (
          <BadgeCard key={id} id={id} earnedAt={earned[id]} today={today} />
        ))}
      </ul>
    </div>
  )
}
