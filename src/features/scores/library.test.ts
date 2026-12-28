import type { ManifestScore } from './manifest'
import { markOpened, matchesQuery, readRecent, visibleScores } from './library'

const score = (id: string, title: string, instruments: ('mandolin' | 'guitar' | null)[]) =>
  ({
    id,
    file: `${id}.musicxml`,
    title,
    key: 'G',
    timeSig: '4/4',
    bpm: 80,
    measures: 8,
    parts: instruments.map((instrument, i) => ({
      id: `P${i}`,
      name: String(instrument),
      instrument,
      hasChords: false,
      hasNotes: true,
    })),
  }) satisfies ManifestScore

const A = score('01-domnul', 'DOMNUL E BUN', ['guitar', 'mandolin'])
const B = score('02-sus', "SUS ÎN 'NĂLȚIME", ['guitar'])
const C = score('09-mantuitorule', 'O, MÂNTUITORULE', ['mandolin'])

const memory = () => {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

describe('score library (E10-03)', () => {
  it('searches without diacritics or case, all words must match', () => {
    expect(matchesQuery(C, 'mantuitor')).toBe(true)
    expect(matchesQuery(C, 'MÂNTUITOR')).toBe(true)
    expect(matchesQuery(B, 'naltime sus')).toBe(true)
    expect(matchesQuery(B, 'naltime')).toBe(true)
    expect(matchesQuery(A, 'mantuitor')).toBe(false)
    expect(matchesQuery(A, '   ')).toBe(true)
  })

  it('filters by instrument', () => {
    const all = [A, B, C]
    const ids = (filter: 'all' | 'mandolin' | 'guitar') =>
      visibleScores(all, { query: '', filter, recent: [] }).map((s) => s.id)
    expect(ids('all')).toEqual(['01-domnul', '02-sus', '09-mantuitorule'])
    expect(ids('mandolin')).toEqual(['01-domnul', '09-mantuitorule'])
    expect(ids('guitar')).toEqual(['01-domnul', '02-sus'])
  })

  it('puts the last opened score on top, then the others in file order', () => {
    const list = visibleScores([A, B, C], {
      query: '',
      filter: 'all',
      recent: ['09-mantuitorule', '02-sus'],
    })
    expect(list.map((s) => s.id)).toEqual(['09-mantuitorule', '02-sus', '01-domnul'])
  })

  it('remembers opened scores, newest first, without duplicates', () => {
    const storage = memory()
    expect(readRecent(storage)).toEqual([])
    markOpened('a', storage)
    markOpened('b', storage)
    expect(markOpened('a', storage)).toEqual(['a', 'b'])
    expect(readRecent(storage)).toEqual(['a', 'b'])
  })

  it('ignores a corrupt saved list', () => {
    expect(readRecent({ getItem: () => '{nu e lista' })).toEqual([])
    expect(readRecent({ getItem: () => '{"a":1}' })).toEqual([])
  })
})
