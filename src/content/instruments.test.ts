import { getInstrument, INSTRUMENTS, isActiveInstrument } from './instruments'

describe('instruments', () => {
  it('has mandolin and guitar active, the rest coming soon', () => {
    expect(INSTRUMENTS.filter((i) => i.status === 'active').map((i) => i.id)).toEqual([
      'mandolin',
      'guitar',
    ])
  })

  it('uses the tunings from the product brief', () => {
    expect(getInstrument('mandolin')?.tuning).toEqual(['G', 'D', 'A', 'E'])
    expect(getInstrument('guitar')?.tuning).toEqual(['E', 'A', 'D', 'G', 'B', 'E'])
    expect(getInstrument('mandola')?.tuning).toEqual(['C', 'G', 'D', 'A'])
    expect(getInstrument('bass')?.tuning).toEqual(['E', 'A', 'D', 'G'])
  })

  it('rejects unknown and coming-soon instruments', () => {
    expect(isActiveInstrument('banjo')).toBe(false)
    expect(isActiveInstrument(undefined)).toBe(false)
    expect(isActiveInstrument('piano')).toBe(false)
    expect(isActiveInstrument('guitar')).toBe(true)
  })
})

describe('nextLessonId', () => {
  it('steps through the curriculum', async () => {
    const { nextLessonId } = await import('./instruments')
    expect(nextLessonId('mandolin', 'M1')).toBe('M2')
    expect(nextLessonId('guitar', 'C44')).toBe('C45')
  })

  it('is undefined after the last lesson or for unknown ids', async () => {
    const { nextLessonId } = await import('./instruments')
    expect(nextLessonId('mandolin', 'M32')).toBeUndefined()
    expect(nextLessonId('guitar', 'C45')).toBeUndefined()
    expect(nextLessonId('mandolin', 'C3')).toBeUndefined()
    expect(nextLessonId('piano', 'P1')).toBeUndefined()
    expect(nextLessonId('nope', 'M1')).toBeUndefined()
  })
})
