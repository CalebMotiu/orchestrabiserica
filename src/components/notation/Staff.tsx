/**
 * E4-03 — Staff: short musical examples inside lessons, engraved by VexFlow.
 * Visual reference: the staff in docs/design/E1-07 — Fretboard and staff (export sheet)@1x.png.
 *
 * Events are SOUNDING pitches (the E3-02 model shared with audio and the mic);
 * pass `instrument` so guitar and bass are written an octave higher (E3-05).
 * VexFlow is loaded lazily on first use; chord symbols, strum arrows, note names,
 * the highlight and tap targets are drawn by React on top of VexFlow's SVG.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  getInstrumentConfig,
  type FrettedInstrumentId,
  type InstrumentConfig,
} from '@/core/instruments'
import { durationNameRo, TIME_SIGNATURES, type MusicEvent, type TimeSignature } from '@/core/rhythm'
import { formatKey, parseKey, type Key } from '@/core/scales'
import { tokens } from '@/design/tokens'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { useElementWidth } from '@/lib/useElementWidth'
import { ACCENT } from '../instruments/accent'
import type { StaffRenderResult } from './renderStaff'
import { loadStaffRenderer, type RendererModule } from './staffLoader'
import { scrollToReveal } from './followLine'
import { noteLabel } from './staffModel'

/** ↓ ↑ and, for strokes made in the air that must not sound (E9-03), lighter ones. */
export type StrumArrow = 'down' | 'up' | 'ghostDown' | 'ghostUp'
export type NoteMark = 'correct' | 'wrong'

export interface StaffProps {
  /** Sounding pitches, in order. Measures are split by the time signature. */
  events: readonly MusicEvent[]
  /** Default 4/4. */
  timeSignature?: TimeSignature
  /** Key as a Key or a symbol: 'D', 'Bb', 'Em'. Default C major. */
  keySignature?: Key | string
  /** Applies the written-octave convention and the highlight colour. */
  instrument?: InstrumentConfig | FrettedInstrumentId
  /** Chord symbol (letters: G, Am, D7) above the event with the same index. */
  chordSymbols?: readonly (string | null | undefined)[]
  /** Strum arrow under the event with the same index. */
  strumArrows?: readonly (StrumArrow | null | undefined)[]
  /** Do, Re, Mi… under the notes. */
  showNoteLabels?: boolean
  /** Event shown as the current note (instrument colour on its soft tint). */
  highlightIndex?: number
  /**
   * E7-03 — Per event: played right (green, ✓ above) or wrong (red, ✗ above),
   * for live marks in mic exercises.
   */
  noteMarks?: readonly (NoteMark | null | undefined)[]
  onNoteTap?: (index: number, event: MusicEvent) => void
  /** Fixed width in px; measured from the container when omitted. */
  width?: number
  /** Called after each engraving, with positions and the time it took. */
  onRender?: (result: StaffRenderResult) => void
  className?: string
}

function useStaffRenderer(): RendererModule | null {
  const [mod, setMod] = useState<RendererModule | null>(null)
  useEffect(() => {
    let alive = true
    void loadStaffRenderer().then((m) => {
      if (alive) setMod(m)
    })
    return () => {
      alive = false
    }
  }, [])
  return mod
}

const DEFAULT_WIDTH = 328
const ARROW: Record<StrumArrow, string> = { down: '↓', up: '↑', ghostDown: '↓', ghostUp: '↑' }

