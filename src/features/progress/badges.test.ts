import 'fake-indexeddb/auto'
import { NOTE_READING_LESSONS, UNITS } from '@/content/curriculum'
import { createDb, type AppDB, type LessonProgress, type Stars } from '@/db/db'
import * as repo from '@/db/repo'
import type { InstrumentId } from '@/i18n/ro'
import {
  BADGE_IDS,
  BADGE_RULES,
  evaluate,
  newlyEarned,
  nextBadge,
  type BadgeId,
  type BadgeInput,
} from './badges'
import { createBadgesStore } from './badgesStore'
import { lessonKey } from './progressStore'

type Played = [InstrumentId, string, Stars]

function input(played: Played[] = [], streakBest = 0): BadgeInput {
  const lessons: BadgeInput['lessons'] = {}
  for (const [instrument, lessonId, bestStars] of played) {
    const row: LessonProgress = {
      instrument,
      lessonId,
      bestStars,
      attempts: 1,
      completedAt: bestStars > 0 ? 1 : null,
    }
    lessons[lessonKey(instrument, lessonId)] = row
  }
  return { streakBest, lessons }
}

function earns(id: BadgeId, i: BadgeInput) {
  return BADGE_RULES[id](i)
}

it('nothing is earned with no progress', () => {
  expect(evaluate(input())).toEqual([])
})

it('every badge has a rule', () => {
  expect(Object.keys(BADGE_RULES).sort()).toEqual([...BADGE_IDS].sort())
})

describe('Prima lecție', () => {
  it('any lesson with a star', () => {
    expect(earns('prima-lectie', input([['guitar', 'C7', 1]]))).toBe(true)
  })
  it('not for an attempt with 0 stars', () => {
    expect(earns('prima-lectie', input([['guitar', 'C7', 0]]))).toBe(false)
  })
})

describe('Primul acord', () => {
  it('C4 (Em) done', () => {
    expect(earns('primul-acord', input([['guitar', 'C4', 1]]))).toBe(true)
  })
  it('other lessons do not count', () => {
    expect(
      earns(
        'primul-acord',
        input([
          ['guitar', 'C3', 3],
          ['mandolin', 'M4', 3],
        ]),
      ),
    ).toBe(false)
  })
})

describe('Prima melodie', () => {
  it('M13 on mandolin or C14 on guitar', () => {
    expect(earns('prima-melodie', input([['mandolin', 'M13', 1]]))).toBe(true)
    expect(earns('prima-melodie', input([['guitar', 'C14', 2]]))).toBe(true)
  })
  it('not before', () => {
    expect(earns('prima-melodie', input([['mandolin', 'M12', 3]]))).toBe(false)
  })
})

describe.each([
  ['serie-3', 3],
  ['serie-7', 7],
  ['serie-30', 30],
] as const)('%s', (id, days) => {
  it(`best streak of ${days}`, () => {
    expect(earns(id, input([], days))).toBe(true)
    expect(earns(id, input([], days + 5))).toBe(true)
  })
  it(`not at ${days - 1}`, () => {
    expect(earns(id, input([], days - 1))).toBe(false)
  })
})

describe('Unitate cu 3 stele', () => {
  const unit1 = UNITS.mandolin![0]!
  it('every lesson of one unit with 3 stars', () => {
    expect(unit1).toEqual(['M1', 'M2', 'M3', 'M4'])
    expect(earns('unitate-3-stele', input(unit1.map((id) => ['mandolin', id, 3] as Played)))).toBe(
      true,
    )
  })
  it('works for guitar units too', () => {
    const unit9 = UNITS.guitar![8]!
    expect(unit9).toEqual(['C41', 'C42', 'C43', 'C44', 'C45'])
    expect(earns('unitate-3-stele', input(unit9.map((id) => ['guitar', id, 3] as Played)))).toBe(
      true,
    )
  })
  it('one lesson with 2 stars is not enough', () => {
    const played = unit1.map((id, i) => ['mandolin', id, i === 2 ? 2 : 3] as Played)
    expect(earns('unitate-3-stele', input(played))).toBe(false)
  })
  it('3 stars spread over different units is not enough', () => {
    expect(
      earns(
        'unitate-3-stele',
        input([
          ['mandolin', 'M1', 3],
          ['mandolin', 'M2', 3],
          ['mandolin', 'M3', 3],
          ['mandolin', 'M5', 3],
        ]),
      ),
    ).toBe(false)
  })
})

