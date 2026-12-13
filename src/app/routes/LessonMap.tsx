import { Link, useParams } from 'react-router'
import { getInstrument } from '@/content/instruments'
import { ro } from '@/i18n/ro'
import { PlaceholderPage } from './PlaceholderPage'
import { Component as NotFound } from './NotFound'

export function Component() {
  const { id } = useParams()
  const instrument = getInstrument(id)
  if (!instrument || instrument.status !== 'active') return <NotFound />
  return (
    <>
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
