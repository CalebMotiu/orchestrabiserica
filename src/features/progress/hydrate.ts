import { useBadgesStore } from './badgesStore'
import { useProgressStore } from './progressStore'
import { useSettingsStore } from './settingsStore'
import { useStatsStore } from './statsStore'

/** Awards (without toasts) any badge the stored progress already qualifies for. */
function backfillBadges() {
  return useBadgesStore.getState().check(
    {
      streakBest: useStatsStore.getState().streakBest,
      lessons: useProgressStore.getState().lessons,
    },
    { silent: true },
  )
}

/** Loads every store from IndexedDB at app start. Never rejects. */
export function hydrateStores(): Promise<void> {
  return Promise.all([
    useProgressStore.getState().hydrate(),
    useStatsStore.getState().hydrate(),
    useSettingsStore.getState().hydrate(),
    useBadgesStore.getState().hydrate(),
  ])
    .then(backfillBadges)
    .then(() => undefined)
}

/** Re-reads every store after the database was replaced (import) or cleared (reset). */
export function reloadStores(): Promise<void> {
  return Promise.all([
    useProgressStore.getState().reload(),
    useStatsStore.getState().reload(),
    useSettingsStore.getState().reload(),
    useBadgesStore.getState().reload(),
  ]).then(() => undefined)
}
