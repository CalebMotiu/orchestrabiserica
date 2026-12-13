/**
 * E4-01 — Pure geometry for the horizontal Fretboard component.
 *
 * Everything is computed in real CSS pixels (1 SVG unit = 1 px) from the
 * available width, so text and dots keep a readable size on a 360 px phone
 * instead of shrinking with a scaled viewBox.
 *
 * Default direction is right-to-left: string names and the nut on the right,
 * frets counting up towards the left. Geometry is computed left-to-right and
 * mirrored (x → width − x), so text stays upright and readable.
 */
import type { InstrumentConfig } from '@/core/instruments'

/** Column with the Romanian string names (Mi, Si, Sol…). */
export const NAME_COL = 34
/** Column left of the nut holding open-string rings, muted crosses and fret-0 dots. */
export const OPEN_COL = 30
export const PAD_RIGHT = 6
/** Below this a fret cell is too small to read; the board then scrolls inside its wrapper. */
export const MIN_FRET_W = 21
/** Minimum touch target (fret width, string gap, open column) when the board is tappable. */
export const MIN_TAP = 40
const FRET_NUMBER_ROW = 20
const PAD_TOP = 4

export interface FretboardLayoutInput {
  instrument: InstrumentConfig
  fretRange: readonly [number, number]
  /** Available width in CSS px. */
  width: number
  showStringNames: boolean
  showFretNumbers: boolean
  /** Tappable board: every position gets at least a MIN_TAP × MIN_TAP target. */
  interactive?: boolean
  /** 'rtl' (default): nut and names on the right, frets go left. */
  direction?: FretboardDirection
}

export type FretboardDirection = 'rtl' | 'ltr'

export interface Inlay {
  fret: number
  x: number
  ys: number[]
}

