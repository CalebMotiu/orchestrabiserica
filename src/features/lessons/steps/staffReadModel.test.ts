import { format, parse } from '@/core/pitch'
import {
  GROUP_SIZE,
  groupOf,
  isRightName,
  makeRun,
  needsAccidentals,
  scoreRun,
} from './staffReadModel'

const pool = ['A4', 'B4', 'C5', 'D5'].map(parse)

describe('makeRun', () => {
  it('draws count notes from the pool only', () => {
    const run = makeRun(pool, 50)
    expect(run).toHaveLength(50)
    for (const note of run) expect(pool.map(format)).toContain(format(note))
  })

  it('never repeats a note right away when the pool has more than one', () => {
    for (let k = 0; k < 20; k++) {
      const run = makeRun(pool, 30).map(format)
      run.slice(1).forEach((note, i) => expect(note).not.toBe(run[i]))
    }
  })

  it('repeats the only note of a one-note pool', () => {
    expect(makeRun([parse('G4')], 3).map(format)).toEqual(['G4', 'G4', 'G4'])
  })

  it('follows the random source', () => {
    expect(makeRun(pool, 3, () => 0).map(format)).toEqual(['A4', 'B4', 'A4'])
  })
})

describe('groupOf', () => {
  it('shows the notes four at a time', () => {
    const run = [...'abcdefghij']
    expect(GROUP_SIZE).toBe(4)
    expect(groupOf(run, 0)).toEqual({ notes: ['a', 'b', 'c', 'd'], offset: 0 })
    expect(groupOf(run, 5)).toEqual({ notes: ['e', 'f', 'g', 'h'], offset: 4 })
    expect(groupOf(run, 9)).toEqual({ notes: ['i', 'j'], offset: 8 })
  })
})

describe('names', () => {
  it('needs ♯/♭ buttons when asked, or when a note of the pool has an accidental', () => {
    expect(needsAccidentals(pool, false)).toBe(false)
    expect(needsAccidentals(pool, true)).toBe(true)
    expect(needsAccidentals([parse('F#4')], false)).toBe(true)
  })

  it('judges the written name: Fa♯ is not Fa, Sol♭ is not Fa♯; octaves do not matter', () => {
    const fSharp = parse('F#4')
    expect(isRightName(fSharp, { step: 'F', alter: 1 })).toBe(true)
    expect(isRightName(fSharp, { step: 'F', alter: 0 })).toBe(false)
    expect(isRightName(fSharp, { step: 'G', alter: -1 })).toBe(false)
    expect(isRightName(parse('C6'), { step: 'C', alter: 0 })).toBe(true)
  })
})

describe('scoreRun', () => {
  it('scores the share of right answers; 80 % passes', () => {
    const results = [true, true, true, true, false]
    expect(scoreRun({ results, total: 5, timed: false })).toEqual({
      correct: true,
      score: 0.8,
      accuracy: 0.8,
      message: 'Ai citit corect 4 din 5 note.',
    })
    expect(scoreRun({ results: [true, false], total: 2, timed: false }).correct).toBe(false)
    expect(scoreRun({ results: [true, true], total: 2, timed: false }).message).toBe(
      'Ai citit corect toate cele 2 note.',
    )
  })

  it('reports notes per minute in timer mode', () => {
    const outcome = scoreRun({
      results: Array(10).fill(true),
      total: 10,
      elapsedMs: 24_000,
      timed: true,
    })
    expect(outcome.notesPerMinute).toBe(25)
    expect(outcome.message).toBe('Ai citit corect toate cele 10 note. Viteză: 25 de note pe minut.')
  })

  it('counts the unanswered notes as missed when time runs out, and does not pass', () => {
    const outcome = scoreRun({
      results: [true, true, true, false],
      total: 10,
      elapsedMs: 30_000,
      timed: true,
      timedOut: true,
    })
    expect(outcome).toMatchObject({ correct: false, score: 0.3, notesPerMinute: 6 })
    expect(outcome.message).toBe(
      'Timpul a expirat. Ai citit corect 3 din 10 note. Viteză: 6 note pe minut.',
    )
  })
})
