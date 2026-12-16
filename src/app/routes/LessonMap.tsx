import { Link, useParams } from 'react-router'
import { getInstrument, type InstrumentInfo } from '@/content/instruments'
import { StarIcon } from '@/components/ui/icons'
import { useInstrumentTotals } from '@/features/progress/useProgressSummary'
import { ro } from '@/i18n/ro'
import { PlaceholderPage } from './PlaceholderPage'
import { Component as NotFound } from './NotFound'

export function Component() {
  const { id } = useParams()
  const instrument = getInstrument(id)
  if (!instrument || instrument.status !== 'active') return <NotFound />
  return <LessonMap instrument={instrument} />
}

function LessonMap({ instrument }: { instrument: InstrumentInfo }) {
  const totals = useInstrumentTotals(instrument.id)
  return (
    <>
      <p
        data-testid="map-totals"
        className="mt-4 flex items-center justify-center gap-3 text-body text-ink-muted"
      >
        {ro.home.lessonsProgress(totals.lessonsDone, instrument.lessonCount)}
        <span
          className="flex items-center gap-1 font-extrabold text-ink"
          aria-label={ro.home.starsLabel(totals.stars)}
        >
          <StarIcon size={20} className="text-secondary stroke-secondary-strong" />
          {totals.stars}
        </span>
      </p>
      <Link
        to={`/explore/${instrument.id}`}
        className="mt-4 flex min-h-tap items-center justify-center rounded-lg border-2 border-b-4 border-line border-b-line-strong bg-surface-raised px-4 text-body font-extrabold text-primary"
      >
        {ro.explore.link[instrument.id]}
      </Link>
      <PlaceholderPage title={ro.instruments[instrument.id]} subtitle={ro.pages.lessonMap} />
    </>
  )
}
