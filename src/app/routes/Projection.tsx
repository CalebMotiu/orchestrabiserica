import { useParams } from 'react-router'
import { StatusMessage } from '@/components/ui/StatusMessage'
import { ro } from '@/i18n/ro'
import { ProjectionView } from '@/features/scores/ProjectionView'
import { useLoadedScore } from '@/features/scores/useLoadedScore'

/** Landscape conductor view (E10-08). Full-screen, no bottom nav. */
export function Component() {
  const { id = '' } = useParams()
  return <Loaded key={id} id={id} />
}

function Loaded({ id }: { id: string }) {
  const loaded = useLoadedScore(id)
  if (loaded.status === 'ready') {
    return <ProjectionView score={loaded.score} xml={loaded.xml} backTo={`/scores/${id}`} />
  }
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <StatusMessage
        tone={loaded.status === 'error' ? 'error' : 'info'}
        mood={loaded.status === 'loading' ? 'neutral' : 'encouraging'}
        message={
          loaded.status === 'loading'
            ? ro.scorePlayer.loading
            : loaded.status === 'missing'
              ? ro.scorePlayer.notFound
              : ro.scorePlayer.error
        }
        action={
          loaded.status === 'loading' ? undefined : { label: ro.scorePlayer.back, to: '/scores' }
        }
      />
    </div>
  )
}
