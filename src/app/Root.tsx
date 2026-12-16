import { Outlet } from 'react-router'
import { UpdateToast } from '@/features/pwa/UpdateToast'
import { BadgeToast } from '@/features/progress/BadgeToast'

/** Top of the route tree: registers the service worker on every screen, including full-screen ones. */
export function Root() {
  return (
    <>
      <Outlet />
      <UpdateToast />
      <BadgeToast />
    </>
  )
}
