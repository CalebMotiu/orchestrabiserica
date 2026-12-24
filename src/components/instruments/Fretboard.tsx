/**
 * E4-01 — Generic SVG fretboard, driven by an InstrumentConfig (E3-05).
 * Visual reference: docs/design/E1-07 — Fretboard and staff (export sheet)@1x.png.
 *
 * Highest string on top, nut on the left. Open/muted indicators and fret-0
 * markers sit in a column left of the nut. Double courses (mandolin family)
 * are drawn as paired lines.
 */
import { getInstrumentConfig, pitchAt, stringLabelRo, stringNameRo } from '@/core/instruments'
import type { FrettedInstrumentId, InstrumentConfig } from '@/core/instruments'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { playNote } from '@/audio/engine'
import { nameRo, type Pitch } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { useElementWidth } from '@/lib/useElementWidth'
import { ACCENT } from './accent'
import {
  computeFretboardLayout,
  isWound,
  noteX,
  stringThickness,
  type FretboardDirection,
  type FretboardLayout,
} from './fretboardLayout'

/**
 * neutral: finger dot · target: note to play (halo) · next: the note after it (dashed)
 * · correct: played right · wrong: wrong tap (red ×).
 */
export type MarkerState = 'neutral' | 'target' | 'next' | 'correct' | 'wrong'

export interface FretboardMarker {
  /** String index in the config (0 = lowest). */
  string: number
  /** 0 = open string, drawn left of the nut. */
  fret: number
  /** Text in the dot; wins over finger and note name. */
  label?: string
  /** Finger number 1–4, shown when there is no label and note names are off. */
  finger?: number
  state: MarkerState
}

export type OpenMuted = 'open' | 'muted' | null | undefined

export interface FretboardProps {
  instrument: InstrumentConfig | FrettedInstrumentId
  /** Inclusive fret range, e.g. firstPositionRange(config) ([0, 6] mandolin) … [0, 12]. Default [0, 12]. */
  fretRange?: readonly [number, number]
  markers?: readonly FretboardMarker[]
  /** Romanian string names next to the nut (Mi, Si, Sol…). Default true. */
  showStringNames?: boolean
  /** Markers without a label show the note name (Do-Re-Mi) instead of the finger number. */
  showNoteNames?: boolean
  showFretNumbers?: boolean
  /** Per string index: ring for open, × for muted (shown only when the nut is visible). */
  openMuted?: readonly OpenMuted[]
  /** String index to highlight: a tinted band across the board and its name. */
  highlightString?: number
  /** Only horizontal for now; vertical arrives with chord diagrams (E4-02). */
  orientation?: 'horizontal'
  /**
   * Makes every position tappable (min 40 × 40 px targets, press feedback).
   * Receives the sounding pitch from pitchAt. Sound on tap is the caller's job (E4-04).
   */
  onPositionTap?: (string: number, fret: number, pitch: Pitch) => void
  /** Plays the tapped note with the app's sound (warm piano by default, E4-04). Makes the board tappable. */
  soundOnTap?: boolean
  /** 'rtl' (default): names and nut on the right, frets counting up to the left. */
  direction?: FretboardDirection
  /** Fixed width in px; measured from the container when omitted. */
  width?: number
  className?: string
}

/** How long a tapped note rings. */
const TAP_NOTE_SECONDS = 1.2

/** Width used before the container is measured (and in tests): a 360 px phone minus padding. */
const DEFAULT_WIDTH = 328

export function Fretboard({ width, ...props }: FretboardProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>(DEFAULT_WIDTH)
  const rtl = (props.direction ?? 'rtl') === 'rtl'
  // A board wider than the screen scrolls; right-to-left starts at the nut (right end).
  useLayoutEffect(() => {
    const el = ref.current
    if (el && rtl) el.scrollLeft = el.scrollWidth
  }, [ref, rtl, measured, width])
  return (
    <div ref={ref} className={cn('w-full overflow-x-auto', props.className)}>
      <FretboardSvg {...props} width={width ?? measured} />
    </div>
  )
}

