/**
 * E5-04 — Streak screen (docs/design/06 Seria de zile): big flame and number,
 * current and best streak, this week's calendar, a small celebration on 3, 7, 14
 * and 30 days. Full-screen, opened from the streak chip in the top bar.
 */
import { Link, useNavigate } from 'react-router'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Mascot } from '@/components/ui/Mascot'
import { ChevronLeftIcon, FlameIcon, TrophyIcon } from '@/components/ui/icons'
import { useStatsStore } from '@/features/progress/statsStore'
import {
  displayedStreak,
  isMilestone,
  streakStatus,
  weekCalendar,
  type CalendarDay,
} from '@/features/progress/streak'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { dateParts } from '@/lib/localDate'
import { useToday } from '@/lib/useToday'

function DayCell({ day }: { day: CalendarDay }) {
  const parts = dateParts(day.date)
  const label = ro.streak.dayLabel(day.weekday, parts, ro.streak.dayState[day.state])
  return (
    <li
      aria-label={label}
      aria-current={day.isToday ? 'date' : undefined}
      className="flex flex-1 flex-col items-center gap-1.5"
    >
      <span
        aria-hidden
        className={cn(
          'text-small font-extrabold',
          day.isToday ? 'text-warning-ink' : 'text-ink-muted',
        )}
      >
        {ro.streak.weekdaysShort[day.weekday]}
      </span>
      <span
        aria-hidden
        data-state={day.state}
        className={cn(
          'flex size-10 items-center justify-center rounded-pill',
          day.state === 'practised' && 'bg-warning-soft',
          day.state === 'missed' && 'bg-surface-sunken',
          (day.state === 'future' || day.state === 'today') &&
            'border-2 border-dashed border-line-strong bg-surface-sunken',
          day.isToday && 'border-[3px] border-solid border-warning',
        )}
      >
        {day.state === 'practised' && <FlameIcon size={18} className="text-warning" />}
      </span>
      <span aria-hidden className="text-small text-ink-muted">
        {parts.day}
      </span>
    </li>
  )
}

export function Component() {
  const navigate = useNavigate()
  const today = useToday()
  const stats = useStatsStore()
  const days = displayedStreak(stats, today)
  const status = streakStatus(stats, today)
  const week = weekCalendar(today, stats.activeDays)
  const first = dateParts(week[0]?.date ?? today)
  const last = dateParts(week[6]?.date ?? today)
  const celebrate = status === 'activeToday' && isMilestone(days)
  const lit = days > 0

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-32">
      <header className="flex items-center gap-2">
        <button
          type="button"
          aria-label={ro.common.back}
          onClick={() => navigate(-1)}
          className="flex size-tap items-center justify-center rounded-pill text-ink-muted"
        >
          <ChevronLeftIcon />
        </button>
        <h1 className="text-heading">{ro.streak.title}</h1>
      </header>

      <section className="mt-4 flex flex-col items-center text-center">
        {celebrate ? (
          <Mascot mood="celebrating" size={112} className="animate-fade-in" />
        ) : (
          <FlameIcon
            size={120}
            className={cn(lit ? 'text-warning' : 'text-line-strong', lit && 'animate-count-pop')}
          />
        )}
        <p className="mt-2 text-[4.5rem] leading-none font-black text-warning-ink">{days}</p>
        <p className="text-heading">{ro.streak.daysInARow(days)}</p>
        <p className="mt-2 text-body text-ink-muted">{ro.streak.message[status]}</p>
      </section>

      {celebrate && (
        <div
          role="status"
          className="mt-4 rounded-lg border-2 border-secondary bg-secondary-soft px-4 py-3 text-center animate-fade-in"
        >
          <p className="text-subheading">{ro.streak.celebrate.title(days)}</p>
          <p className="text-body text-ink-muted">{ro.streak.celebrate.message[days]}</p>
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <div className="flex flex-1 flex-col items-center gap-1 rounded-lg border-2 border-secondary bg-secondary-soft px-3 py-3">
          <span className="text-caption text-warning-ink uppercase">{ro.streak.current}</span>
          <span className="flex items-center gap-2 text-heading">
            <FlameIcon size={22} className="text-warning" />
            {ro.rewards.streakDays(days)}
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center gap-1 rounded-lg border-2 border-line bg-surface-raised px-3 py-3">
          <span className="text-caption text-ink-muted uppercase">{ro.streak.best}</span>
          <span className="flex items-center gap-2 text-heading">
            <TrophyIcon size={22} className="text-secondary-strong" />
            {ro.rewards.streakDays(Math.max(stats.streakBest, days))}
          </span>
        </div>
      </div>

      <Card className="mt-4 p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-subheading">{ro.streak.thisWeek}</h2>
          <span className="text-small text-ink-muted">{ro.streak.weekRange(first, last)}</span>
        </div>
        <ol className="mt-3 flex gap-1">
          {week.map((day) => (
            <DayCell key={day.date} day={day} />
          ))}
        </ol>
      </Card>

      <Link to="/badges" className="mt-4 self-center text-body font-extrabold text-primary">
        {ro.streak.badgesLink}
      </Link>

      <BottomCta>
        <Button size="lg" block onClick={() => navigate('/')}>
          {ro.common.continue}
        </Button>
      </BottomCta>
    </div>
  )
}
