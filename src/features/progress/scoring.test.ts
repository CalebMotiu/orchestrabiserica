import {
  lessonStars,
  lessonXp,
  mascotMoodFor,
  resultAccuracy,
  starsFromAccuracy,
  XP_FIRST_THREE_STARS_BONUS,
  XP_PER_LESSON,
  XP_PER_STAR,
} from './scoring'

describe('lessonStars with a mic exercise', () => {
  it.each([
    [3, 1, 3],
    [2, 1, 2],
    [1, 1, 1],
    [3, 0.6, 3], // exactly 60 % is not capped
  ])('mic %s ★ with %s interactive → %s ★', (micStars, interactiveAccuracy, expected) => {
    expect(lessonStars({ micStars, interactiveAccuracy })).toBe(expected)
  })

  it.each([
    [3, 0.59],
    [2, 0.3],
    [3, 0],
  ])('under 60 %% interactive caps mic %s ★ at 1 (accuracy %s)', (micStars, acc) => {
    expect(lessonStars({ micStars, interactiveAccuracy: acc })).toBe(1)
  })

  it('a finished lesson earns at least 1 star', () => {
    expect(lessonStars({ micStars: 0, interactiveAccuracy: 1 })).toBe(1)
    expect(lessonStars({ micStars: 0, interactiveAccuracy: 0 })).toBe(1)
  })

  it('clamps out-of-range input', () => {
    expect(lessonStars({ micStars: 7, interactiveAccuracy: 2 })).toBe(3)
    expect(lessonStars({ micStars: -1, interactiveAccuracy: -1 })).toBe(1)
    expect(lessonStars({ micStars: Number.NaN, interactiveAccuracy: Number.NaN })).toBe(1)
  })
})

describe('lessonStars without a mic exercise', () => {
  it.each([
    [1, 3],
    [0.9, 3],
    [0.89, 2],
    [0.75, 2],
    [0.74, 1],
    [0.6, 1],
    [0.2, 1],
  ])('interactive %s → %s ★', (acc, expected) => {
    expect(lessonStars({ micStars: null, interactiveAccuracy: acc })).toBe(expected)
    expect(lessonStars({ interactiveAccuracy: acc })).toBe(expected)
    expect(starsFromAccuracy(acc)).toBe(expected)
  })
})

describe('lessonXp', () => {
  it('constants follow the curriculum: 10 per lesson, 5 per star, 5 bonus', () => {
    expect([XP_PER_LESSON, XP_PER_STAR, XP_FIRST_THREE_STARS_BONUS]).toEqual([10, 5, 5])
  })

  it.each([
    [1, 0, 15],
    [2, 0, 20],
    [3, 0, 30],
    [3, 2, 30], // first time reaching 3 stars, after a 2-star play
  ])('%s ★ (previous best %s) → %s XP', (stars, prev, total) => {
    expect(lessonXp(stars, prev).total).toBe(total)
  })

  it('the 3-star bonus is given only the first time', () => {
    expect(lessonXp(3, 1)).toEqual({ lesson: 10, stars: 15, bonus: 5, total: 30 })
    expect(lessonXp(3, 3)).toEqual({ lesson: 10, stars: 15, bonus: 0, total: 25 })
  })

  it('replays earn XP again, without bonus below 3 stars', () => {
    expect(lessonXp(1, 3)).toEqual({ lesson: 10, stars: 5, bonus: 0, total: 15 })
    expect(lessonXp(2, 2).total).toBe(20)
  })
})

describe('resultAccuracy', () => {
  it('is the interactive accuracy alone without a mic exercise', () => {
    expect(resultAccuracy(0.8)).toBe(0.8)
    expect(resultAccuracy(0.8, null)).toBe(0.8)
  })

  it('averages interactive and mic accuracy', () => {
    expect(resultAccuracy(1, 0.9)).toBeCloseTo(0.95)
  })

  it('clamps', () => {
    expect(resultAccuracy(1.4, -2)).toBe(0.5)
  })
})

describe('mascotMoodFor', () => {
  it.each([
    [3, 'celebrating'],
    [2, 'happy'],
    [1, 'encouraging'],
    [0, 'encouraging'],
  ])('%s ★ → %s', (stars, mood) => {
    expect(mascotMoodFor(stars)).toBe(mood)
  })
})
