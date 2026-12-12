import { NavLink, useLocation } from 'react-router'
import { cn } from '@/lib/cn'
import { ro } from '@/i18n/ro'
import { isNavActive, NAV_ITEMS } from './nav'

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label={ro.nav.label}
      className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-surface-raised pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const active = isNavActive(item, pathname)
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-small font-extrabold',
                  active ? 'text-primary' : 'text-ink-muted',
                )}
              >
                <span
                  className={cn(
                    'flex h-8 w-14 items-center justify-center rounded-pill',
                    active && 'bg-primary-soft',
                  )}
                >
                  <item.Icon size={22} />
                </span>
                {item.label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
