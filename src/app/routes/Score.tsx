import { useParams } from 'react-router'
import { ro } from '@/i18n/ro'
import { markOpened } from '@/features/scores/library'
import { ScorePlayer } from '@/features/scores/ScorePlayer'
import { ScorePreview } from '@/features/scores/ScorePreview'
import { useLoadedScore } from '@/features/scores/useLoadedScore'

const PREVIEW_ID = 'preview'

export function Component() {
  const { id = '' } = useParams()
  // "/scores/preview" is the file preview (E10-07), not a published score.
  if (id === PREVIEW_ID) return <ScorePreview />
  return <LoadedScoreScreen key={id} id={id} />
}

function LoadedScoreScreen({ id }: { id: string }) {
  const loaded = useLoadedScore(id, markOpened)
  if (loaded.status === 'loading')
    return <p className="py-10 text-center text-ink-muted">{ro.scorePlayer.loading}</p>
  if (loaded.status === 'missing')
    return <p className="py-10 text-center">{ro.scorePlayer.notFound}</p>
  if (loaded.status === 'error')
    return (
      <p role="alert" className="py-10 text-center">
        {ro.scorePlayer.error}
      </p>
    )
  return (
    <ScorePlayer
      score={loaded.score}
      xml={loaded.xml}
      backTo="/scores"
      projectionTo={`/projection/${id}`}
    />
  )
}
