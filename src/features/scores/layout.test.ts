import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PLAYHEAD_FRACTION, scrollFor, xAtBeat, xInMeasure, type StaffLayout } from './layout'
import { parseScore } from './parse'

const part = parseScore(
  readFileSync(join(process.cwd(), 'src/features/scores/fixtures/repeats.musicxml'), 'utf8'),
).parts[0]!

// Four written measures of 4 beats, 100 px each, notes on beat 0 only (+ end of staff).
const layout: StaffLayout = {
  width: 450,
  height: 200,
  measures: [0, 1, 2, 3].map((i) => ({
    x: i * 100 + 20,
    endX: (i + 1) * 100 + 20,
    anchors: [{ beat: 0, x: i * 100 + 20 }],
  })),
}

describe('staff layout (E10-04)', () => {
  it('interpolates between engraved notes and to the end of the measure', () => {
    const m = {
      x: 100,
      endX: 200,
      anchors: [
        { beat: 0, x: 110 },
        { beat: 2, x: 150 },
      ],
    }
    expect(xInMeasure(m, 0, 4)).toBe(110)
    expect(xInMeasure(m, 1, 4)).toBe(130)
    expect(xInMeasure(m, 2, 4)).toBe(150)
    expect(xInMeasure(m, 3, 4)).toBe(175)
    expect(xInMeasure(m, 4, 4)).toBe(200)
  })

  it('follows repeats: the second pass goes back to the same place on the staff', () => {
    // Play order: written measures 1 2 1 3 4.
    expect(xAtBeat(layout, part, 0)).toBe(20)
    expect(xAtBeat(layout, part, 4)).toBe(120)
    expect(xAtBeat(layout, part, 8)).toBe(20) // measure 1 again
    expect(xAtBeat(layout, part, 12)).toBe(220) // measure 3
    expect(xAtBeat(layout, part, 14)).toBe(270)
  })

  it('keeps the playhead at 30 % of the width and reaches the very end of the staff', () => {
    expect(PLAYHEAD_FRACTION).toBe(0.3)
    expect(scrollFor(500, 400, 3000)).toBe(380) // 500 - 120
    expect(scrollFor(50, 400, 3000)).toBe(0) // start: the playhead walks right first
    expect(scrollFor(2990, 400, 3000)).toBe(2870) // end: the playhead reaches the last bar line
  })
})
