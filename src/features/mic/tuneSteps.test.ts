import { MIN_PLUCK_GAP, TUNED_HOLD_SECONDS, countPluck, startTuning, tuneStep } from './tuneSteps'

describe('tuneStep', () => {
  it('finishes a string after it is held in tune', () => {
    let p = startTuning()
    p = tuneStep(p, 10, true)
    expect(p).toEqual({ done: 0, since: 10 })
    p = tuneStep(p, 10 + TUNED_HOLD_SECONDS - 0.1, true)
    expect(p.done).toBe(0)
    p = tuneStep(p, 10 + TUNED_HOLD_SECONDS, true)
    expect(p).toEqual({ done: 1, since: null })
  })

  it('starts over when the string drifts out of tune', () => {
    let p = tuneStep(startTuning(), 5, true)
    p = tuneStep(p, 5.5, false)
    expect(p.since).toBeNull()
    p = tuneStep(p, 6, true)
    p = tuneStep(p, 6.5, true)
    expect(p.done).toBe(0)
  })

  it('keeps the strings already done', () => {
    const p = tuneStep({ done: 2, since: null }, 1, false)
    expect(p.done).toBe(2)
  })
})

describe('countPluck', () => {
  it('counts the first onset and onsets far enough apart', () => {
    expect(countPluck(null, 1)).toBe(true)
    expect(countPluck(1, 1 + MIN_PLUCK_GAP - 0.01)).toBe(false)
    expect(countPluck(1, 1 + MIN_PLUCK_GAP)).toBe(true)
  })
})