describe('Cititor de note', () => {
  const mandolin = NOTE_READING_LESSONS.mandolin!
  it('all note-reading lessons of an instrument with at least 2 stars', () => {
    const played = mandolin.map((id, i) => ['mandolin', id, i % 2 ? 2 : 3] as Played)
    expect(earns('cititor-de-note', input(played))).toBe(true)
    const guitar = NOTE_READING_LESSONS.guitar!.map((id) => ['guitar', id, 2] as Played)
    expect(earns('cititor-de-note', input(guitar))).toBe(true)
  })
  it('one lesson under 2 stars blocks it', () => {
    const played = mandolin.map((id, i) => ['mandolin', id, i === 0 ? 1 : 3] as Played)
    expect(earns('cititor-de-note', input(played))).toBe(false)
  })
  it('a missing lesson blocks it', () => {
    const played = mandolin.slice(1).map((id) => ['mandolin', id, 3] as Played)
    expect(earns('cititor-de-note', input(played))).toBe(false)
  })
})

describe('Maestrul tremolo-ului', () => {
  it('3 stars on M31', () => {
    expect(earns('maestrul-tremolo', input([['mandolin', 'M31', 3]]))).toBe(true)
  })
  it('not with 2 stars', () => {
    expect(earns('maestrul-tremolo', input([['mandolin', 'M31', 2]]))).toBe(false)
  })
})

describe('Mandolinist and Chitarist', () => {
  it('M32 done gives Mandolinist', () => {
    expect(earns('mandolinist', input([['mandolin', 'M32', 1]]))).toBe(true)
    expect(earns('chitarist', input([['mandolin', 'M32', 3]]))).toBe(false)
  })
  it('C45 done gives Chitarist', () => {
    expect(earns('chitarist', input([['guitar', 'C45', 1]]))).toBe(true)
    expect(earns('mandolinist', input([['guitar', 'C45', 3]]))).toBe(false)
  })
  it('an exam attempt with 0 stars is not a pass', () => {
    expect(earns('mandolinist', input([['mandolin', 'M32', 0]]))).toBe(false)
  })
})

describe('newlyEarned and nextBadge', () => {
  it('skips badges already earned', () => {
    const i = input([['guitar', 'C4', 2]], 3)
    expect(evaluate(i)).toEqual(['prima-lectie', 'primul-acord', 'serie-3'])
    expect(newlyEarned(i, ['prima-lectie', 'serie-3'])).toEqual(['primul-acord'])
  })
  it('next is the first unearned badge', () => {
    expect(nextBadge([])).toBe('prima-lectie')
    expect(nextBadge(['prima-lectie', 'primul-acord'])).toBe('prima-melodie')
    expect(nextBadge(BADGE_IDS)).toBeUndefined()
  })
})

describe('badges store: awarded once', () => {
  let db: AppDB
  let n = 0
  beforeEach(() => {
    db = createDb(`badges-test-${++n}`)
  })
  afterEach(async () => {
    await db.delete()
  })

  it('awards, saves and queues a toast only the first time', async () => {
    const store = createBadgesStore(db)
    const i = input([['mandolin', 'M1', 2]])
    expect(await store.getState().check(i, { at: 10 })).toEqual(['prima-lectie'])
    expect(await store.getState().check(i, { at: 20 })).toEqual([])
    expect(store.getState().earned).toEqual({ 'prima-lectie': 10 })
    expect(store.getState().toasts).toEqual(['prima-lectie'])
    expect(await repo.listBadges(db)).toEqual([{ id: 'prima-lectie', earnedAt: 10 }])
  })

  it('concurrent checks award a badge once', async () => {
    const store = createBadgesStore(db)
    const i = input([], 7)
    const results = await Promise.all([1, 2, 3].map(() => store.getState().check(i)))
    expect(results.flat().sort()).toEqual(['serie-3', 'serie-7'])
    expect(store.getState().toasts).toHaveLength(2)
  })

  it('a reloaded store remembers earned badges', async () => {
    await createBadgesStore(db).getState().check(input([], 3), { at: 5 })
    const reloaded = createBadgesStore(db)
    expect(await reloaded.getState().check(input([], 3))).toEqual([])
    expect(reloaded.getState().earned).toEqual({ 'serie-3': 5 })
  })

  it('silent checks award without a toast', async () => {
    const store = createBadgesStore(db)
    await store.getState().check(input([], 3), { silent: true })
    expect(store.getState().earned['serie-3']).toBeDefined()
    expect(store.getState().toasts).toEqual([])
  })

  it('toasts are dismissed one at a time', async () => {
    const store = createBadgesStore(db)
    await store.getState().check(input([['guitar', 'C4', 1]]))
    store.getState().dismissToast()
    expect(store.getState().toasts).toEqual(['primul-acord'])
  })
})
