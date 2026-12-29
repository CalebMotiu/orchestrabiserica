import { useParams } from 'react-router'
import { StatusMessage } from '@/components/ui/StatusMessage'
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
    return <StatusMessage mood="neutral" message={ro.scorePlayer.loading} />
  if (loaded.status === 'missing')
    return (
      <StatusMessage
        message={ro.scorePlayer.notFound}
        action={{ label: ro.scorePlayer.back, to: '/scores' }}
      />
    )
  if (loaded.status === 'error')
    return (
      <StatusMessage
        tone="error"
        message={ro.scorePlayer.error}
        action={{ label: ro.scorePlayer.back, to: '/scores' }}
      />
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
