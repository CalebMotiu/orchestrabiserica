import { useEffect, useState } from 'react'
import { localDateKey, nextLocalMidnight, type DateKey } from './localDate'

/**
 * Today's local date key, updated at midnight and when the app comes back to the
 * foreground (phone timers stop while asleep).
 */
export function useToday(): DateKey {
  const [today, setToday] = useState(() => localDateKey())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      setToday(localDateKey())
      clearTimeout(timer)
      // A second past midnight, so the clock is surely on the new day.
      timer = setTimeout(refresh, nextLocalMidnight() - Date.now() + 1000)
    }
    refresh()
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return today
}