function FretboardSvg({
  instrument: instrumentProp,
  fretRange = [0, 12],
  markers = [],
  showStringNames = true,
  showNoteNames = false,
  showFretNumbers = true,
  openMuted = [],
  highlightString,
  onPositionTap,
  soundOnTap = false,
  direction = 'rtl',
  width,
}: Omit<FretboardProps, 'width' | 'className'> & { width: number }) {
  const [pressed, setPressed] = useState<{ string: number; fret: number } | null>(null)
  const releaseTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(releaseTimer.current), [])
  const interactive = onPositionTap !== undefined || soundOnTap
  const instrument =
    typeof instrumentProp === 'string' ? getInstrumentConfig(instrumentProp) : instrumentProp
  const layout = computeFretboardLayout({
    instrument,
    fretRange,
    width,
    showStringNames,
    showFretNumbers,
    interactive,
    direction,
  })
  const { stringY, boardLeft, boardRight, boardTop, boardBottom } = layout
  const accent = ACCENT[instrument.id].text

  return (
    <svg
      role={interactive ? 'group' : 'img'}
      aria-label={ro.fretboard.label(instrument.nameRo, layout.fromFret, layout.toFret)}
      width={layout.width}
      height={layout.height}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className="block font-sans select-none"
      data-instrument={instrument.id}
    >
      <rect
        x={boardLeft}
        y={boardTop}
        width={boardRight - boardLeft}
        height={boardBottom - boardTop}
        rx={4}
        className="fill-fretboard-wood stroke-fretboard-edge"
        strokeWidth={1.5}
      />

      {highlightString !== undefined && stringY[highlightString] !== undefined && (
        <rect
          data-highlight-string={highlightString}
          x={Math.max(0, Math.min(boardLeft, layout.nameX) - 4)}
          y={stringY[highlightString] - layout.stringGap / 2 + 2}
          width={
            Math.min(layout.width, Math.max(boardRight, layout.nameX) + 4) -
            Math.max(0, Math.min(boardLeft, layout.nameX) - 4)
          }
          height={layout.stringGap - 4}
          rx={(layout.stringGap - 4) / 2}
          opacity={0.75}
          className={ACCENT[instrument.id].softFill}
        />
      )}

      {layout.inlays.map((inlay) =>
        inlay.ys.map((y, i) => (
          <circle
            key={`${inlay.fret}-${i}`}
            data-inlay={inlay.fret}
            cx={inlay.x}
            cy={y}
            r={layout.inlayRadius}
            className="fill-fretboard-marker"
          />
        )),
      )}

      {layout.fretLines.map(({ fret, x }, k) =>
        k === 0 && layout.showNut ? (
          <rect
            key={fret}
            data-nut
            x={x - 2}
            y={boardTop}
            width={5}
            height={boardBottom - boardTop}
            className="fill-fretboard-edge"
          />
        ) : (
          <line
            key={fret}
            x1={x}
            x2={x}
            y1={boardTop}
            y2={boardBottom}
            strokeWidth={2.5}
            className="stroke-fretboard-fret"
          />
        ),
      )}

      {instrument.strings.map((_, s) => (
        <StringLines key={s} string={s} instrument={instrument} layout={layout} />
      ))}

      {showStringNames &&
        instrument.strings.map((_, s) => (
          <text
            key={s}
            data-string-name={s}
            x={layout.nameX}
            y={stringY[s]}
            textAnchor={layout.nameAnchor}
            dominantBaseline="central"
            fontSize={13}
            fontWeight={800}
            className="fill-ink"
          >
            {stringNameRo(s, instrument)}
          </text>
        ))}

      {layout.showNut &&
        openMuted.map((status, s) =>
          status && stringY[s] !== undefined ? (
            <OpenMutedMark
              key={s}
              status={status}
              x={layout.openX}
              y={stringY[s]}
              string={s}
              accent={accent}
            />
          ) : null,
        )}

      {showFretNumbers &&
        layout.fretLines.slice(1).map(({ fret }) => (
          <text
            key={fret}
            data-fret-number={fret}
            x={noteX(layout, fret)}
            y={layout.fretNumberY}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={11}
            fontWeight={800}
            className="fill-ink-muted"
          >
            {fret}
          </text>
        ))}

      {markers.map((m, i) => {
        const x = noteX(layout, m.fret)
        const y = stringY[m.string]
        if (x === undefined || y === undefined) return null
        const text =
          m.label ??
          (showNoteNames
            ? nameRo(pitchAt(m.string, m.fret, instrument))
            : m.finger !== undefined
              ? String(m.finger)
              : undefined)
        return (
          <Marker
            key={`${m.string}-${m.fret}-${i}`}
            marker={m}
            x={x}
            y={y}
            r={layout.dotRadius}
            text={text}
            accent={accent}
          />
        )
      })}

      {pressed && stringY[pressed.string] !== undefined && (
        <circle
          data-pressed
          cx={noteX(layout, pressed.fret)}
          cy={stringY[pressed.string]}
          r={layout.dotRadius * 1.3}
          fill="currentColor"
          opacity={0.25}
          className={cn(accent, 'pointer-events-none')}
        />
      )}

      {interactive &&
        instrument.strings.map((_, s) =>
          tappableFrets(layout).map((fret) => {
            const x = noteX(layout, fret)
            const y = stringY[s]
            if (x === undefined || y === undefined) return null
            const w = fret === 0 ? layout.openW : layout.fretW
            const release = () => {
              clearTimeout(releaseTimer.current)
              // Keep the feedback visible briefly so quick taps still show it.
              releaseTimer.current = setTimeout(() => setPressed(null), 120)
            }
            return (
              <rect
                key={`${s}-${fret}`}
                role="button"
                aria-label={ro.fretboard.position(stringLabelRo(s, instrument), fret)}
                data-tap-string={s}
                data-tap-fret={fret}
                x={x - w / 2}
                y={y - layout.stringGap / 2}
                width={w}
                height={layout.stringGap}
                fill="transparent"
                className="cursor-pointer outline-none"
                onPointerDown={() => {
                  clearTimeout(releaseTimer.current)
                  setPressed({ string: s, fret })
                }}
                onPointerUp={release}
                onPointerLeave={release}
                onPointerCancel={release}
                onClick={() => {
                  const pitch = pitchAt(s, fret, instrument)
                  if (soundOnTap) void playNote(pitch, TAP_NOTE_SECONDS)
                  onPositionTap?.(s, fret, pitch)
                }}
              />
            )
          }),
        )}
    </svg>
  )
}

