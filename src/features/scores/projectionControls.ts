/**
 * E10-08 — Conductor controls: keyboard shortcuts, fullscreen and the screen wake lock.
 */
import { useEffect, useState } from 'react'
import type { ScoreTransport } from './transport'

export type ShortcutAction =
  | { type: 'toggle' }
  | { type: 'tempo'; delta: number }
  | { type: 'measure'; delta: number }
  | { type: 'restart' }

/** Space = play/pause, ↑↓ = tempo ±5 %, ←→ = measure, R = from the start. */
export function shortcutFor(event: Pick<KeyboardEvent, 'key' | 'code'>): ShortcutAction | null {
  switch (event.code === 'Space' ? ' ' : event.key) {
    case ' ':
      return { type: 'toggle' }
    case 'ArrowUp':
      return { type: 'tempo', delta: 5 }
    case 'ArrowDown':
      return { type: 'tempo', delta: -5 }
    case 'ArrowRight':
      return { type: 'measure', delta: 1 }
    case 'ArrowLeft':
      return { type: 'measure', delta: -1 }
    case 'r':
    case 'R':
      return { type: 'restart' }
    default:
      return null
  }
}

export function applyShortcut(
  action: ShortcutAction,
  transport: ScoreTransport,
  currentMeasure: () => number,
) {
  switch (action.type) {
    case 'toggle':
      void transport.toggle()
      break
    case 'tempo':
      transport.setPercent(transport.getState().percent + action.delta)
      break
    case 'measure':
      transport.seekMeasure(currentMeasure() + action.delta)
      break
    case 'restart':
      transport.restart()
      break
  }
}

/** Keys work anywhere on the page except while typing in a field. */
export function useShortcuts(transport: ScoreTransport, currentMeasure: () => number) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && /^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const action = shortcutFor(e)
      if (!action) return
      e.preventDefault()
      applyShortcut(action, transport, currentMeasure)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [transport, currentMeasure])
}

/** Fullscreen toggle that follows the browser (Esc exits too). Unsupported → `supported: false`. */
export function useFullscreen() {
  const [active, setActive] = useState(() => !!document.fullscreenElement)
  useEffect(() => {
    const sync = () => setActive(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const supported = typeof document.documentElement.requestFullscreen === 'function'
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen().catch(() => undefined)
  }
  return { active, supported, toggle }
}

interface WakeLockSentinelLike {
  release(): Promise<void>
}

/** Keeps the screen on while `active` (a piece is playing). Silently does nothing where unsupported. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    const api = (
      navigator as Navigator & {
        wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> }
      }
    ).wakeLock
    if (!active || !api) return
    let sentinel: WakeLockSentinelLike | undefined
    let cancelled = false
    const acquire = () =>
      api.request('screen').then(
        (s) => {
          if (cancelled) void s.release()
          else sentinel = s
        },
        () => undefined,
      )
    void acquire()
    // The browser drops the lock when the tab is hidden; take it again on return.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void sentinel?.release()
    }
  }, [active])
}
