import { Outlet } from 'react-router'
import { UpdateToast } from '@/features/pwa/UpdateToast'

/** Top of the route tree: registers the service worker on every screen, including full-screen ones. */
export function Root() {
  return (
    <>
      <Outlet />
      <UpdateToast />
    </>
  )
}
