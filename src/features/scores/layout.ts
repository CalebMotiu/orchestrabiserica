/**
 * E10-04 — Where things are on the engraved staff. The OSMD wrapper measures the
 * written score once (x of every note, per measure); this maps a position in the
 * expanded play order (repeats, endings) onto that picture.
 */
import { measureAt } from './timeline'
import type { ScorePart } from './model'

export interface MeasureLayout {
  /** x of the measure's left edge, in px. */
  x: number
  /** x where the next measure starts (or the end of the staff). */
  endX: number
  /** Note x positions: beat is quarter notes from the start of the measure. */
  anchors: { beat: number; x: number }[]
}

export interface StaffLayout {
  /** One entry per written measure. */
  measures: MeasureLayout[]
  width: number
  height: number
}

/** x of a beat inside one written measure, interpolated between engraved notes. */
export function xInMeasure(m: MeasureLayout, offset: number, measureBeats: number): number {
  const points = [...m.anchors]
  if (points.length === 0 || (points[0]?.beat ?? 0) > 0) points.unshift({ beat: 0, x: m.x })
  points.push({ beat: measureBeats, x: m.endX })
  for (let i = points.length - 2; i >= 0; i--) {
    const a = points[i]
    const b = points[i + 1]
    if (!a || !b) continue
    if (offset >= a.beat) {
      const span = b.beat - a.beat
      const t = span > 0 ? Math.min(1, (offset - a.beat) / span) : 0
      return a.x + (b.x - a.x) * t
    }
  }
  return m.x
}

/** x on the staff for a beat of the play order. */
export function xAtBeat(layout: StaffLayout, part: ScorePart, beat: number): number {
  const play = part.measures[measureAt(part, beat)]
  const written = play ? layout.measures[play.source] : undefined
  if (!play || !written) return 0
  return xInMeasure(written, beat - play.startBeat, play.beats)
}

/** Where the playhead sits on screen: 30 % of the width, so there is room ahead. */
export const PLAYHEAD_FRACTION = 0.3

/** Scroll offset (px to translate the staff left) that puts x under the playhead. */
export function scrollFor(x: number, viewportWidth: number, contentWidth: number): number {
  const wanted = x - viewportWidth * PLAYHEAD_FRACTION
  return Math.max(
    0,
    Math.min(wanted, Math.max(0, contentWidth - viewportWidth * (1 - PLAYHEAD_FRACTION))),
  )
}
