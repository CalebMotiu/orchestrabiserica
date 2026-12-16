/**
 * E5-05 — Earned badges (Zustand), hydrated from Dexie. check() awards anything
 * newly earned exactly once and queues a toast for it.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { db as defaultDb, type AppDB } from '@/db/db'
import * as repo from '@/db/repo'
import { isBadgeId, newlyEarned, type BadgeId, type BadgeInput } from './badges'

export interface BadgesState {
  hydrated: boolean
  /** Badge id → epoch ms earned. */
  earned: Partial<Record<BadgeId, number>>
  /** Newly earned badges waiting for their toast, oldest first. */
  toasts: BadgeId[]
  hydrate(): Promise<void>
  /** Re-reads the database (after import or reset). */
  reload(): Promise<void>
  /**
   * Awards every badge the progress now qualifies for; returns the new ones.
   * `silent` skips the toast (used at start-up for back-filled awards).
   */
  check(input: BadgeInput, options?: { at?: number; silent?: boolean }): Promise<BadgeId[]>
  dismissToast(): void
}

export type BadgesStore = UseBoundStore<StoreApi<BadgesState>>

export function createBadgesStore(database: AppDB = defaultDb): BadgesStore {
  let hydration: Promise<void> | undefined
  // Serialises check() so two quick calls cannot award the same badge twice.
  let queue: Promise<unknown> = Promise.resolve()

  return create<BadgesState>()((set, get) => ({
    hydrated: false,
    earned: {},
    toasts: [],

    hydrate() {
      hydration ??= repo
        .listBadges(database)
        .then((rows) => {
          const earned: BadgesState['earned'] = {}
          for (const { id, earnedAt } of rows) if (isBadgeId(id)) earned[id] = earnedAt
          set({ earned, hydrated: true })
        })
        .catch((error: unknown) => {
          console.warn('Badges not loaded from IndexedDB', error)
          set({ hydrated: true })
        })
      return hydration
    },

    reload() {
      hydration = undefined
      set({ toasts: [] })
      return get().hydrate()
    },

    check(input, { at = Date.now(), silent = false } = {}) {
      const run = queue.then(async () => {
        await get().hydrate()
        const fresh = newlyEarned(input, Object.keys(get().earned))
        const awarded: BadgeId[] = []
        for (const id of fresh) {
          let isNew = true
          try {
            isNew = await repo.awardBadge(id, at, database)
          } catch (error) {
            console.warn('Badge not saved to IndexedDB', error)
          }
          if (isNew) awarded.push(id)
        }
        if (awarded.length) {
          set((s) => ({
            earned: { ...s.earned, ...Object.fromEntries(awarded.map((id) => [id, at])) },
            toasts: silent ? s.toasts : [...s.toasts, ...awarded],
          }))
        }
        return awarded
      })
      queue = run.catch(() => undefined)
      return run
    },

    dismissToast: () => set((s) => ({ toasts: s.toasts.slice(1) })),
  }))
}

export const useBadgesStore = createBadgesStore()
