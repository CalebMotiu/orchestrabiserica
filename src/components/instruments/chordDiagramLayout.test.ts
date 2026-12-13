import { CHORD_SHAPES, shapeFor } from '@/core/chordShapes'
import { computeChordDiagramLayout, MIN_ROWS } from './chordDiagramLayout'

const opts = { showSymbol: true, showStringNames: true }
const layoutOf = (symbol: string, variant?: Parameters<typeof shapeFor>[1]) =>
  computeChordDiagramLayout(shapeFor(symbol, variant)!, opts)

describe('computeChordDiagramLayout', () => {
  it('puts low Mi on the left and orders strings left to right', () => {
    const l = layoutOf('C')
    expect(l.stringX).toHaveLength(6)
    expect([...l.stringX].sort((a, b) => a - b)).toEqual(l.stringX)
  })

  it('places C open: open and muted strings, dots in the right rows', () => {
    const l = layoutOf('C') // x 3 2 0 1 0
    expect(l.muted).toEqual([0])
    expect(l.open).toEqual([3, 5])
    expect(l.showNut).toBe(true)
    const byString = new Map(l.dots.map((d) => [d.string, d]))
    expect(byString.get(1)?.y).toBeCloseTo(l.top + 2.5 * l.rowH)
    expect(byString.get(2)?.y).toBeCloseTo(l.top + 1.5 * l.rowH)
    expect(byString.get(4)?.y).toBeCloseTo(l.top + 0.5 * l.rowH)
    expect(byString.get(1)?.finger).toBe(3)
  })

  it('draws barre strings as one bar, not as separate dots', () => {
    const l = layoutOf('F', 'barre') // 1 3 3 2 1 1, barre fret 1 strings 0–5
    expect(l.barre).toBeDefined()
    expect(l.barre?.x1).toBe(l.stringX[0])
    expect(l.barre?.x2).toBe(l.stringX[5])
    expect(l.dots.map((d) => d.string).sort()).toEqual([1, 2, 3])
  })

  it('starts higher shapes at their base fret without a nut', () => {
    const l = layoutOf('C#m') // A-form at fret 4
    expect(l.baseFret).toBe(4)
    expect(l.showNut).toBe(false)
    expect(l.barre?.y).toBeCloseTo(l.top + 0.5 * l.rowH)
  })

  it('gives every finger a stable key', () => {
    expect(
      layoutOf('G')
        .dots.map((d) => d.key)
        .sort(),
    ).toEqual(['f1-0', 'f2-0', 'f3-0'])
  })

  it.each(CHORD_SHAPES.map((s) => [`${s.symbol} ${s.variant}`, s] as const))(
    'fits %s in the drawn rows',
    (_, shape) => {
      const l = computeChordDiagramLayout(shape, opts)
      expect(l.rows).toBeGreaterThanOrEqual(MIN_ROWS)
      for (const d of l.dots) {
        expect(d.y).toBeGreaterThan(l.top)
        expect(d.y).toBeLessThan(l.bottom)
      }
    },
  )
})
