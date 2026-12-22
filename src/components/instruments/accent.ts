import type { InstrumentId } from '@/i18n/ro'

/** Static class names so Tailwind can see them. */
export const ACCENT = {
  mandolin: {
    text: 'text-mandolin',
    soft: 'bg-mandolin-soft',
    bg: 'bg-mandolin',
    border: 'border-mandolin',
    softFill: 'fill-mandolin-soft',
  },
  guitar: {
    text: 'text-guitar',
    soft: 'bg-guitar-soft',
    bg: 'bg-guitar',
    border: 'border-guitar',
    softFill: 'fill-guitar-soft',
  },
  piano: {
    text: 'text-piano',
    soft: 'bg-piano-soft',
    bg: 'bg-piano',
    border: 'border-piano',
    softFill: 'fill-piano-soft',
  },
  mandola: {
    text: 'text-mandola',
    soft: 'bg-mandola-soft',
    bg: 'bg-mandola',
    border: 'border-mandola',
    softFill: 'fill-mandola-soft',
  },
  bass: {
    text: 'text-bass',
    soft: 'bg-bass-soft',
    bg: 'bg-bass',
    border: 'border-bass',
    softFill: 'fill-bass-soft',
  },
} as const satisfies Record<
  InstrumentId,
  { text: string; soft: string; bg: string; border: string; softFill: string }
>
