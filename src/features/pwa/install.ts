/**
 * E11-01 — "Instalează aplicația": detecting how this browser can install the app.
 *
 * Android Chrome fires `beforeinstallprompt`; it must be captured at startup
 * (captureInstallPrompt in main.tsx) because it can fire before any screen exists.
 * iOS Safari has no prompt: kids add the app by hand (Share → Add to Home Screen).
 * Inside the installed app nothing about installing is ever shown.
 */
import { useSyncExternalStore } from 'react'

/** The non-standard event Chrome fires when the app can be installed. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallPlatform = 'ios-safari' | 'ios-other' | 'other'

export interface BrowserInfo {
  userAgent: string
  platform: string
  maxTouchPoints: number
}

/** iPhone, iPod and iPad (iPadOS reports itself as a touch-capable Mac). */
export function isIos({ userAgent, platform, maxTouchPoints }: BrowserInfo): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)
}

/** What kind of install help this browser needs. */
export function detectPlatform(info: BrowserInfo): InstallPlatform {
  if (!isIos(info)) return 'other'
  // Chrome, Firefox, Edge, Opera and the Google app on iOS all say so in the user agent.
  return /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\//.test(info.userAgent) ? 'ios-other' : 'ios-safari'
}

/** True when the app runs as an installed app (home-screen icon), not in a browser tab. */
export function isStandalone(env: {
  matchMedia?: (query: string) => { matches: boolean }
  navigatorStandalone?: boolean
}): boolean {
  if (env.navigatorStandalone === true) return true
  const modes = ['standalone', 'fullscreen', 'minimal-ui']
  return modes.some((mode) => env.matchMedia?.(`(display-mode: ${mode})`).matches === true)
}

// ---- Captured install prompt (module state, shared by every screen) ----

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Starts listening. Call once at startup; returns a function that stops listening. */
export function captureInstallPrompt(target: EventTarget = window): () => void {
  const onPrompt = (event: Event) => {
    // Keep the browser's own mini-infobar away: our button asks at the right moment.
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    emit()
  }
  const onInstalled = () => {
    deferred = null
    installed = true
    emit()
  }
  target.addEventListener('beforeinstallprompt', onPrompt)
  target.addEventListener('appinstalled', onInstalled)
  return () => {
    target.removeEventListener('beforeinstallprompt', onPrompt)
    target.removeEventListener('appinstalled', onInstalled)
  }
}

/** Shows the browser's install dialog. Returns whether the kid accepted. */
export async function promptInstall(): Promise<boolean> {
  const event = deferred
  if (!event) return false
  // The event can be used only once.
  deferred = null
  emit()
  try {
    await event.prompt()
    const { outcome } = await event.userChoice
    if (outcome === 'accepted') {
      installed = true
      emit()
    }
    return outcome === 'accepted'
  } catch {
    return false
  }
}

/** Test helper: forgets everything captured. */
export function resetInstallState() {
  deferred = null
  installed = false
  emit()
}

// ---- "Not now" memory ----

const DISMISS_KEY = 'ob-install-dismissed'
/** After "Mai târziu" the banner stays away for a week. */
export const DISMISS_DAYS = 7

export function isDismissed(now = Date.now(), storage: Pick<Storage, 'getItem'> = localStorage) {
  try {
    const at = Number(storage.getItem(DISMISS_KEY))
    return Number.isFinite(at) && at > 0 && now - at < DISMISS_DAYS * 86_400_000
  } catch {
    return false
  }
}

export function dismissBanner(now = Date.now(), storage: Pick<Storage, 'setItem'> = localStorage) {
  try {
    storage.setItem(DISMISS_KEY, String(now))
  } catch {
    // Private mode: the banner simply comes back next time.
  }
}

// ---- React ----

export interface InstallState {
  /** Running as the installed app: show nothing about installing. */
  standalone: boolean
  /** Chrome/Android can show its own install dialog right now. */
  canPrompt: boolean
  platform: InstallPlatform
}

function currentEnv(): InstallState {
  const nav = navigator as Navigator & { standalone?: boolean }
  const standalone =
    installed ||
    isStandalone({
      matchMedia: globalThis.matchMedia?.bind(globalThis),
      navigatorStandalone: nav.standalone,
    })
  return {
    standalone,
    canPrompt: deferred !== null,
    platform: detectPlatform({
      userAgent: nav.userAgent,
      platform: nav.platform,
      maxTouchPoints: nav.maxTouchPoints ?? 0,
    }),
  }
}

let snapshot: InstallState | undefined
function getSnapshot(): InstallState {
  const next = currentEnv()
  if (
    snapshot &&
    snapshot.standalone === next.standalone &&
    snapshot.canPrompt === next.canPrompt &&
    snapshot.platform === next.platform
  ) {
    return snapshot
  }
  snapshot = next
  return next
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/** Whether the home banner should show: not installed, and there is a way to install. */
export function shouldShowBanner(state: InstallState, dismissed: boolean): boolean {
  if (state.standalone || dismissed) return false
  return state.canPrompt || state.platform === 'ios-safari'
}
