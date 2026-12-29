import { HAPTIC_PATTERNS, giveFeedback, type FeedbackDeps } from './effects'

function deps(over: Partial<FeedbackDeps> = {}): FeedbackDeps {
  return {
    sounds: true,
    haptics: true,
    chord: vi.fn(async () => {}),
    vibrate: vi.fn(),
    ...over,
  }
}

describe('giveFeedback', () => {
  it('plays the chime and vibrates', () => {
    const d = deps()
    giveFeedback('success', d)
    expect(d.chord).toHaveBeenCalledWith('success')
    expect(d.vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.success)
  })

  it('uses a different, longer pattern for a wrong answer', () => {
    const d = deps()
    giveFeedback('error', d)
    expect(d.chord).toHaveBeenCalledWith('error')
    expect(d.vibrate).toHaveBeenCalledWith(HAPTIC_PATTERNS.error)
    expect(HAPTIC_PATTERNS.error).not.toEqual(HAPTIC_PATTERNS.success)
  })

  it('respects the two switches independently', () => {
    const quiet = deps({ sounds: false })
    giveFeedback('success', quiet)
    expect(quiet.chord).not.toHaveBeenCalled()
    expect(quiet.vibrate).toHaveBeenCalled()

    const still = deps({ haptics: false })
    giveFeedback('success', still)
    expect(still.chord).toHaveBeenCalled()
    expect(still.vibrate).not.toHaveBeenCalled()
  })

  it('never throws when audio or vibration fail', () => {
    const broken = deps({
      chord: vi.fn(() => Promise.reject(new Error('no audio'))),
      vibrate: vi.fn(() => {
        throw new Error('no vibration')
      }),
    })
    expect(() => giveFeedback('error', broken)).not.toThrow()
  })
})
