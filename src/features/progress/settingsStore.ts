/**
 * E5-02 — App settings (Zustand), hydrated from Dexie and written through.
 *
 * Setters update the screen immediately and save in the background. The volume is
 * and metronome sound are also pushed to the audio engine, on hydration and on
 * every change.
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { setClickSound, setMasterVolume } from '@/audio/engine'
import { clampProgress } from '@/lib/clamp'
import {
  db as defaultDb,
  DEFAULT_SETTINGS,
  type AppDB,
  type MetronomeSound,
  type SettingKey,
  type SettingsMap,
} from '@/db/db'
import * as repo from '@/db/repo'

export interface SettingsState extends SettingsMap {
  hydrated: boolean
  hydrate(): Promise<void>
  /** Re-reads the database (after import or reset). */
  reload(): Promise<void>
  setVolume(volume: number): Promise<void>
  setMetronomeSound(sound: MetronomeSound): Promise<void>
  setMicSensitivity(sensitivity: number): Promise<void>
  /** Saved by the latency calibration (E7-04); clamped to ±LATENCY_OFFSET_LIMIT_MS. */
  setLatencyOffsetMs(ms: number): Promise<void>
  setFeedbackSounds(on: boolean): Promise<void>
  setHaptics(on: boolean): Promise<void>
}

/** Larger offsets are measurement errors, not real device latency. */
export const LATENCY_OFFSET_LIMIT_MS = 400

export type SettingsStore = UseBoundStore<StoreApi<SettingsState>>

export interface SettingsEffects {
  /** Called with the volume after hydration and on each change. */
  applyVolume(volume: number): void
  /** Called with the metronome sound after hydration and on each change. */
  applyMetronomeSound?(sound: MetronomeSound): void
}

export function createSettingsStore(
  database: AppDB = defaultDb,
  effects: SettingsEffects = {
    applyVolume: setMasterVolume,
    applyMetronomeSound: setClickSound,
  },
): SettingsStore {
  let hydration: Promise<void> | undefined
  return create<SettingsState>()((set, get) => {
    async function save<K extends SettingKey>(key: K, value: SettingsMap[K]) {
      if (!get().hydrated) await get().hydrate()
      set({ [key]: value } as Partial<SettingsState>)
      if (key === 'volume') effects.applyVolume(value as number)
      if (key === 'metronomeSound') effects.applyMetronomeSound?.(value as MetronomeSound)
      try {
        await repo.setSetting(key, value, database)
      } catch (error) {
        console.warn('Setting not saved to IndexedDB', error)
      }
    }

    return {
      ...DEFAULT_SETTINGS,
      hydrated: false,

      hydrate() {
        hydration ??= repo
          .getSettings(database)
          .then((settings) => set({ ...settings, hydrated: true }))
          .catch((error: unknown) => {
            console.warn('Settings not loaded from IndexedDB', error)
            set({ hydrated: true })
          })
          .then(() => {
            effects.applyVolume(get().volume)
            effects.applyMetronomeSound?.(get().metronomeSound)
          })
        return hydration
      },

      reload() {
        hydration = undefined
        return get().hydrate()
      },

      setVolume: (volume) => save('volume', clampProgress(volume)),
      setMetronomeSound: (sound) => save('metronomeSound', sound),
      setMicSensitivity: (sensitivity) => save('micSensitivity', clampProgress(sensitivity)),
      setLatencyOffsetMs: (ms) =>
        save(
          'latencyOffsetMs',
          Number.isFinite(ms)
            ? Math.round(Math.min(LATENCY_OFFSET_LIMIT_MS, Math.max(-LATENCY_OFFSET_LIMIT_MS, ms)))
            : 0,
        ),
      setFeedbackSounds: (on) => save('feedbackSounds', on),
      setHaptics: (on) => save('haptics', on),
    }
  })
}

export const useSettingsStore = createSettingsStore()
