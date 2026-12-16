/**
 * E5-02 — XP and streak (Zustand), hydrated from Dexie and written through.
 * The streak rules themselves arrive in E5-04; this store only keeps the numbers.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { db as defaultDb, DEFAULT_STATS, type AppDB, type StatsMap } from '@/db/db'
import * as repo from '@/db/repo'

export interface StatsState extends StatsMap {
  hydrated: boolean
  hydrate(): Promise<void>
  /** Adds XP (negative ignored); resolves with the new total. */
  addXp(amount: number): Promise<number>
  /** Saves streak and day fields together (E5-04 computes them). */
  updateStats(patch: Partial<StatsMap>): Promise<void>
}

export type StatsStore = UseBoundStore<StoreApi<StatsState>>

export function createStatsStore(database: AppDB = defaultDb): StatsStore {
  let hydration: Promise<void> | undefined
  return create<StatsState>()((set, get) => ({
    ...DEFAULT_STATS,
    hydrated: false,

    hydrate() {
      hydration ??= repo
        .getStats(database)
        .then((stats) => set({ ...stats, hydrated: true }))
        .catch((error: unknown) => {
          console.warn('Stats not loaded from IndexedDB', error)
          set({ hydrated: true })
        })
      return hydration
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
