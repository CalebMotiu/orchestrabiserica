import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/Card'
import { StatusMessage } from '@/components/ui/StatusMessage'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { loadManifest, type Manifest, type ManifestScore } from '@/features/scores/manifest'
import { readRecent, visibleScores, type InstrumentFilter } from '@/features/scores/library'
import { keyNameOf } from '@/features/scores/labelsKey'

const FILTERS: InstrumentFilter[] = ['all', 'mandolin', 'guitar']

export function Component() {
  const [manifest, setManifest] = useState<Manifest | 'error' | undefined>()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<InstrumentFilter>('all')
  const [recent] = useState(() => readRecent())

  useEffect(() => {
    let alive = true
    loadManifest().then(
      (m) => alive && setManifest(m),
      () => alive && setManifest('error'),
    )
    return () => {
      alive = false
    }
  }, [])

  const list = useMemo(
    () =>
      manifest && manifest !== 'error'
        ? visibleScores(manifest.scores, { query, filter, recent })
        : [],
    [manifest, query, filter, recent],
  )

  return (
    <section className="flex flex-col gap-4 pb-6">
      <h1 className="text-title">{ro.pages.scores}</h1>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={ro.library.searchLabel}
        placeholder={ro.library.searchPlaceholder}
        className="h-tap rounded-pill border-2 border-line bg-surface-raised px-4 text-body focus:border-primary focus:outline-none"
      />
      <div role="group" aria-label={ro.library.filterLabel} className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'min-h-tap rounded-pill border-2 px-4 text-small font-extrabold',
              filter === f
                ? 'border-primary bg-primary-soft text-ink'
                : 'border-line bg-surface-raised text-ink-muted',
            )}
          >
            {f === 'all' ? ro.library.filterAll : ro.instruments[f]}
          </button>
        ))}
      </div>
      {manifest === undefined && <StatusMessage mood="neutral" message={ro.library.loading} />}
      {manifest === 'error' && (
        <StatusMessage
          tone="error"
          message={ro.library.error}
          action={{ label: ro.common.retry, onClick: () => window.location.reload() }}
        />
      )}
      {manifest && manifest !== 'error' && (
        <>
          <p className="text-small font-extrabold tracking-wide text-ink-muted">
            {ro.library.count(list.length)}
          </p>
          {list.length === 0 && (
            <StatusMessage
              message={ro.library.empty}
              action={
                query || filter !== 'all'
                  ? {
                      label: ro.library.clearFilters,
                      onClick: () => {
                        setQuery('')
                        setFilter('all')
                      },
                    }
                  : undefined
              }
            />
          )}
          <ul className="flex flex-col gap-3">
            {list.map((score) => (
              <li key={score.id}>
                <ScoreCard score={score} />
              </li>
            ))}
          </ul>
        </>
      )}
      <Link
        to="/scores/preview"
        className="min-h-tap self-start rounded-pill border-2 border-line px-4 py-2 text-small font-extrabold text-ink-muted"
      >
        {ro.library.preview}
      </Link>
    </section>
  )
}

function ScoreCard({ score }: { score: ManifestScore }) {
  const parts = [...new Set(score.parts.map((p) => p.instrument).filter((i) => i !== null))]
  return (
    <Link to={`/scores/${score.id}`} aria-label={ro.library.open(score.title)}>
      <Card interactive className="flex flex-col gap-1 p-4">
        <span className="text-body-lg font-extrabold">{score.title}</span>
        <span className="text-small text-ink-muted">
          {[keyNameOf(score.key), score.timeSig].filter(Boolean).join(' · ')}
        </span>
        <span className="mt-1 flex gap-2">
          {parts.map((i) => (
            <span
              key={i}
              className="rounded-pill bg-surface-sunken px-3 py-0.5 text-small font-extrabold"
            >
              {ro.instruments[i]}
            </span>
          ))}
        </span>
      </Card>
    </Link>
  )
}
