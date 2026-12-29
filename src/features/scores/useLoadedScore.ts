import { useEffect, useState } from 'react'
import { loadScore, type LoadedScore } from './loadScore'

export type LoadedState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error' }
  | ({ status: 'ready' } & LoadedScore)

/** Loads a published score by id. Use with `key={id}` so a new id starts from 'loading'. */
export function useLoadedScore(id: string, onReady?: (id: string) => void): LoadedState {
  const [loaded, setLoaded] = useState<LoadedState>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    loadScore(id).then(
      (result) => {
        if (!alive) return
        if (!result) return setLoaded({ status: 'missing' })
        onReady?.(id)
        setLoaded({ status: 'ready', ...result })
      },
      () => alive && setLoaded({ status: 'error' }),
    )
    return () => {
      alive = false
    }
    // onReady is a one-time side effect (remembering the score), not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])
  return loaded
}
