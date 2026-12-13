import { Link, useParams } from 'react-router'
import { getInstrument } from '@/content/instruments'
import { CloseIcon } from '@/components/ui/icons'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { ro } from '@/i18n/ro'
import { MetronomePanel } from '@/features/metronome/MetronomePanel'
import { PlaceholderPage } from './PlaceholderPage'
import { Component as NotFound } from './NotFound'

/** Full-screen lesson frame (no bottom nav). The player itself is built in E6. */
export function Component() {
  const { instrument: instrumentId, lessonId } = useParams()
  const instrument = getInstrument(instrumentId)
  if (!instrument || instrument.status !== 'active') return <NotFound />
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <Link
          to={`/instrument/${instrument.id}`}
          aria-label={ro.common.close}
          className="flex size-tap items-center justify-center rounded-pill text-ink-muted"
        >
          <CloseIcon />
        </Link>
        <ProgressBar value={0} tone={instrument.id === 'mandolin' ? 'mandolin' : 'guitar'} />
      </div>
      <PlaceholderPage
        title={`${ro.pages.lesson} ${lessonId ?? ''}`}
        subtitle={ro.instruments[instrument.id]}
      />
      <MetronomePanel />
    </div>
  )
}
