import { Link, useMatch } from 'react-router'
import { ACCENT } from '@/components/instruments/accent'
import { StreakChip, XpChip } from '@/components/ui/Chips'
import { ChevronLeftIcon } from '@/components/ui/icons'
import { getInstrument } from '@/content/instruments'
import { useProgressSummary } from '@/features/progress/useProgressSummary'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'

/** On a lesson map: back to home and the instrument's name, as in docs/design/03-*. */
function MapTitle() {
  const match = useMatch('/instrument/:id')
  const info = getInstrument(match?.params.id)
  if (!info || info.status !== 'active') return null
  const accent = ACCENT[info.id]
  return (
    <div className="flex min-w-0 items-center gap-1">
      <Link
        to="/"
        aria-label={ro.common.back}
        className="-ml-2 flex size-tap items-center justify-center rounded-pill text-ink-muted"
      >
        <ChevronLeftIcon />
      </Link>
      <h1
        className={cn(
          'flex items-center gap-2 truncate rounded-pill px-3 py-1 text-body font-extrabold',
          accent.soft,
          accent.text,
        )}
      >
        <span aria-hidden className={cn('size-2.5 shrink-0 rounded-pill', accent.bg)} />
        {ro.instruments[info.id]}
      </h1>
    </div>
  )
}

export function TopBar() {
  const { xp, streakDays } = useProgressSummary()
  const onMap = useMatch('/instrument/:id') !== null
  return (
    <header className="flex items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
      <MapTitle />
      <div className={cn('flex items-center gap-2', !onMap && 'w-full justify-between')}>
        <Link to="/streak" className="rounded-pill">
          <StreakChip days={streakDays} />
        </Link>
        <XpChip xp={xp} />
      </div>
    </header>
  )
}
