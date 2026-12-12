import { useParams } from 'react-router'
import { getInstrument } from '@/content/instruments'
import { ro } from '@/i18n/ro'
import { PlaceholderPage } from './PlaceholderPage'
import { Component as NotFound } from './NotFound'

export function Component() {
  const { id } = useParams()
  const instrument = getInstrument(id)
  if (!instrument || instrument.status !== 'active') return <NotFound />
  return <PlaceholderPage title={ro.instruments[instrument.id]} subtitle={ro.pages.lessonMap} />
}
