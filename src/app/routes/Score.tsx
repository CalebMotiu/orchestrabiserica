import { useParams } from 'react-router'
import { ro } from '@/i18n/ro'
import { MetronomePanel } from '@/features/metronome/MetronomePanel'
import { PlaceholderPage } from './PlaceholderPage'

export function Component() {
  const { id } = useParams()
  return (
    <>
      <PlaceholderPage title={ro.pages.score} subtitle={id} />
      <MetronomePanel />
    </>
  )
}
