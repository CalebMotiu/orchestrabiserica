/** E5-05 — A badge's round medal: colored with its icon when earned, a dashed lock otherwise. */
import type { ComponentType, SVGProps } from 'react'
import {
  BookIcon,
  ChordIcon,
  FlameIcon,
  GuitarIcon,
  LockIcon,
  MandolinIcon,
  NoteIcon,
  StarIcon,
  WaveIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/cn'
import type { BadgeId } from './badges'

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>

const LOOK: Record<BadgeId, { Icon: Icon; bg: string }> = {
  'prima-lectie': { Icon: StarIcon, bg: 'bg-primary border-primary-strong' },
  'primul-acord': { Icon: ChordIcon, bg: 'bg-guitar border-guitar' },
  'prima-melodie': { Icon: NoteIcon, bg: 'bg-mandolin border-mandolin' },
  'serie-3': { Icon: FlameIcon, bg: 'bg-warning border-warning-ink' },
  'serie-7': { Icon: FlameIcon, bg: 'bg-warning border-warning-ink' },
  'serie-30': { Icon: FlameIcon, bg: 'bg-error border-error-strong' },
  'unitate-3-stele': { Icon: StarIcon, bg: 'bg-secondary border-secondary-strong' },
  'cititor-de-note': { Icon: BookIcon, bg: 'bg-success border-success-strong' },
  'maestrul-tremolo': { Icon: WaveIcon, bg: 'bg-mandolin border-mandolin' },
  mandolinist: { Icon: MandolinIcon, bg: 'bg-mandolin border-mandolin' },
  chitarist: { Icon: GuitarIcon, bg: 'bg-guitar border-guitar' },
}

export function BadgeMedal({
  id,
  earned,
  size = 72,
}: {
  id: BadgeId
  earned: boolean
  size?: number
}) {
  const { Icon, bg } = LOOK[id]
  return (
    <span
      aria-hidden
      data-earned={earned}
      style={{ width: size, height: size }}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-pill',
        earned
          ? cn('border-b-4 text-on-color shadow-raised', bg)
          : 'border-2 border-dashed border-line-strong bg-surface-sunken text-line-strong',
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-pill',
          earned && 'border-2 border-on-color/40',
        )}
        style={{ width: size * 0.72, height: size * 0.72 }}
      >
        {earned ? <Icon size={size * 0.38} /> : <LockIcon size={size * 0.34} />}
      </span>
    </span>
  )
}
