import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { ro } from '@/i18n/ro'
import { markOpened } from '@/features/scores/library'
import { loadScore, type LoadedScore } from '@/features/scores/loadScore'
import { ScorePlayer } from '@/features/scores/ScorePlayer'
import { ScorePreview } from '@/features/scores/ScorePreview'

type Loaded =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | ({ status: 'ready' } & LoadedScore)

const PREVIEW_ID = 'preview'

export function Component() {
  const { id = '' } = useParams()
  // "/scores/preview" is the file preview (E10-07), not a published score.
  if (id === PREVIEW_ID) return <ScorePreview />
  return <LoadedScoreScreen key={id} id={id} />
}

function LoadedScoreScreen({ id }: { id: string }) {
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    loadScore(id).then(
      (result) => {
        if (!alive) return
        if (!result) return setLoaded({ status: 'missing' })
        markOpened(id)
        setLoaded({ status: 'ready', ...result })
      },
      () => alive && setLoaded({ status: 'error' }),
    )
    return () => {
      alive = false
    }
  }, [id])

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
