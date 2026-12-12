import { isNavActive, NAV_ITEMS } from './nav'

const lessons = NAV_ITEMS[0]!
const scores = NAV_ITEMS[1]!

describe('isNavActive', () => {
  it('highlights Lecții on home, lesson maps and badges', () => {
    expect(isNavActive(lessons, '/')).toBe(true)
    expect(isNavActive(lessons, '/instrument/guitar')).toBe(true)
    expect(isNavActive(lessons, '/badges')).toBe(true)
    expect(isNavActive(lessons, '/scores')).toBe(false)
  })

  it('highlights Partituri for the library and a single score', () => {
    expect(isNavActive(scores, '/scores')).toBe(true)
    expect(isNavActive(scores, '/scores/imn-1')).toBe(true)
    expect(isNavActive(scores, '/scoresx')).toBe(false)
  })
})
