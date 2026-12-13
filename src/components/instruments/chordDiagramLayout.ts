/**
 * E4-02 — Pure geometry for the compact vertical guitar chord diagram.
 * Nut on top, low Mi on the left (string index 0), fixed viewBox scaled by width.
 */
import type { ChordShape, Finger } from '@/core/chordShapes'

/** Fret rows always drawn (more when a shape spans further). */
export const MIN_ROWS = 4
export const VIEW_W = 140
const LEFT = 24
const RIGHT = 14
const ROW_H = 28
const TITLE_H = 34
const MARK_ROW_H = 20
const NAMES_H = 22

export interface DiagramDot {
  string: number
  fret: number
  finger: Finger
  x: number
  y: number
  /** Stable key so the same finger slides when the chord changes. */
  key: string
}

export interface DiagramLayout {
  width: number
  height: number
  rows: number
  baseFret: number
  showNut: boolean
  /** x per string index (0 = low Mi, left). */
  stringX: number[]
  top: number
  bottom: number
  rowH: number
  markY: number
  namesY: number
  titleY: number
  dotRadius: number
  dots: DiagramDot[]
  open: number[]
  muted: number[]
  barre?: { x1: number; x2: number; y: number; finger: Finger }
}

export function computeChordDiagramLayout(
  shape: ChordShape,
  opts: { showSymbol: boolean; showStringNames: boolean },
): DiagramLayout {
  const n = shape.frets.length
  const fretted = shape.frets.filter((f): f is number => f !== 'x' && f > 0)
  const baseFret = shape.baseFret
  const rows = Math.max(MIN_ROWS, ...fretted.map((f) => f - baseFret + 1))
  const gap = (VIEW_W - LEFT - RIGHT) / (n - 1)
  const stringX = shape.frets.map((_, i) => LEFT + i * gap)
  const titleY = opts.showSymbol ? 24 : 0
  const markY = (opts.showSymbol ? TITLE_H : 0) + MARK_ROW_H / 2 + 2
  const top = markY + MARK_ROW_H / 2 + 2
  const bottom = top + rows * ROW_H
  const namesY = bottom + NAMES_H / 2 + 4
  const height = opts.showStringNames ? bottom + NAMES_H + 4 : bottom + 6
  const rowY = (fret: number) => top + (fret - baseFret + 0.5) * ROW_H

  const barre = shape.barre
  const underBarre = (string: number, fret: number) =>
    barre !== undefined && fret === barre.fret && string >= barre.from && string <= barre.to

  const seen = new Map<number, number>()
  const dots: DiagramDot[] = []
  shape.frets.forEach((fret, string) => {
    if (fret === 'x' || fret === 0 || underBarre(string, fret)) return
    const finger = shape.fingers[string] ?? 0
    const nth = seen.get(finger) ?? 0
    seen.set(finger, nth + 1)
    dots.push({
      string,
      fret,
      finger,
      x: stringX[string] ?? 0,
      y: rowY(fret),
      key: `f${finger}-${nth}`,
    })
  })

  return {
    width: VIEW_W,
    height,
    rows,
    baseFret,
    showNut: baseFret === 1,
    stringX,
    top,
    bottom,
    rowH: ROW_H,
    markY,
    namesY,
    titleY,
    dotRadius: 8.5,
    dots,
    open: shape.frets.flatMap((f, i) => (f === 0 ? [i] : [])),
    muted: shape.frets.flatMap((f, i) => (f === 'x' ? [i] : [])),
    ...(barre
      ? {
          barre: {
            x1: stringX[barre.from] ?? 0,
            x2: stringX[barre.to] ?? 0,
            y: rowY(barre.fret),
            finger: shape.fingers[barre.from] ?? 1,
          },
        }
      : {}),
  }
}
