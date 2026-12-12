/** Clamps a progress value to [0, 1]; NaN becomes 0. */
export function clampProgress(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.min(1, Math.max(0, value))
}

/** Normalises any number to a whole star count between 0 and 3. */
export function clampStars(value: number): 0 | 1 | 2 | 3 {
  if (Number.isNaN(value)) return 0
  return Math.min(3, Math.max(0, Math.round(value))) as 0 | 1 | 2 | 3
}
