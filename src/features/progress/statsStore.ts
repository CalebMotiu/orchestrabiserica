/**
 * E5-02 / E5-04 — XP, streak and practised days (Zustand), hydrated from Dexie and
 * written through. Streak rules are in ./streak.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { db as defaultDb, DEFAULT_STATS, type AppDB, type StatsMap } from '@/db/db'
import * as repo from '@/db/repo'
import { localDateKey } from '@/lib/localDate'
import { applyActivity, type StreakUpdate } from './streak'

export interface StatsState extends StatsMap {
  hydrated: boolean
  /** Practised days, 'YYYY-MM-DD', oldest first. */
  activeDays: string[]
  hydrate(): Promise<void>
  /** Re-reads the database (after import or reset). */
  reload(): Promise<void>
  /**
   * A lesson or mic exercise was completed at `at` (default now): counts that local
   * day for the streak. Same-day repeats change nothing.
   */
  recordActivity(at?: number): Promise<StreakUpdate>
  /** Adds XP (negative ignored); resolves with the new total. */
  addXp(amount: number): Promise<number>
  /** Saves stats fields directly (import, reset, tests). */
  updateStats(patch: Partial<StatsMap>): Promise<void>
}

export type StatsStore = UseBoundStore<StoreApi<StatsState>>

export function createStatsStore(database: AppDB = defaultDb): StatsStore {
  let hydration: Promise<void> | undefined
  return create<StatsState>()((set, get) => ({
    ...DEFAULT_STATS,
    hydrated: false,
    activeDays: [],

    hydrate() {
      hydration ??= Promise.all([repo.getStats(database), repo.listActiveDays(database)])
        .then(([stats, activeDays]) => set({ ...stats, activeDays, hydrated: true }))
        .catch((error: unknown) => {
          console.warn('Stats not loaded from IndexedDB', error)
          set({ hydrated: true })
        })
      return hydration
    },

    reload() {
      hydration = undefined
      return get().hydrate()
    },

    async addXp(amount) {
      await get().hydrate()
      let total: number
      try {
        total = await repo.addXp(amount, database)
      } catch (error) {
        console.warn('XP not saved to IndexedDB', error)
        const gain = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0
        total = get().xpTotal + gain
      }
      set({ xpTotal: total })
      return total
    },

    async recordActivity(at = Date.now()) {
      await get().hydrate()
      const today = localDateKey(at)
      const update = applyActivity(get(), today)
      if (!update.increased) return update
      const { streakCurrent, streakBest, lastActiveDate } = update
      const patch = { streakCurrent, streakBest, lastActiveDate }
      set((s) => ({
        ...patch,
        activeDays: s.activeDays.includes(today) ? s.activeDays : [...s.activeDays, today].sort(),
      }))
      try {
        await repo.saveActivity(today, patch, database)
      } catch (error) {
        console.warn('Streak not saved to IndexedDB', error)
      }
      return update
    },

    async updateStats(patch) {
      await get().hydrate()
      set(patch)
      try {
        await repo.setStats(patch, database)
      } catch (error) {
        console.warn('Stats not saved to IndexedDB', error)
      }
    },
  }))
}

export const useStatsStore = createStatsStore()
