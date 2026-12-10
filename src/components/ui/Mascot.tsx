import { ro } from '@/i18n/ro'
import neutral from '@/assets/mascot/figaro-neutral.svg'
import happy from '@/assets/mascot/figaro-happy.svg'
import encouraging from '@/assets/mascot/figaro-encouraging.svg'
import celebrating from '@/assets/mascot/figaro-celebrating.svg'

export type MascotMood = 'neutral' | 'happy' | 'encouraging' | 'celebrating'
export const MASCOT_MOODS: readonly MascotMood[] = [
  'neutral',
  'happy',
  'encouraging',
  'celebrating',
]

/** Artwork from Claude Design (docs/design/figaro-*.svg), stripped of embedded metadata. */
const ART: Record<MascotMood, string> = { neutral, happy, encouraging, celebrating }

/** The artwork's viewBox is 160 × 180. */
const ASPECT = 180 / 160

export interface MascotProps {
  mood?: MascotMood
  /** Width in px; height follows the artwork's proportions. */
  size?: number
  className?: string
}

/** Figaro, the raccoon conductor and OrchestraBiserica mascot, in one of four moods. */
export function Mascot({ mood = 'neutral', size = 96, className }: MascotProps) {
  return (
    <img
      src={ART[mood]}
      alt={ro.mascot[mood]}
      width={size}
      height={Math.round(size * ASPECT)}
      data-mood={mood}
      draggable={false}
      className={className}
    />
  )
}
