import { Outlet } from 'react-router'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'

/** Main frame: top bar (streak, XP), page content, bottom navigation. */
export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <TopBar />
      <main className="flex-1 px-4 pb-28">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
