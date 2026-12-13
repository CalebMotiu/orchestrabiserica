import { getInstrumentConfig } from '@/core/instruments'
import { format } from '@/core/pitch'
import {
  computeFretboardLayout,
  inlayFrets,
  isWound,
  MIN_FRET_W,
  MIN_TAP,
  normaliseFretRange,
  noteX,
  stringThickness,
} from './fretboardLayout'

const mandolin = getInstrumentConfig('mandolin')
const guitar = getInstrumentConfig('guitar')

const layout = (
  instrument = guitar,
  fretRange: [number, number] = [0, 12],
  width = 328,
  showStringNames = true,
) =>
  computeFretboardLayout({
    instrument,
    fretRange,
    width,
    showStringNames,
    showFretNumbers: true,
    direction: 'ltr',
  })

describe('computeFretboardLayout', () => {
  it.each([mandolin, guitar])(
    'fits 12 frets in a 360 px phone (328 px content) for $id',
    (inst) => {
      const l = layout(inst, [0, 12], 328)
      expect(l.width).toBe(328)
      expect(l.boardRight).toBeLessThanOrEqual(328)
      expect(l.fretW).toBeGreaterThanOrEqual(MIN_FRET_W)
      expect(l.dotRadius).toBeGreaterThanOrEqual(9)
    },
  )

  it('fills the available width', () => {
    const l = layout(guitar, [0, 5], 900)
    expect(l.width).toBe(900)
    expect(l.boardRight).toBeCloseTo(900 - 6)
  })

  it('keeps a minimum fret width and grows past the container (scrolls inside it)', () => {
    const l = layout(mandolin, [0, 17], 328)
    expect(l.fretW).toBe(MIN_FRET_W)
    expect(l.width).toBeGreaterThan(328)
  })

  it('puts the lowest string on top and the highest at the bottom', () => {
    const l = layout(guitar)
    expect(l.stringY).toHaveLength(6)
    // Lowest string (low Mi) on top, high Mi at the bottom.
    expect(l.stringY[0]).toBeLessThan(l.stringY[5]!)
    expect([...l.stringY].sort((a, b) => a - b)).toEqual(l.stringY)
  })

  it('places fret 0 in the open column and fret n in the middle of its cell', () => {
    const l = layout(guitar)
    expect(l.showNut).toBe(true)
    expect(noteX(l, 0)).toBe(l.openX)
    expect(noteX(l, 0)!).toBeLessThan(l.boardLeft)
    expect(noteX(l, 1)).toBeCloseTo(l.boardLeft + l.fretW / 2)
    expect(noteX(l, 12)).toBeCloseTo(l.boardRight - l.fretW / 2)
    expect(noteX(l, 13)).toBeUndefined()
  })

  it('draws a later position without nut or open column', () => {
    const l = layout(guitar, [5, 9])
    expect(l.showNut).toBe(false)
    expect(l.firstCell).toBe(5)
    expect(l.fretLines.map((f) => f.fret)).toEqual([4, 5, 6, 7, 8, 9])
    expect(noteX(l, 0)).toBeUndefined()
    expect(noteX(l, 4)).toBeUndefined()
    expect(noteX(l, 5)).toBeCloseTo(l.boardLeft + l.fretW / 2)
  })

  it('reserves no name column when string names are hidden', () => {
    expect(layout(guitar, [0, 12], 328, false).boardLeft).toBeLessThan(layout().boardLeft)
  })

  it('draws a double inlay at fret 12 and single ones elsewhere', () => {
    const l = layout(guitar)
    expect(l.inlays.map((i) => i.fret)).toEqual([3, 5, 7, 9, 12])
    expect(l.inlays.find((i) => i.fret === 12)!.ys).toHaveLength(2)
    expect(l.inlays.find((i) => i.fret === 5)!.ys).toHaveLength(1)
  })
})

describe('interactive layout', () => {
  it('raises fret width, string gap and open column to the touch minimum', () => {
    const l = computeFretboardLayout({
      instrument: guitar,
      fretRange: [0, 12],
      width: 328,
      showStringNames: true,
      showFretNumbers: true,
      interactive: true,
    })
    expect(l.fretW).toBeGreaterThanOrEqual(MIN_TAP)
    expect(l.stringGap).toBeGreaterThanOrEqual(MIN_TAP)
    expect(l.openW).toBeGreaterThanOrEqual(MIN_TAP)
  })
})