export interface FretboardLayout {
  width: number
  height: number
  /** Normalised range actually drawn. */
  fromFret: number
  toFret: number
  /** First fretted cell shown (≥ 1). */
  firstCell: number
  /** True when the range starts at 0: a nut is drawn and the open column exists. */
  showNut: boolean
  direction: FretboardDirection
  /** x of the string names, with the text anchor that keeps them inside the board. */
  nameX: number
  nameAnchor: 'start' | 'end'
  /** Width of the open column (0 without nut). */
  openW: number
  openX: number
  boardLeft: number
  boardRight: number
  boardTop: number
  boardBottom: number
  fretW: number
  /** x of every fret line, from the nut (or first cell) outwards, with its fret number. */
  fretLines: { fret: number; x: number }[]
  /** y per string index (index 0 = lowest string, drawn at the top). */
  stringY: number[]
  stringGap: number
  dotRadius: number
  inlayRadius: number
  inlays: Inlay[]
  fretNumberY: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

/** Position-marker frets: mandolin family uses 10, guitar family 9. 12 is double. */
export function inlayFrets(instrument: InstrumentConfig): number[] {
  return instrument.courses === 2 ? [3, 5, 7, 10, 12, 15, 17] : [3, 5, 7, 9, 12, 15, 17, 19]
}

/** Clamps a requested range to the instrument and guarantees at least one fretted cell. */
export function normaliseFretRange(
  range: readonly [number, number],
  instrument: InstrumentConfig,
): [number, number] {
  const from = clamp(Math.round(Math.min(range[0], range[1])), 0, instrument.frets - 1)
  const to = clamp(Math.round(Math.max(range[0], range[1])), Math.max(from, 1), instrument.frets)
  return [from, to]
}

export function computeFretboardLayout(input: FretboardLayoutInput): FretboardLayout {
  const {
    instrument,
    width,
    showStringNames,
    showFretNumbers,
    interactive = false,
    direction = 'rtl',
  } = input
  const [fromFret, toFret] = normaliseFretRange(input.fretRange, instrument)
  const showNut = fromFret === 0
  const firstCell = Math.max(1, fromFret)
  const cells = toFret - firstCell + 1

  const nameCol = showStringNames ? NAME_COL : 0
  const openCol = showNut ? (interactive ? MIN_TAP : OPEN_COL) : 0
  const boardLeft = nameCol + openCol
  const fretW = Math.max(
    interactive ? MIN_TAP : MIN_FRET_W,
    (width - boardLeft - PAD_RIGHT) / cells,
  )
  const boardRight = boardLeft + cells * fretW
  const totalWidth = Math.max(width, boardRight + PAD_RIGHT)

  const dotRadius = clamp(fretW * 0.4, 9, 14)
  const stringGap = Math.max(interactive ? MIN_TAP : 0, clamp(dotRadius * 2.4, 24, 36))
  const n = instrument.strings.length
  const boardTop = PAD_TOP
  const firstStringY = boardTop + stringGap * 0.6
  // Lowest string on top (mandolin: Sol, Re, La, Mi from top to bottom; guitar: Mi grav … Mi acut).
  const stringY = instrument.strings.map((_, i) => firstStringY + i * stringGap)
  const boardBottom = firstStringY + (n - 1) * stringGap + stringGap * 0.6

  const fretLines = Array.from({ length: cells + 1 }, (_, k) => ({
    fret: firstCell - 1 + k,
    x: boardLeft + k * fretW,
  }))

  const cellX = (fret: number) => boardLeft + (fret - firstCell + 0.5) * fretW
  const top = firstStringY
  const bottom = firstStringY + (n - 1) * stringGap
  const centre = (top + bottom) / 2
  const inlays: Inlay[] = inlayFrets(instrument)
    .filter((f) => f >= firstCell && f <= toFret)
    .map((fret) => ({
      fret,
      x: cellX(fret),
      ys:
        fret % 12 === 0
          ? [(top + (stringY[1] ?? top)) / 2, (bottom + (stringY[n - 2] ?? bottom)) / 2]
          : [centre],
    }))

  const fretNumberY = boardBottom + 14
  // Mirror for right-to-left.
  const rtl = direction === 'rtl'
  const mx = (x: number) => (rtl ? totalWidth - x : x)
  return {
    width: totalWidth,
    height: showFretNumbers ? boardBottom + FRET_NUMBER_ROW : boardBottom + PAD_TOP,
    fromFret,
    toFret,
    firstCell,
    showNut,
    direction,
    nameX: mx(2),
    nameAnchor: rtl ? 'end' : 'start',
    openW: openCol,
    openX: mx(nameCol + openCol / 2),
    boardLeft: rtl ? totalWidth - boardRight : boardLeft,
    boardRight: rtl ? totalWidth - boardLeft : boardRight,
    boardTop,
    boardBottom,
    fretW,
    fretLines: fretLines.map((f) => ({ ...f, x: mx(f.x) })),
    stringY,
    stringGap,
    dotRadius,
    inlayRadius: clamp(dotRadius * 0.4, 4, 6),
    inlays: inlays.map((i) => ({ ...i, x: mx(i.x) })),
    fretNumberY,
  }
}

/** Centre x of a note at this fret, or undefined when the fret is not drawn. Fret 0 = open column. */
export function noteX(layout: FretboardLayout, fret: number): number | undefined {
  if (fret === 0) return layout.showNut ? layout.openX : undefined
  if (fret < layout.firstCell || fret > layout.toFret) return undefined
  const offset = (fret - layout.firstCell + 0.5) * layout.fretW
  return layout.direction === 'rtl' ? layout.boardRight - offset : layout.boardLeft + offset
}

/** Lower half of the strings are wound (guitar E A D, mandolin G D). */
export function isWound(string: number, instrument: InstrumentConfig): boolean {
  return string < instrument.strings.length / 2
}

/** Stroke width per string: thickest at the bottom (lowest string). */
export function stringThickness(string: number, instrument: InstrumentConfig): number {
  const n = instrument.strings.length
  // 1 for the lowest string, 0 for the highest.
  const low = n > 1 ? 1 - string / (n - 1) : 1
  const [base, span] = instrument.courses === 2 ? [0.9, 0.9] : [1, 2]
  return Number((base + span * low).toFixed(2))
}
