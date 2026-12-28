/**
 * E10-04 — The engraved staff: OpenSheetMusicDisplay in one horizontal line.
 * OSMD is loaded on demand (it is big) and only draws; the app moves it. After the
 * first render the x of every note is read from OSMD's cursor and handed over as a
 * StaffLayout, so the playhead can follow the audio clock without touching OSMD.
 */
import { forwardRef, useEffect, useRef, type CSSProperties } from 'react'
import type { MeasureLayout, StaffLayout } from './layout'

export interface ScoreStaffProps {
  xml: string
  /** Index of the part to draw (the others are hidden). */
  partIndex: number
  /** Staff size; 1 = normal. */
  zoom?: number
  onLayout(layout: StaffLayout): void
  onError(error: unknown): void
  className?: string
  style?: CSSProperties
}

export const ScoreStaff = forwardRef<HTMLDivElement, ScoreStaffProps>(function ScoreStaff(
  { xml, partIndex, zoom = 1, onLayout, onError, className, style },
  forwardedRef,
) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef({ onLayout, onError })
  useEffect(() => {
    latest.current = { onLayout, onError }
  })

  useEffect(() => {
    const el = host.current
    if (!el) return
    let alive = true
    el.innerHTML = ''
    void (async () => {
      try {
        const { OpenSheetMusicDisplay } = await import('opensheetmusicdisplay')
        const osmd = new OpenSheetMusicDisplay(el, {
          autoResize: false,
          backend: 'svg',
          drawTitle: false,
          drawSubtitle: false,
          drawComposer: false,
          drawLyricist: false,
          drawPartNames: false,
          drawPartAbbreviations: false,
          drawMeasureNumbers: true,
          renderSingleHorizontalStaffline: true,
          followCursor: false,
          drawingParameters: 'compacttight',
        })
        await osmd.load(xml)
        if (!alive) return
        osmd.Sheet.Instruments.forEach((instrument, i) => {
          instrument.Visible = i === partIndex
        })
        osmd.zoom = zoom
        osmd.render()
        if (!alive) return
        latest.current.onLayout(readLayout(osmd, el))
      } catch (error) {
        if (alive) latest.current.onError(error)
      }
    })()
    return () => {
      alive = false
    }
  }, [xml, partIndex, zoom])

  return (
    <div
      ref={(node) => {
        host.current = node
        if (typeof forwardedRef === 'function') forwardedRef(node)
        else if (forwardedRef) forwardedRef.current = node
      }}
      className={className}
      style={{ position: 'relative', width: 'max-content', ...style }}
    />
  )
})

type Osmd = InstanceType<typeof import('opensheetmusicdisplay').OpenSheetMusicDisplay>

/** Walks OSMD's cursor over the written score and records where each note is drawn. */
function readLayout(osmd: Osmd, el: HTMLElement): StaffLayout {
  const cursor = osmd.cursor
  cursor.reset()
  cursor.show()
  const measures: MeasureLayout[] = []
  const seen = new Set<number>()
  let guard = 0
  while (!cursor.iterator.EndReached && guard++ < 50000) {
    const index = cursor.iterator.CurrentMeasureIndex
    const measure = cursor.iterator.CurrentMeasure
    const x = parseFloat(cursor.cursorElement.style.left) || 0
    // Repeats can make the iterator visit a measure again: the first pass is enough.
    if (!seen.has(index) || measures[index]) {
      const start = measure.AbsoluteTimestamp.RealValue * 4
      const beat = cursor.iterator.currentTimeStamp.RealValue * 4 - start
      const entry = (measures[index] ??= { x, endX: x, anchors: [] })
      if (seen.has(index) && entry.anchors.some((a) => a.beat === beat)) break
      entry.anchors.push({ beat, x })
      entry.x = Math.min(entry.x, x)
      seen.add(index)
    }
    cursor.next()
  }
  cursor.hide()
  // Each measure ends where the next begins; the last one at the end of the drawing.
  const width = el.scrollWidth || el.offsetWidth
  const filled = Array.from(measures, (m) => m ?? { x: 0, endX: 0, anchors: [] })
  filled.forEach((m, i) => {
    const next = filled[i + 1]
    m.endX = next ? Math.max(m.x, next.x) : Math.max(width, m.x)
  })
  return { measures: filled, width, height: el.scrollHeight || el.offsetHeight }
}
