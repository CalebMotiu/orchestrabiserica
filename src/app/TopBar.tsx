import { Link } from 'react-router'
import { StreakChip, XpChip } from '@/components/ui/Chips'
import { useProgressSummary } from '@/features/progress/useProgressSummary'

export function TopBar() {
  const { xp, streakDays } = useProgressSummary()
  return (
    <header className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
      <Link to="/badges" className="rounded-pill">
        <StreakChip days={streakDays} />
      </Link>
      <XpChip xp={xp} />
    </header>
  )
}
