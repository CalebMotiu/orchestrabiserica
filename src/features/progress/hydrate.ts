import { useProgressStore } from './progressStore'
import { useSettingsStore } from './settingsStore'
import { useStatsStore } from './statsStore'

/** Loads every store from IndexedDB at app start. Never rejects. */
export function hydrateStores(): Promise<void> {
  return Promise.all([
    useProgressStore.getState().hydrate(),
    useStatsStore.getState().hydrate(),
    useSettingsStore.getState().hydrate(),
  ]).then(() => undefined)
}
