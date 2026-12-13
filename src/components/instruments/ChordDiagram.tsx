/**
 * E4-02 — Compact vertical guitar chord diagram from a ChordShape (E3-06).
 * Visual reference: chord diagrams in docs/design/E1-07 — Fretboard and staff (export sheet)@1x.png.
 *
 * When the shape changes, each finger's dot slides to its new place
 * (TRANSITION_MS, under 200 ms); dots that are no longer used fade out.
 * Pass animate={false} to switch it off; prefers-reduced-motion also disables it.
 */
import { useState } from 'react'
import type { ChordShape } from '@/core/chordShapes'
import { getInstrumentConfig, stringNameRo } from '@/core/instruments'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { ACCENT } from './accent'
import { computeChordDiagramLayout, type DiagramDot } from './chordDiagramLayout'

export const TRANSITION_MS = 180

export interface ChordDiagramProps {
  shape: ChordShape
  /** Rendered width in px; the diagram keeps its aspect ratio. Default 140. */
  width?: number
  /** Chord symbol (letters: G, Am, D7) above the diagram. Default true. */
  showSymbol?: boolean
  /** Romanian string names under the diagram. Default true. */
  showStringNames?: boolean
  /** Slide dots when the shape changes. Default true. */
  animate?: boolean
  className?: string
}

const GUITAR = getInstrumentConfig('guitar')
const shapeKey = (s: ChordShape) => `${s.symbol}|${s.frets.join(',')}`

export function ChordDiagram({
  shape,
  width = 140,
  showSymbol = true,
  showStringNames = true,
  animate = true,
  className,
}: ChordDiagramProps) {
  const layout = computeChordDiagramLayout(shape, { showSymbol, showStringNames })
  const ghosts = useGhostDots(shapeKey(shape), layout.dots, animate)
  const accent = ACCENT.guitar.text
  const transition = animate
    ? `transform ${TRANSITION_MS}ms ease-out, opacity ${TRANSITION_MS}ms ease-out`
    : undefined
  const { stringX, top, bottom, rowH, dotRadius: r } = layout
  const left = stringX[0] ?? 0
  const right = stringX[stringX.length - 1] ?? 0

  return (
    <svg
      role="img"
      aria-label={ro.chordDiagram.label(shape.symbol, layout.baseFret)}
      width={width}
      height={(width * layout.height) / layout.width}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={cn('block font-sans select-none', className)}
      data-symbol={shape.symbol}
    >
      {showSymbol && (
        <text
          data-chord-symbol
          x={layout.width / 2}
          y={layout.titleY}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={24}
          fontWeight={900}
          className="fill-ink"
        >
          {shape.symbol}
        </text>
      )}

      <rect
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        className="fill-fretboard-wood"
      />
      {Array.from({ length: layout.rows + 1 }, (_, k) => (
        <line
          key={k}
          x1={left}
          x2={right}
          y1={top + k * rowH}
          y2={top + k * rowH}
          strokeWidth={1.5}
          className="stroke-fretboard-fret"
        />
      ))}
      {stringX.map((x, i) => (
        <line
          key={i}
          x1={x}
          x2={x}
          y1={top}
          y2={bottom}
          strokeWidth={1.4}
          className="stroke-fretboard-string"
        />
      ))}
      {layout.showNut ? (
        <rect
          data-nut
          x={left - 1}
          y={top - 4}
          width={right - left + 2}
          height={5}
          rx={1}
          className="fill-ink"
        />
      ) : (
        <text
          data-base-fret={layout.baseFret}
          x={left - 10}
          y={top + rowH / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={12}
          fontWeight={900}
          className="fill-ink-muted"
        >
          {layout.baseFret}
        </text>
      )}

      {layout.open.map((s) => (
        <circle
          key={`o${s}`}
          data-open={s}
          cx={stringX[s]}
          cy={layout.markY}
          r={5.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className={accent}
        />
      ))}
      {layout.muted.map((s) => {
        const x = stringX[s] ?? 0
        const y = layout.markY
        const d = 4.5
        return (
          <path
            key={`m${s}`}
            data-muted={s}
            d={`M${x - d} ${y - d}L${x + d} ${y + d}M${x + d} ${y - d}L${x - d} ${y + d}`}
            strokeWidth={2}
            strokeLinecap="round"
            className="stroke-ink-muted"
          />
        )
      })}

      {layout.barre && (
        <g
          data-barre
          className={accent}
          style={{
            transform: `translate(${layout.barre.x1}px, ${layout.barre.y}px)`,
            transition,
          }}
        >
          <rect
            x={-r}
            y={-r}
            width={layout.barre.x2 - layout.barre.x1 + 2 * r}
            height={2 * r}
            rx={r}
            fill="currentColor"
            stroke="white"
            strokeWidth={2}
          />
          <FingerText x={(layout.barre.x2 - layout.barre.x1) / 2} finger={layout.barre.finger} />
        </g>
      )}

      {[
        ...layout.dots.map((d) => ({ d, visible: true })),
        ...ghosts.map((d) => ({ d, visible: false })),
      ]
        .sort((a, b) => a.d.key.localeCompare(b.d.key))
        .map(({ d, visible }) => (
          <g
            key={d.key}
            data-dot={visible ? d.key : undefined}
            data-string={visible ? d.string : undefined}
            data-fret={visible ? d.fret : undefined}
            className={accent}
            style={{
              transform: `translate(${d.x}px, ${d.y}px)`,
              opacity: visible ? 1 : 0,
              transition,
            }}
          >
            <circle r={r} fill="currentColor" stroke="white" strokeWidth={2} />
            <FingerText x={0} finger={d.finger} />
          </g>
        ))}

      {showStringNames &&
        stringX.map((x, s) => (
          <text
            key={`n${s}`}
            data-string-name={s}
            x={x}
            y={layout.namesY}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={10}
            fontWeight={800}
            className="fill-ink-muted"
          >
            {stringNameRo(s, GUITAR)}
          </text>
        ))}
    </svg>
  )
}

function FingerText({ x, finger }: { x: number; finger: number }) {
  if (finger === 0) return null
  return (
    <text
      x={x}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={10.5}
      fontWeight={900}
      fill="white"
    >
      {finger}
    </text>
  )
}

/**
 * Dots used by the previous shape but not by this one. They stay mounted, invisible,
 * so a finger that comes back later slides from where it was instead of popping in.
 * Uses the "adjust state while rendering" pattern, so there is no extra paint.
 */
function useGhostDots(key: string, dots: DiagramDot[], enabled: boolean): DiagramDot[] {
  const [state, setState] = useState({ key, dots, ghosts: [] as DiagramDot[] })
  if (state.key !== key) {
    const now = new Set(dots.map((d) => d.key))
    const byKey = new Map<string, DiagramDot>()
    for (const d of [...state.ghosts, ...state.dots]) if (!now.has(d.key)) byKey.set(d.key, d)
    setState({ key, dots, ghosts: [...byKey.values()] })
  }
  return enabled ? state.ghosts.filter((g) => !dots.some((d) => d.key === g.key)) : []
}
