import { Mascot } from '@/components/ui/Mascot'
import { ro } from '@/i18n/ro'

/** Temporary body for screens that later cards (E4–E10) will build. */
export function PlaceholderPage({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="flex flex-col items-center gap-4 pt-10 text-center">
      <h1 className="text-title">{title}</h1>
      {subtitle && <p className="text-body-lg text-ink-muted">{subtitle}</p>}
      <Mascot mood="encouraging" size={120} />
      <p className="text-ink-muted">{ro.pages.placeholder}</p>
    </section>
  )
}
