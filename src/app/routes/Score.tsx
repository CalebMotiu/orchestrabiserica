import { useParams } from 'react-router'
import { ro } from '@/i18n/ro'
import { PlaceholderPage } from './PlaceholderPage'

export function Component() {
  const { id } = useParams()
  return <PlaceholderPage title={ro.pages.score} subtitle={id} />
}
