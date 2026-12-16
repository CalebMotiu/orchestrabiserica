import {
  addDays,
  daysBetween,
  localDateKey,
  nextLocalMidnight,
  weekOf,
  weekdayMondayFirst,
} from '@/lib/localDate'
import {
  applyActivity,
  displayedStreak,
  streakStatus,
  weekCalendar,
  type StreakState,
} from './streak'

// Romania: DST starts 2026-03-29 03:00 → 04:00 and ends 2026-10-25 04:00 → 03:00.
const ORIGINAL_TZ = process.env.TZ
beforeAll(() => {
  process.env.TZ = 'Europe/Bucharest'
})
afterAll(() => {
  process.env.TZ = ORIGINAL_TZ
})

/** Epoch ms of a local wall-clock time in the test time zone. */
function local(y: number, m: number, d: number, h = 12, min = 0) {
  return new Date(y, m - 1, d, h, min).getTime()
}

const EMPTY: StreakState = { streakCurrent: 0, streakBest: 0, lastActiveDate: null }

/** Applies activities at the given moments, in order. */
function run(moments: number[], start: StreakState = EMPTY) {
  return moments.reduce<StreakState>((s, at) => applyActivity(s, localDateKey(at)), start)
}

describe('local dates', () => {
  it('uses the device time zone, not UTC', () => {
    // 00:30 in Bucharest is still the previous day in UTC.
    expect(localDateKey(local(2026, 12, 16, 0, 30))).toBe('2026-12-16')
    expect(localDateKey(local(2026, 12, 16, 23, 59))).toBe('2026-12-16')
  })

  it('day arithmetic', () => {
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1)
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1)
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2)
    expect(daysBetween('2026-12-16', '2026-12-14')).toBe(-2)
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })

  it('days across DST changes are exactly one apart', () => {
    expect(daysBetween('2026-03-28', '2026-03-29')).toBe(1)
    expect(daysBetween('2026-03-29', '2026-03-30')).toBe(1)
    expect(daysBetween('2026-10-24', '2026-10-25')).toBe(1)
    expect(daysBetween('2026-10-25', '2026-10-26')).toBe(1)
    expect(localDateKey(local(2026, 3, 29, 4, 30))).toBe('2026-03-29')
    expect(localDateKey(local(2026, 10, 25, 23, 30))).toBe('2026-10-25')
  })

  it('next local midnight on a 23-hour and a 25-hour day', () => {
    expect(nextLocalMidnight(local(2026, 3, 29, 1))).toBe(local(2026, 3, 30, 0))
    expect(nextLocalMidnight(local(2026, 10, 25, 1))).toBe(local(2026, 10, 26, 0))
    expect((local(2026, 3, 30, 0) - local(2026, 3, 29, 0)) / 3_600_000).toBe(23)
  })

  it('weeks start on Monday', () => {
    expect(weekdayMondayFirst('2026-12-14')).toBe(0) // Monday
    expect(weekdayMondayFirst('2026-12-20')).toBe(6) // Sunday
    expect(weekOf('2026-12-16')).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ])
    expect(weekOf('2026-12-31')[6]).toBe('2027-01-03')
  })
})

