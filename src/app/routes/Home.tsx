import { Link } from 'react-router'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { ChevronRightIcon, StarIcon } from '@/components/ui/icons'
import { InstrumentIcon } from '@/components/instruments/InstrumentIcon'
import { ACCENT } from '@/components/instruments/accent'
import { INSTRUMENTS, type InstrumentInfo } from '@/content/instruments'
import { InstallBanner } from '@/features/pwa/InstallBanner'
import { useProgressSummary, type InstrumentProgress } from '@/features/progress/useProgressSummary'
import { ro } from '@/i18n/ro'

function ActiveInstrumentCard({
  info,
  progress,
}: {
  info: InstrumentInfo
  progress: InstrumentProgress
}) {
  const accent = ACCENT[info.id]
  const ratio = info.lessonCount ? progress.lessonsDone / info.lessonCount : 0
  return (
    <Link to={`/instrument/${info.id}`} className="block rounded-lg">
      <Card interactive className="flex items-center gap-4 p-4">
        <span
          className={`flex size-24 shrink-0 items-center justify-center rounded-md ${accent.soft} ${accent.text}`}
        >
          <InstrumentIcon id={info.id} size={48} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className="text-heading">{ro.instruments[info.id]}</span>
            <ChevronRightIcon className="text-ink-muted" />
          </span>
          <ProgressBar
            value={ratio}
            tone={info.id === 'mandolin' ? 'mandolin' : 'guitar'}
            label={ro.home.lessonsProgress(progress.lessonsDone, info.lessonCount)}
          />
          <span className="flex items-center justify-between text-small text-ink-muted">
            {ro.home.lessonsProgress(progress.lessonsDone, info.lessonCount)}
            <span
              className="flex items-center gap-1 text-body-lg text-ink"
              aria-label={ro.home.starsLabel(progress.stars)}
            >
              <StarIcon size={20} className="text-secondary stroke-secondary-strong" />
              {progress.stars}
            </span>
          </span>
        </span>
      </Card>
    </Link>
  )
}

function ComingSoonCard({ info }: { info: InstrumentInfo }) {
  const accent = ACCENT[info.id]
  return (
    <Card aria-disabled="true" className="flex flex-col items-center gap-2 px-2 py-4 text-center">
      <span
        className={`flex size-12 items-center justify-center rounded-md ${accent.soft} ${accent.text}`}
      >
        <InstrumentIcon id={info.id} size={28} />
      </span>
      <span className="text-body font-extrabold">{ro.instruments[info.id]}</span>
      <span className="rounded-pill bg-surface-sunken px-2 py-0.5 text-small text-ink-muted">
        {ro.common.comingSoon}
      </span>
    </Card>
  )
}

export function Component() {
  const { byInstrument } = useProgressSummary()
  const active = INSTRUMENTS.filter((i) => i.status === 'active')
  const soon = INSTRUMENTS.filter((i) => i.status === 'soon')

  return (
    <div className="flex flex-col gap-6 pt-2">
      <header>
        <p className="text-caption text-primary uppercase">{ro.app.name}</p>
        <h1 className="mt-1 text-title">{ro.home.title}</h1>
        <p className="mt-2 text-body text-ink-muted">{ro.home.subtitle}</p>
      </header>

      <InstallBanner />

      <div className="flex flex-col gap-4">
        {active.map((info) => (
          <ActiveInstrumentCard
            key={info.id}
            info={info}
            progress={byInstrument[info.id] ?? { lessonsDone: 0, stars: 0 }}
          />
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-caption text-ink-muted uppercase">{ro.home.comingSoonHeading}</h2>
        <div className="grid grid-cols-3 gap-3">
          {soon.map((info) => (
            <ComingSoonCard key={info.id} info={info} />
          ))}
        </div>
      </section>
    </div>
  )
}
