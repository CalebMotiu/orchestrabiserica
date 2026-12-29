/**
 * E5-03 — Result screen after a lesson (docs/design/06 Rezultat — 1 / 3 stele).
 * Figaro's mood follows the stars; stars pop in one by one; XP and accuracy cards;
 * "Repetă" and "Continuă" at the bottom.
 */
import type { ReactNode } from 'react'
import { ACCENT } from '@/components/instruments/accent'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { Mascot } from '@/components/ui/Mascot'
import { StarRating } from '@/components/ui/StarRating'
import { BoltIcon, TargetIcon } from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import type { LessonResult } from './finishLesson'
import { mascotMoodFor } from './scoring'

export interface ResultScreenProps {
  result: LessonResult
  /** Small heading above Figaro, e.g. "Lecția 12 · Coarda Mi". */
  lessonLabel: string
  /** Optional lesson-specific tip, shown when the lesson earned under 3 stars. */
  tip?: string
  onRepeat(): void
  onContinue(): void
}

/** Accuracy at or above this shows in green. */
const GOOD_ACCURACY = 0.8

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: ReactNode
  tone: 'xp' | 'good' | 'warn'
}) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col items-center gap-1 rounded-lg border-2 px-3 py-3',
        tone === 'good' ? 'border-success bg-success-soft' : 'border-secondary bg-secondary-soft',
      )}
    >
      <span
        className={cn(
          'text-caption uppercase',
          tone === 'good' ? 'text-success' : 'text-warning-ink',
        )}
      >
        {label}
      </span>
      <span className="flex items-center gap-2 text-heading text-ink">
        {icon}
        {value}
      </span>
    </div>
  )
}

export function ResultScreen({
  result,
  lessonLabel,
  tip,
  onRepeat,
  onContinue,
}: ResultScreenProps) {
  const stars = Math.max(1, result.stars) as 1 | 2 | 3
  const goodAccuracy = result.accuracy >= GOOD_ACCURACY
  const notes: string[] = []
  if (result.improved && result.previousBest > 0) notes.push(ro.result.newBest)
  if (result.bestStars > result.stars) notes.push(ro.result.keptBest(result.bestStars))
  if (result.xp.bonus > 0) notes.push(ro.result.firstThreeStarsBonus(result.xp.bonus))
  if (result.streak.milestone) notes.push(ro.result.streakMilestone(result.streak.milestone))

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-36">
      <section aria-live="polite" className="flex flex-col items-center gap-3 text-center">
        <p className={cn('text-caption uppercase', ACCENT[result.instrument].text)}>
          {lessonLabel}
        </p>
        <Mascot mood={mascotMoodFor(stars)} size={128} className="motion-safe:animate-mascot-hop" />
        <StarRating value={stars} size="lg" animated className="mt-2" />
        <h1 className="mt-2 text-title">{ro.result.title[stars]}</h1>
        <p className="text-body-lg text-ink-muted">{ro.result.message[stars]}</p>
      </section>

      <div className="mt-6 flex gap-3">
        <StatCard
          label={ro.result.xpGained}
          value={ro.rewards.xpGained(result.xp.total)}
          icon={<BoltIcon size={24} className="text-secondary-strong" />}
          tone="xp"
        />
        <StatCard
          label={ro.result.accuracy}
          value={ro.result.percent(result.accuracy)}
          icon={
            <TargetIcon size={24} className={goodAccuracy ? 'text-success' : 'text-warning-ink'} />
          }
          tone={goodAccuracy ? 'good' : 'warn'}
        />
      </div>

      {notes.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1 text-center text-body font-bold text-ink-muted">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}

      {tip && stars < 3 && (
        <p className="mt-4 rounded-md bg-primary-soft px-4 py-3 text-body font-bold text-primary">
          {ro.result.tip(tip)}
        </p>
      )}

      <BottomCta>
        <div className="flex gap-3">
          <Button variant="secondary" size="lg" className="flex-1" onClick={onRepeat}>
            {ro.result.repeat}
          </Button>
          <Button size="lg" className="flex-[2]" onClick={onContinue}>
            {ro.result.continue}
          </Button>
        </div>
      </BottomCta>
    </div>
  )
}
