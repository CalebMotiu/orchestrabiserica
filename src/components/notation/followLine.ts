/**
 * Keeps the row being sung in view when a staff has several rows.
 * Pure geometry, so it can be tested without a browser.
 */

/** Space kept above the row so it does not touch the top of the screen. */
export const FOLLOW_MARGIN = 16
/** The lesson header and the safe area at the top of the screen. */
export const FOLLOW_TOP_RESERVE = 72
/** The fixed bottom bar (Pornește / Pauză, metronome) that covers the page. */
export const FOLLOW_BOTTOM_RESERVE = 200

/**
 * How far to scroll the page (positive = down) so that a row at [top, bottom]
 * (viewport coordinates) shows in the free part of the screen. 0 when it already does.
 * A row taller than the free part keeps its top in view.
 */
export function scrollToReveal(
  top: number,
  bottom: number,
  viewportHeight: number,
  topReserve = FOLLOW_TOP_RESERVE,
  bottomReserve = FOLLOW_BOTTOM_RESERVE,
): number {
  const viewTop = topReserve
  // A tiny window must still leave some room.
  const viewBottom = Math.max(viewTop + 80, viewportHeight - bottomReserve)
  if (top >= viewTop && bottom <= viewBottom) return 0
  return Math.round(top - (viewTop + FOLLOW_MARGIN))
}