describe('helpers', () => {
  it('uses mandolin (10th) and guitar (9th) inlay conventions', () => {
    expect(inlayFrets(mandolin)).toContain(10)
    expect(inlayFrets(mandolin)).not.toContain(9)
    expect(inlayFrets(guitar)).toContain(9)
    expect(inlayFrets(guitar)).not.toContain(10)
  })

  it.each([
    [
      [0, 12],
      [0, 12],
    ],
    [
      [12, 0],
      [0, 12],
    ],
    [
      [0, 40],
      [0, 19],
    ],
    [
      [-3, 5],
      [0, 5],
    ],
    [
      [0, 0],
      [0, 1],
    ],
    [
      [19, 19],
      [18, 19],
    ],
  ] as const)('normalises %j to %j on guitar', (input, expected) => {
    expect(normaliseFretRange(input, guitar)).toEqual(expected)
  })

  it('winds the lower strings and makes them thicker', () => {
    expect([0, 1, 2, 3, 4, 5].map((s) => isWound(s, guitar))).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ])
    expect([0, 1, 2, 3].map((s) => isWound(s, mandolin))).toEqual([true, true, false, false])
    expect(stringThickness(0, guitar)).toBe(3)
    expect(stringThickness(5, guitar)).toBe(1)
    expect(stringThickness(0, mandolin)).toBeGreaterThan(stringThickness(3, mandolin))
  })
})

describe('string order (top to bottom)', () => {
  const order = (id: 'mandolin' | 'guitar') => {
    const instrument = getInstrumentConfig(id)
    const l = computeFretboardLayout({
      instrument,
      fretRange: [0, 5],
      width: 360,
      showStringNames: true,
      showFretNumbers: true,
    })
    return instrument.strings
      .map((s, i) => ({ name: format(s), y: l.stringY[i] ?? 0 }))
      .sort((a, b) => a.y - b.y)
      .map((s) => s.name)
  }
  it('mandolin: Sol, Re, La, Mi', () => expect(order('mandolin')).toEqual(['G3', 'D4', 'A4', 'E5']))
  it('guitar: Mi, La, Re, Sol, Si, Mi', () =>
    expect(order('guitar')).toEqual(['E2', 'A2', 'D3', 'G3', 'B3', 'E4']))
})

describe('right-to-left (default)', () => {
  const both = (fretRange: [number, number] = [0, 12], width = 328) => {
    const base = {
      instrument: guitar,
      fretRange,
      width,
      showStringNames: true,
      showFretNumbers: true,
    }
    return {
      rtl: computeFretboardLayout(base),
      ltr: computeFretboardLayout({ ...base, direction: 'ltr' }),
    }
  }

  it('is the default', () => {
    expect(both().rtl.direction).toBe('rtl')
  })

  it('puts names and the nut on the right and frets counting up to the left', () => {
    const { rtl } = both()
    expect(rtl.nameAnchor).toBe('end')
    expect(rtl.nameX).toBeGreaterThan(rtl.boardRight)
    expect(noteX(rtl, 0)!).toBeGreaterThan(rtl.boardRight)
    expect(noteX(rtl, 0)!).toBeLessThan(rtl.nameX)
    expect(rtl.fretLines[0]?.x).toBeCloseTo(rtl.boardRight) // the nut
    expect(noteX(rtl, 1)).toBeCloseTo(rtl.boardRight - rtl.fretW / 2)
    expect(noteX(rtl, 12)).toBeCloseTo(rtl.boardLeft + rtl.fretW / 2)
    for (let f = 1; f < 12; f++) expect(noteX(rtl, f + 1)!).toBeLessThan(noteX(rtl, f)!)
  })

  it('is the exact mirror image of left-to-right', () => {
    for (const [range, width] of [
      [[0, 12], 328],
      [[0, 5], 600],
      [[4, 9], 328],
      [[0, 19], 328], // wider than the screen
    ] as const) {
      const { rtl, ltr } = both([range[0], range[1]], width)
      expect(rtl.width).toBe(ltr.width)
      const W = ltr.width
      expect(rtl.boardLeft).toBeCloseTo(W - ltr.boardRight)
      expect(rtl.boardRight).toBeCloseTo(W - ltr.boardLeft)
      rtl.fretLines.forEach((f, i) => expect(f.x).toBeCloseTo(W - (ltr.fretLines[i]?.x ?? 0)))
      rtl.inlays.forEach((f, i) => expect(f.x).toBeCloseTo(W - (ltr.inlays[i]?.x ?? 0)))
      for (let f = range[0]; f <= range[1]; f++) {
        const l = noteX(ltr, f)
        if (l !== undefined) expect(noteX(rtl, f)).toBeCloseTo(W - l)
      }
    }
  })
})
