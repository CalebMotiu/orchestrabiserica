import { createPortal } from 'react-dom'
import { ro } from '@/i18n/ro'

export interface CountInOverlayProps {
  /** Number being heard (4, 3, 2, 1), or null to hide. */
  count: number | null
  /** Optional hint under the numbers, e.g. "Prima notă: Mi, coarda liberă". */
  hint?: string
}

/** E4-05 — "Pregătește-te…" with a big number for each count-in beat (design 05). */
export function CountInOverlay({ count, hint }: CountInOverlayProps) {
  if (count === null) return null
  const rest = Array.from({ length: count - 1 }, (_, i) => count - 1 - i)
  return createPortal(
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-surface/70 animate-fade-in"
      role="status"
      aria-live="assertive"
    >
      <p className="text-heading text-ink">{ro.metronome.getReady}</p>
      <div className="rounded-pill bg-primary-soft p-4">
        <div
          key={count}
          className="flex size-40 items-center justify-center rounded-pill border-b-8 border-primary-strong bg-primary text-[6rem] leading-none font-extrabold text-on-color motion-safe:animate-count-pop"
        >
          {count}
        </div>
      </div>
      <p aria-hidden="true" className="flex h-8 gap-3 text-heading text-ink-muted">
        {rest.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </p>
      {hint && <p className="text-body font-bold text-ink-muted">{hint}</p>}
    </div>,
    document.body,
  )
}
