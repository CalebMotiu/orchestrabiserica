import { Button } from '@/components/ui/Button'
import { Mascot } from '@/components/ui/Mascot'
import { ro } from '@/i18n/ro'

export function RouteError() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Mascot mood="encouraging" size={112} />
      <h1 className="text-heading">{ro.error.title}</h1>
      <p className="text-ink-muted">{ro.error.body}</p>
      <Button onClick={() => window.location.reload()}>{ro.error.reload}</Button>
      {/* A plain link: after a crash, a full page load is the safest way home. */}
      <a href="/" className="min-h-tap py-2 text-body font-extrabold text-primary underline">
        {ro.notFound.home}
      </a>
    </main>
  )
}
