import { formatNumber, plural, ro } from './ro'

const NNBSP = ' '

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1240, `1${NNBSP}240`],
    [1234567, `1${NNBSP}234${NNBSP}567`],
    [-1500, `-1${NNBSP}500`],
  ])('%d -> %s', (n, expected) => {
    expect(formatNumber(n)).toBe(expected)
  })
})

describe('plural (Romanian)', () => {
  it.each([
    [0, '0 zile'],
    [1, '1 zi'],
    [2, '2 zile'],
    [19, '19 zile'],
    [20, '20 de zile'],
    [100, '100 de zile'],
    [101, '101 zile'],
    [119, '119 zile'],
    [120, '120 de zile'],
  ])('%d -> %s', (n, expected) => {
    expect(plural(n, 'zi', 'zile')).toBe(expected)
  })
})

describe('ro strings', () => {
  it('formats home and reward strings', () => {
    expect(ro.home.lessonsProgress(12, 32)).toBe('12 din 32 de lecții')
    expect(ro.home.lessonsProgress(5, 19)).toBe('5 din 19 lecții')
    expect(ro.rewards.xp(1240)).toBe(`1${NNBSP}240 XP`)
    expect(ro.rewards.xpGained(15)).toBe('+15 XP')
    expect(ro.rewards.streakDays(7)).toBe('7 zile')
  })

  it('has the update toast text required by E2-04', () => {
    expect(ro.pwa.updateAvailable).toBe('Actualizare disponibilă — reîncarcă')
  })
})
