import type { ComponentType } from 'react'
import { ro } from '@/i18n/ro'
import { BookIcon, ScoreIcon, SlidersIcon, TunerIcon } from '@/components/ui/icons'

export interface NavItem {
  to: string
  label: string
  Icon: ComponentType<{ size?: number }>
  /** Extra path prefixes that also highlight this tab. */
  alsoActiveFor?: string[]
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: ro.nav.lessons, Icon: BookIcon, alsoActiveFor: ['/instrument/', '/badges'] },
  { to: '/scores', label: ro.nav.scores, Icon: ScoreIcon },
  { to: '/tuner', label: ro.nav.tuner, Icon: TunerIcon },
  { to: '/settings', label: ro.nav.settings, Icon: SlidersIcon },
]

/** Whether a nav item should be highlighted for the given pathname. */
export function isNavActive(
  item: Pick<NavItem, 'to' | 'alsoActiveFor'>,
  pathname: string,
): boolean {
  if (item.to === '/') {
    return pathname === '/' || (item.alsoActiveFor ?? []).some((p) => pathname.startsWith(p))
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}
