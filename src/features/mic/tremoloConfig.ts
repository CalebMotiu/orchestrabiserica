/**
 * E7-05 — Tremolo thresholds, in one place so they can be tuned after testing
 * with the kids. Speeds are strokes (pick hits) per second.
 */
export const TREMOLO_CONFIG = {
  /** Free tremolo (M31): at least this fast, unless the step sets its own. */
  freeMinStrokesPerSecond: 8,
  /** Measured tremolo (M30): 16ths at the tempo (4 strokes a beat)… */
  measuredStrokesPerBeat: 4,
  /** …reached when the speed is at least this share of it. */
  measuredMinRatio: 0.85,
  /** ★★★ needs the strokes this even: coefficient of variation of the gaps below it. */
  maxCv: 0.15,
  /** Regularity gauge levels (1 − CV): good from 0.85, "aproape" from 0.6. */
  regularityGood: 0.85,
  regularityClose: 0.6,
  /** Speed gauge "aproape" from this share of the target. */
  speedClose: 0.75,
  /** ★ when the right note sounds in at least this share of the pitched frames. */
  noteHeldShare: 0.6,
  /** The first and last part of each note (beats) is left out: string changes. */
  edgeBeats: 0.25,
  /** A gap longer than this × the median is a missed stroke, not counted. */
  gapOutlier: 1.8,
  /** Live gauges use the strokes of the last … seconds. */
  liveSeconds: 1.2,
} as const