/** Frets with a tap target: the drawn cells, plus 0 when the nut (open column) is shown. */
function tappableFrets(layout: FretboardLayout): number[] {
  const cells = Array.from(
    { length: layout.toFret - layout.firstCell + 1 },
    (_, i) => layout.firstCell + i,
  )
  return layout.showNut ? [0, ...cells] : cells
}

function StringLines({
  string,
  instrument,
  layout,
}: {
  string: number
  instrument: InstrumentConfig
  layout: FretboardLayout
}) {
  const y = layout.stringY[string] ?? 0
  const thickness = stringThickness(string, instrument)
  const colour = isWound(string, instrument)
    ? 'stroke-fretboard-string-wound'
    : 'stroke-fretboard-string'
  const offsets = instrument.courses === 2 ? [-1.8, 1.8] : [0]
  const x1 = layout.boardLeft
  return (
    <g data-string={string}>
      {offsets.map((dy) => (
        <line
          key={dy}
          data-course-line
          x1={x1}
          x2={layout.boardRight}
          y1={y + dy}
          y2={y + dy}
          strokeWidth={thickness}
          className={colour}
        />
      ))}
    </g>
  )
}

function OpenMutedMark({
  status,
  x,
  y,
  string,
  accent,
}: {
  status: 'open' | 'muted'
  x: number
  y: number
  string: number
  accent: string
}) {
  if (status === 'open') {
    return (
      <circle
        data-open={string}
        cx={x}
        cy={y}
        r={7}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        className={accent}
      />
    )
  }
  const d = 5.5
  return (
    <path
      data-muted={string}
      d={`M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}`}
      strokeWidth={2.5}
      strokeLinecap="round"
      className="stroke-ink-muted"
    />
  )
}

function Marker({
  marker,
  x,
  y,
  r,
  text,
  accent,
}: {
  marker: FretboardMarker
  x: number
  y: number
  r: number
  text: string | undefined
  accent: string
}) {
  const { state } = marker
  const colour = state === 'correct' ? 'text-success' : state === 'wrong' ? 'text-error' : accent
  const isNext = state === 'next'
  const fontSize = text ? r * (text.length <= 1 ? 1.1 : text.length === 2 ? 0.9 : 0.72) : 0
  const icon = r * 0.42
  return (
    <g
      data-marker
      data-state={state}
      data-string={marker.string}
      data-fret={marker.fret}
      transform={`translate(${x} ${y})`}
      className={colour}
    >
      {state === 'target' && <circle data-halo r={r * 1.45} fill="currentColor" opacity={0.3} />}
      <circle
        r={r}
        fill={isNext ? 'white' : 'currentColor'}
        stroke={isNext ? 'currentColor' : 'white'}
        strokeWidth={isNext ? 1.8 : 2.5}
        strokeDasharray={isNext ? '3 2.5' : undefined}
      />
      {state === 'wrong' && !marker.label ? (
        <path
          d={`M${-icon} ${-icon}L${icon} ${icon}M${icon} ${-icon}L${-icon} ${icon}`}
          stroke="white"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      ) : state === 'correct' && !text ? (
        <path
          d={`M${-icon} 0L${-icon * 0.2} ${icon * 0.8}L${icon * 1.1} ${-icon * 0.7}`}
          fill="none"
          stroke="white"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : text ? (
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={900}
          fill={isNext ? 'currentColor' : 'white'}
        >
          {text}
        </text>
      ) : null}
    </g>
  )
}
