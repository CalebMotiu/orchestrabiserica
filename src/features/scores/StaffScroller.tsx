/**
 * E10-04 — The staff as one horizontal line that scrolls under a fixed playhead
 * (at 30 % of the width). The scroll position is computed from the transport's beat
 * every animation frame and written straight to the DOM (no React render per frame).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ro } from '@/i18n/ro'
import { PLAYHEAD_FRACTION, scrollFor, xAtBeat, type StaffLayout } from './layout'
import type { ScorePart } from './model'
import { ScoreStaff } from './ScoreStaff'
import { chordIndexAt, changeComingSoon, chordsAt, eventIndexAt, measureAt } from './timeline'
import { useBeatLoop } from './useScoreTransport'
import type { ScoreTransport } from './transport'

export interface ViewPosition {
  /** Beat when the picture last changed (note, chord or measure). */
  beat: number
  measure: number
}

export interface StaffScrollerProps {
  xml: string
  partIndex: number
  part: ScorePart
  transport: ScoreTransport
  /** Called when the measure, note or chord changes (not every frame). */
  onPosition(position: ViewPosition): void
  onError(error: unknown): void
  /** Staff size; the projector uses a bigger one. */
  zoom?: number
  className?: string
}

export function StaffScroller({
  xml,
  partIndex,
  part,
  transport,
  onPosition,
  onError,
  zoom = 1,
  className,
}: StaffScrollerProps) {
  const [layout, setLayout] = useState<StaffLayout | null>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLDivElement>(null)
  const highlight = useRef<HTMLDivElement>(null)
  const lastKey = useRef('')

  // A new part or zoom needs a new drawing; keep the old one on screen until it is ready.
  useEffect(() => {
    lastKey.current = ''
  }, [partIndex, xml, zoom])

  const frame = useCallback(
    (beat: number) => {
      const el = viewport.current
      const move = slider.current
      if (!el || !move || !layout) return
      const x = xAtBeat(layout, part, beat)
      const shift = scrollFor(x, el.clientWidth, layout.width)
      move.style.transform = `translate3d(${-shift}px,0,0)`
      // Highlight the note or chord being played: from here to the next engraved note.
      const hl = highlight.current
      if (hl) {
        const idx = eventIndexAt(part, beat)
        const event = part.events[idx]
        if (event && event.pitches.length > 0 && beat < event.startBeat + event.beats) {
          const from = xAtBeat(layout, part, event.startBeat)
          const to = xAtBeat(layout, part, event.startBeat + event.beats)
          hl.style.opacity = '1'
          hl.style.transform = `translate3d(${from - 6}px,0,0)`
          hl.style.width = `${Math.max(14, to - from)}px`
        } else {
          hl.style.opacity = '0'
        }
      }
      const measure = measureAt(part, beat)
      const key = `${measure}|${eventIndexAt(part, beat)}|${chordIndexAt(part, beat)}|${changeComingSoon(chordsAt(part, beat))}`
      if (key !== lastKey.current) {
        lastKey.current = key
        onPosition({ beat, measure })
      }
    },
    [layout, part, onPosition],
  )
  useBeatLoop(transport, frame)

  return (
    <div
      ref={viewport}
      data-testid="staff-viewport"
      className={`relative w-full min-w-0 overflow-hidden [contain:inline-size] rounded-lg border-2 border-line bg-surface-raised ${className ?? ''}`}
    >
      <div
        ref={slider}
        className="relative will-change-transform"
        style={{ minHeight: 180 * zoom }}
      >
        <ScoreStaff
          xml={xml}
          partIndex={partIndex}
          zoom={zoom}
          onLayout={setLayout}
          onError={onError}
        />
        <div
          ref={highlight}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-full rounded-md bg-primary/20 opacity-0"
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-primary"
        style={{ left: `${PLAYHEAD_FRACTION * 100}%` }}
      />
      {!layout && (
        <p
          className="absolute inset-0 flex items-center justify-center text-ink-muted"
          role="status"
        >
          {ro.scorePlayer.loading}
        </p>
      )}
    </div>
  )
}
