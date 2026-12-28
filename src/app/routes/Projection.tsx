import { Link, useParams } from 'react-router'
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
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <p role={loaded.status === 'error' ? 'alert' : 'status'}>
        {loaded.status === 'loading'
          ? ro.scorePlayer.loading
          : loaded.status === 'missing'
            ? ro.scorePlayer.notFound
            : ro.scorePlayer.error}
      </p>
      <Link to="/scores" className="font-extrabold text-primary underline">
        {ro.scorePlayer.back}
      </Link>
    </div>
  )
}
