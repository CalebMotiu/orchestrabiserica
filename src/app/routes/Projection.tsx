import { Link, useParams } from 'react-router'
import { CloseIcon } from '@/components/ui/icons'
import { ro } from '@/i18n/ro'
import { PlaceholderPage } from './PlaceholderPage'

/** Landscape conductor view (built in E10). Full-screen, no bottom nav. */
export function Component() {
  const { id } = useParams()
  return (
    <div className="min-h-dvh p-6">
      <Link
        to={id ? `/scores/${id}` : '/scores'}
        aria-label={ro.common.close}
        className="flex size-tap items-center justify-center rounded-pill text-ink-muted"
      >
        <CloseIcon />
      </Link>
      <PlaceholderPage title={ro.pages.projection} subtitle={id} />
    </div>
  )
}
