import type { InstrumentId } from '@/i18n/ro'

/** Static class names so Tailwind can see them. */
export const ACCENT = {
  mandolin: { text: 'text-mandolin', soft: 'bg-mandolin-soft' },
  guitar: { text: 'text-guitar', soft: 'bg-guitar-soft' },
  piano: { text: 'text-piano', soft: 'bg-piano-soft' },
  mandola: { text: 'text-mandola', soft: 'bg-mandola-soft' },
  bass: { text: 'text-bass', soft: 'bg-bass-soft' },
} as const satisfies Record<InstrumentId, { text: string; soft: string }>