export function Staff({
  events,
  timeSignature = TIME_SIGNATURES['4/4'],
  keySignature = 'C',
  instrument: instrumentProp,
  chordSymbols = [],
  strumArrows = [],
  showNoteLabels = false,
  highlightIndex,
  noteMarks = [],
  onNoteTap,
  width: fixedWidth,
  onRender,
  className,
}: StaffProps) {
  const [outerRef, measured] = useElementWidth<HTMLDivElement>(DEFAULT_WIDTH)
  const engraving = useRef<HTMLDivElement>(null)
  const renderer = useStaffRenderer()
  const [result, setResult] = useState<StaffRenderResult | null>(null)

  const width = fixedWidth ?? measured
  const instrument =
    typeof instrumentProp === 'string' ? getInstrumentConfig(instrumentProp) : instrumentProp
  // Primitive keys so effects do not re-run when callers pass new but equal objects.
  const keySpec = typeof keySignature === 'string' ? keySignature : formatKey(keySignature)
  const timeSpec = `${timeSignature.beats}/${timeSignature.beatValue}`
  const rows = {
    chords: chordSymbols.some(Boolean),
    arrows: strumArrows.some(Boolean),
    labels: showNoteLabels,
  }
  const rowKey = `${rows.chords}|${rows.arrows}|${rows.labels}`

  useLayoutEffect(() => {
    const el = engraving.current
    if (!renderer || !el) return
    const [beats = 4, beatValue = 4] = timeSpec.split('/').map(Number)
    const [chords, arrows, labels] = rowKey.split('|').map((v) => v === 'true')
    const rendered = renderer.renderStaff(el, {
      events,
      timeSig: { beats, beatValue: beatValue as TimeSignature['beatValue'] },
      key: parseKey(keySpec),
      instrument,
      width,
      rows: { chords: !!chords, arrows: !!arrows, labels: !!labels },
    })
    // Positions come from the engraving just drawn; React overlays need them.
    setResult(rendered)
    onRender?.(rendered)
    // instrument is identified by its id; onRender is a notification only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderer, events, keySpec, timeSpec, instrument?.id, width, rowKey])

  useLayoutEffect(() => {
    const el = engraving.current
    if (!el || !result) return
    el.querySelectorAll('.ob-staff-hl').forEach((n) => n.classList.remove('ob-staff-hl'))
    if (highlightIndex !== undefined) {
      el.querySelector(`.ob-n-${highlightIndex}`)?.classList.add('ob-staff-hl')
    }
  }, [result, highlightIndex])

  // With several rows, the page follows the note to be sung: the row is always in view.
  useLayoutEffect(() => {
    const el = engraving.current
    if (!el || !result || highlightIndex === undefined || result.lines.length < 2) return
    const note = result.notes.find((n) => n.index === highlightIndex)
    const line = note && result.lines[note.line]
    const box = el.getBoundingClientRect()
    // Not laid out (tests, hidden tab): nothing to follow.
    if (!line || box.height === 0 || typeof window.scrollBy !== 'function') return
    const delta = scrollToReveal(box.top + line.top, box.top + line.bottom, window.innerHeight)
    if (delta === 0) return
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    window.scrollBy({ top: delta, behavior: calm ? 'auto' : 'smooth' })
  }, [result, highlightIndex])

  const marksKey = noteMarks.map((m) => m ?? '').join(',')
  useLayoutEffect(() => {
    const el = engraving.current
    if (!el || !result) return
    el.querySelectorAll('.ob-staff-ok, .ob-staff-bad').forEach((n) =>
      n.classList.remove('ob-staff-ok', 'ob-staff-bad'),
    )
    marksKey.split(',').forEach((mark, i) => {
      if (!mark) return
      el.querySelector(`.ob-n-${i}`)?.classList.add(
        mark === 'correct' ? 'ob-staff-ok' : 'ob-staff-bad',
      )
    })
  }, [result, marksKey])

  const accent = instrument ? ACCENT[instrument.id].text : 'text-primary'
  const colourKey = instrument?.id ?? 'primary'
  const style = {
    width: result?.width,
    height: result?.height ?? 140,
    '--ob-hl': tokens.color[colourKey],
  } as CSSProperties
  const interactive = onNoteTap !== undefined
  const highlighted = result?.notes.find((n) => n.index === highlightIndex)
  const hlLine = highlighted ? result?.lines[highlighted.line] : undefined

  return (
    <div
      ref={outerRef}
      role={interactive ? 'group' : 'img'}
      aria-label={ro.staff.label(result?.measures ?? 0)}
      aria-busy={result === null}
      className={cn('w-full overflow-x-auto', className)}
    >
      <div className="relative" style={style} data-staff-ready={result !== null}>
        {highlighted && hlLine && (
          <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
            <rect
              data-highlight={highlighted.index}
              x={highlighted.x - 17}
              y={hlLine.staffTop - 20}
              width={34}
              height={
                (rows.labels
                  ? hlLine.labelY
                  : rows.arrows
                    ? hlLine.arrowY
                    : hlLine.staffBottom + 8) +
                14 -
                (hlLine.staffTop - 20)
              }
              rx={10}
              fill={tokens.color[`${colourKey}-soft`]}
            />
          </svg>
        )}
        <div ref={engraving} aria-hidden className="absolute inset-0 [&_svg]:block" />
        {result && (
          <svg className="absolute inset-0 h-full w-full overflow-visible">
            <g aria-hidden className="font-sans">
              {result.notes.map((n) => {
                const line = result.lines[n.line]
                const event = events[n.index]
                if (!line || !event) return null
                const chord = chordSymbols[n.index]
                const arrow = strumArrows[n.index]
                const label = showNoteLabels ? noteLabel(event) : undefined
                const current = n.index === highlightIndex
                const mark = noteMarks[n.index]
                return (
                  <g key={n.index} data-overlay={n.index}>
                    {mark && (
                      <g data-mark={mark} transform={`translate(${n.x} ${line.staffTop - 30})`}>
                        <circle
                          r={9}
                          fill={tokens.color[mark === 'correct' ? 'success' : 'error']}
                        />
                        <path
                          d={
                            mark === 'correct'
                              ? 'M -4 0 L -1 3 L 4 -3'
                              : 'M -3 -3 L 3 3 M 3 -3 L -3 3'
                          }
                          stroke={tokens.color['on-color']}
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          fill="none"
                        />
                      </g>
                    )}
                    {chord && (
                      <text
                        data-chord={n.index}
                        x={n.x}
                        y={line.chordY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={16}
                        fontWeight={900}
                        className="fill-ink"
                      >
                        {chord}
                      </text>
                    )}
                    {arrow && (
                      <text
                        data-arrow={n.index}
                        data-ghost={
                          arrow === 'ghostDown' || arrow === 'ghostUp' ? 'true' : undefined
                        }
                        opacity={arrow === 'ghostDown' || arrow === 'ghostUp' ? 0.35 : 1}
                        x={n.x}
                        y={line.arrowY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={20}
                        fontWeight={800}
                        fill="currentColor"
                        className={current ? accent : 'text-ink-muted'}
                      >
                        {ARROW[arrow]}
                      </text>
                    )}
                    {label && (
                      <text
                        data-label={n.index}
                        x={n.x}
                        y={line.labelY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={12}
                        fontWeight={800}
                        fill="currentColor"
                        className={current ? accent : 'text-ink-muted'}
                      >
                        {label}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
            {interactive &&
              result.notes.map((n) => {
                const line = result.lines[n.line]
                const event = events[n.index]
                if (!line || !event) return null
                const name =
                  event.kind === 'rest'
                    ? durationNameRo(event.duration, true)
                    : ro.staff.note(
                        noteLabel(event) ?? '',
                        durationNameRo(event.duration),
                        chordSymbols[n.index] ?? undefined,
                      )
                return (
                  <rect
                    key={n.index}
                    role="button"
                    aria-label={name}
                    data-tap={n.index}
                    x={n.left}
                    y={line.top}
                    width={Math.max(1, n.right - n.left)}
                    height={line.bottom - line.top}
                    fill="transparent"
                    className="cursor-pointer outline-none"
                    onClick={() => onNoteTap(n.index, event)}
                  />
                )
              })}
          </svg>
        )}
      </div>
    </div>
  )
}
