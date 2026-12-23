/** E7-01 — Which help to show when the mic is blocked. */

export type Platform = 'android' | 'ios'

/** iPhone / iPad (iPadOS reports itself as a Mac with touch) or everything else. */
export function detectPlatform(
  nav: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator,
): Platform {
  const ua = nav.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Macintosh/i.test(ua) && nav.maxTouchPoints > 1) return 'ios'
  return 'android'
}

/** True when running as the installed app (home screen), not in a browser tab. */
export function isInstalledApp(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return (
    nav.standalone === true ||
    globalThis.matchMedia?.('(display-mode: standalone)').matches === true
  )
}
