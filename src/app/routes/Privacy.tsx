/** E11-05 — "Despre și confidențialitate": what the app does and does not do with data. */
import { Link } from 'react-router'
import { Card } from '@/components/ui/Card'
import { CheckIcon, ChevronLeftIcon } from '@/components/ui/icons'
import { Mascot } from '@/components/ui/Mascot'
import { ro } from '@/i18n/ro'

export function Component() {
  return (
    <div className="flex flex-col gap-5 pt-2 pb-8">
      <Link
        to="/settings"
        className="-ml-2 flex min-h-tap w-fit items-center gap-1 rounded-md px-2 text-body font-extrabold text-primary"
      >
        <ChevronLeftIcon size={20} />
        {ro.privacy.back}
      </Link>
      <header className="flex items-center gap-3">
        <Mascot mood="happy" size={72} />
        <div>
          <h1 className="text-title">{ro.privacy.title}</h1>
        </div>
      </header>
      <p className="text-body text-ink-muted">{ro.privacy.intro}</p>
      <ul className="flex flex-col gap-3">
        {ro.privacy.points.map((point) => (
          <li key={point.title}>
            <Card className="flex gap-3 p-4">
              <span
                aria-hidden
                className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-pill bg-success text-on-color"
              >
                <CheckIcon size={16} strokeWidth={3} />
              </span>
              <span className="flex flex-col gap-1">
                <h2 className="text-body-lg font-extrabold">{point.title}</h2>
                <p className="text-body text-ink-muted">{point.text}</p>
              </span>
            </Card>
          </li>
        ))}
      </ul>
      <p className="text-small text-ink-muted">{ro.privacy.footer}</p>
    </div>
  )
}
