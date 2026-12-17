import type { InstrumentId } from '@/i18n/ro'

/** Static class names so Tailwind can see them. */
export const ACCENT = {
  mandolin: {
    text: 'text-mandolin',
    soft: 'bg-mandolin-soft',
    bg: 'bg-mandolin',
    border: 'border-mandolin',
  },
  guitar: { text: 'text-guitar', soft: 'bg-guitar-soft', bg: 'bg-guitar', border: 'border-guitar' },
  piano: { text: 'text-piano', soft: 'bg-piano-soft', bg: 'bg-piano', border: 'border-piano' },
  mandola: {
    text: 'text-mandola',
    soft: 'bg-mandola-soft',
    bg: 'bg-mandola',
    border: 'border-mandola',
  },
  bass: { text: 'text-bass', soft: 'bg-bass-soft', bg: 'bg-bass', border: 'border-bass' },
} as const satisfies Record<
  InstrumentId,
  { text: string; soft: string; bg: string; border: string }
>
