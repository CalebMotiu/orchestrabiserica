import { multipleChoiceStepSchema, type StepOf } from '../schema'
import { answerLabel, hasSlowVersion, shuffledOrder } from './multipleChoiceModel'

/** A fixed series of "random" numbers. */
const series = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length] as number
}

describe('shuffledOrder', () => {
  it('is a permutation of 0…n-1', () => {
    for (let n = 2; n <= 4; n++) {
      for (let k = 0; k < 20; k++) {
        expect([...shuffledOrder(n)].sort()).toEqual(Array.from({ length: n }, (_, i) => i))
      }
    }
  })

  it('follows the random source (Fisher-Yates)', () => {
    // random() close to 1 keeps every element in place; 0 swaps each with the first.
    expect(shuffledOrder(4, () => 0.999)).toEqual([0, 1, 2, 3])
    expect(shuffledOrder(4, () => 0)).toEqual([1, 2, 3, 0])
    expect(shuffledOrder(3, series(0.5, 0))).toEqual([2, 0, 1])
  })

  it('reaches every order of 3 answers', () => {
    const seen = new Set<string>()
    for (let k = 0; k < 300; k++) seen.add(shuffledOrder(3).join(''))
    expect(seen.size).toBe(6)
  })
})

describe('answerLabel', () => {
  const step = multipleChoiceStepSchema.parse({
    type: 'multipleChoice',
    promptRo: '?',
    answers: [
      { textRo: 'Fa{#} **sus**' },
      { note: 'F#4', show: 'staff' },
      { chord: 'Am', show: 'diagram' },
    ],
    correct: 0,
  }) as StepOf<'multipleChoice'>

  it('reads text, notes and chords the same way whatever they show', () => {
    expect(step.answers.map(answerLabel)).toEqual(['Fa♯ sus', 'Fa♯', 'Am, La minor'])
  })
})

describe('hasSlowVersion', () => {
  it('is off for a single note only', () => {
    expect(hasSlowVersion({ kind: 'note', note: { step: 'A', alter: 0, octave: 4 } })).toBe(false)
    expect(
      hasSlowVersion({
        kind: 'chord',
        chord: { root: { step: 'G', alter: 0 }, quality: 'major' },
        strum: 'down',
      } as never),
    ).toBe(true)
  })
})
