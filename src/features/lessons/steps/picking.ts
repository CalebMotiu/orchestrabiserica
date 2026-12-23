/**
 * E8-05 — Down/up picking arrows for the staff (↓ on the beat, ↑ between the
 * beats). The arrows follow the shortest note of the line: with eighths the
 * beat gets ↓ and the "and" ↑; with sixteenths ↓↑↓↑ on every sixteenth. Notes
 * as long as a beat or longer get ↓ on the beat. Rests have no arrow.
 */
import { TICKS_PER_WHOLE, ticksOf, type MusicEvent, type TimeSignature } from '@/core/rhythm'
import type { StrumArrow } from '@/components/notation/Staff'

export function pickingArrows(
  events: readonly MusicEvent[],
  timeSig: TimeSignature,
): (StrumArrow | null)[] {
  const beat = TICKS_PER_WHOLE / timeSig.beatValue
  const grid = Math.min(beat, ...events.map((e) => ticksOf(e.duration)))
  let start = 0
  return events.map((event) => {
    const at = start
    start += ticksOf(event.duration)
    if (event.kind === 'rest') return null
    return grid >= beat || Math.floor(at / grid) % 2 === 0 ? 'down' : 'up'
  })
}
