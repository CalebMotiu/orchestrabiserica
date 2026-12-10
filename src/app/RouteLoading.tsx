import { ro } from '@/i18n/ro'
import { Mascot } from '@/components/ui/Mascot'

export function RouteLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3" aria-busy="true">
      <Mascot mood="neutral" size={72} />
      <p className="text-small text-ink-muted">{ro.common.loading}</p>
    </div>
  )
}
