/**
 * E4-01 — Generic SVG fretboard, driven by an InstrumentConfig (E3-05).
 * Visual reference: docs/design/E1-07 — Fretboard and staff (export sheet)@1x.png.
 *
 * Highest string on top, nut on the left. Open/muted indicators and fret-0
 * markers sit in a column left of the nut. Double courses (mandolin family)
 * are drawn as paired lines.
 */
import { getInstrumentConfig, pitchAt, stringNameRo } from '@/core/instruments'
import type { FrettedInstrumentId, InstrumentConfig } from '@/core/instruments'
import { nameRo } from '@/core/pitch'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { useElementWidth } from '@/lib/useElementWidth'
import { ACCENT } from './accent'
import {
  computeFretboardLayout,
  isWound,
  noteX,
  stringThickness,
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
  /** Inclusive fret range: [0, 5] first position … [0, 12]. Default [0, 12]. */
  fretRange?: readonly [number, number]
  markers?: readonly FretboardMarker[]
  /** Romanian string names on the left (Mi, Si, Sol…). Default true. */
  showStringNames?: boolean
  /** Markers without a label show the note name (Do-Re-Mi) instead of the finger number. */
  showNoteNames?: boolean
  showFretNumbers?: boolean
  /** Per string index: ring for open, × for muted (shown only when the nut is visible). */
  openMuted?: readonly OpenMuted[]
  /** Only horizontal for now; vertical arrives with chord diagrams (E4-02). */
  orientation?: 'horizontal'
  /** Fixed width in px; measured from the container when omitted. */
  width?: number
  className?: string
}

/** Width used before the container is measured (and in tests): a 360 px phone minus padding. */
const DEFAULT_WIDTH = 328

export function Fretboard({ width, ...props }: FretboardProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>(DEFAULT_WIDTH)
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
  width,
}: Omit<FretboardProps, 'width' | 'className'> & { width: number }) {
  const instrument =
    typeof instrumentProp === 'string' ? getInstrumentConfig(instrumentProp) : instrumentProp
  const layout = computeFretboardLayout({
    instrument,
    fretRange,
    width,
    showStringNames,
    showFretNumbers,
  })
  const { stringY, boardLeft, boardRight, boardTop, boardBottom } = layout
  const accent = ACCENT[instrument.id].text

  return (
    <svg
      role="img"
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
    </svg>
  )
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
      {state === 'wrong' ? (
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
