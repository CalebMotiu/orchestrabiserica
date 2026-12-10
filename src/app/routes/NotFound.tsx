import { Link } from 'react-router'
import { Mascot } from '@/components/ui/Mascot'
import { ro } from '@/i18n/ro'

export function Component() {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Mascot mood="encouraging" size={112} />
      <h1 className="text-heading">{ro.notFound.title}</h1>
      <p className="text-ink-muted">{ro.notFound.body}</p>
      <Link
        to="/"
        className="inline-flex min-h-button items-center rounded-md border-b-4 border-primary-strong bg-primary px-5 text-button text-on-color"
      >
        {ro.notFound.home}
      </Link>
    </main>
  )
}
