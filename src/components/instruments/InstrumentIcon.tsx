import { GuitarIcon, MandolinIcon, PianoIcon } from '@/components/ui/icons'
import type { InstrumentId } from '@/i18n/ro'

const ICONS = {
  mandolin: MandolinIcon,
  guitar: GuitarIcon,
  piano: PianoIcon,
  mandola: MandolinIcon,
  bass: GuitarIcon,
} as const

export function InstrumentIcon({ id, size = 40 }: { id: InstrumentId; size?: number }) {
  const Icon = ICONS[id]
  return <Icon size={size} />
}