describe('applyActivity', () => {
  it('first practice starts a streak of 1', () => {
    const s = applyActivity(EMPTY, '2026-12-16')
    expect(s).toMatchObject({
      streakCurrent: 1,
      streakBest: 1,
      lastActiveDate: '2026-12-16',
      increased: true,
    })
  })

  it('same-day repeats change nothing', () => {
    const once = run([local(2026, 12, 16, 8)])
    const again = applyActivity(once, '2026-12-16')
    expect(again).toEqual({ ...once, increased: false })
    expect(
      run([local(2026, 12, 16, 8), local(2026, 12, 16, 13), local(2026, 12, 16, 23, 59)]),
    ).toMatchObject({ streakCurrent: 1 })
  })

  it('consecutive days extend the streak', () => {
    const s = run([local(2026, 12, 14), local(2026, 12, 15), local(2026, 12, 16)])
    expect(s).toMatchObject({ streakCurrent: 3, streakBest: 3 })
  })

  it('crossing midnight counts as the next day', () => {
    const s = run([local(2026, 12, 15, 23, 58), local(2026, 12, 16, 0, 2)])
    expect(s).toMatchObject({ streakCurrent: 2, lastActiveDate: '2026-12-16' })
  })

  it('late night then early next-next morning is a missed day (over 24 h is not the rule)', () => {
    // 00:05 on the 14th, then 23:55 on the 15th: almost 48 h apart, still consecutive days.
    expect(run([local(2026, 12, 14, 0, 5), local(2026, 12, 15, 23, 55)])).toMatchObject({
      streakCurrent: 2,
    })
  })

  it('a fully missed day breaks the streak; the best is kept', () => {
    const before = run([local(2026, 12, 10), local(2026, 12, 11), local(2026, 12, 12)])
    const after = applyActivity(before, '2026-12-14') // the 13th was missed
    expect(after).toMatchObject({ streakCurrent: 1, streakBest: 3, increased: true })
  })

  it('a new streak can beat the best', () => {
    const s = run([10, 11, 13, 14, 15, 16].map((d) => local(2026, 12, d)))
    expect(s).toMatchObject({ streakCurrent: 4, streakBest: 4 })
  })

  it('DST start (23-hour day) does not break the streak', () => {
    const s = run([
      local(2026, 3, 28, 23, 30),
      local(2026, 3, 29, 23, 30),
      local(2026, 3, 30, 0, 30),
    ])
    expect(s).toMatchObject({ streakCurrent: 3 })
  })

  it('DST end (25-hour day) neither breaks nor double-counts', () => {
    const s = run([
      local(2026, 10, 24, 0, 30),
      local(2026, 10, 25, 2, 30),
      local(2026, 10, 25, 23, 30), // same day, 21+ hours later
      local(2026, 10, 26, 23, 59),
    ])
    expect(s).toMatchObject({ streakCurrent: 3, lastActiveDate: '2026-10-26' })
  })

  it('a clock moved back to an earlier day changes nothing', () => {
    const s = run([local(2026, 12, 15), local(2026, 12, 16)])
    expect(applyActivity(s, '2026-12-10')).toEqual({ ...s, increased: false })
  })

  it.each([
    [3, 3],
    [7, 7],
    [14, 14],
    [30, 30],
  ])('reaching %s days is a milestone', (days, milestone) => {
    const start: StreakState = {
      streakCurrent: days - 1,
      streakBest: days - 1,
      lastActiveDate: '2026-12-15',
    }
    expect(applyActivity(start, '2026-12-16').milestone).toBe(milestone)
  })

  it('other days and same-day repeats are not milestones', () => {
    const at2: StreakState = { streakCurrent: 1, streakBest: 1, lastActiveDate: '2026-12-15' }
    expect(applyActivity(at2, '2026-12-16').milestone).toBeUndefined()
    const at3: StreakState = { streakCurrent: 3, streakBest: 3, lastActiveDate: '2026-12-16' }
    expect(applyActivity(at3, '2026-12-16').milestone).toBeUndefined()
  })
})

describe('displayedStreak and streakStatus', () => {
  const s: StreakState = { streakCurrent: 5, streakBest: 9, lastActiveDate: '2026-12-15' }

  it('alive today and the day after the last practice', () => {
    expect(displayedStreak(s, '2026-12-15')).toBe(5)
    expect(streakStatus(s, '2026-12-15')).toBe('activeToday')
    expect(displayedStreak(s, '2026-12-16')).toBe(5)
    expect(streakStatus(s, '2026-12-16')).toBe('atRisk')
  })

  it('shows 0 once a whole day was missed', () => {
    expect(displayedStreak(s, '2026-12-17')).toBe(0)
    expect(streakStatus(s, '2026-12-17')).toBe('none')
  })

  it('no practice yet', () => {
    expect(displayedStreak(EMPTY, '2026-12-16')).toBe(0)
    expect(streakStatus(EMPTY, '2026-12-16')).toBe('none')
  })
})

describe('weekCalendar', () => {
  it('marks practised, missed, today and future days', () => {
    const week = weekCalendar('2026-12-16', ['2026-12-10', '2026-12-14'])
    expect(week.map((d) => d.state)).toEqual([
      'practised',
      'missed',
      'today',
      'future',
      'future',
      'future',
      'future',
    ])
    expect(week.filter((d) => d.isToday).map((d) => d.date)).toEqual(['2026-12-16'])
  })

  it('today practised shows as practised', () => {
    const week = weekCalendar('2026-12-16', ['2026-12-16'])
    expect(week[2]).toMatchObject({ isToday: true, state: 'practised' })
  })
})
