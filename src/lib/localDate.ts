/**
 * Local calendar days as 'YYYY-MM-DD' strings (device time zone).
 *
 * Day arithmetic works on the date parts in UTC, never on milliseconds between
 * local times, so a 23- or 25-hour day at a DST change is still exactly one day.
 */

export type DateKey = string

const KEY = /^(\d{4})-(\d{2})-(\d{2})$/

function pad(n: number, width = 2) {
  return String(n).padStart(width, '0')
}

/** The local calendar day of a moment. */
export function localDateKey(at: Date | number = Date.now()): DateKey {
  const d = typeof at === 'number' ? new Date(at) : at
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function isDateKey(value: unknown): value is DateKey {
  return typeof value === 'string' && KEY.test(value)
}

function toUtcMs(key: DateKey): number {
  const m = KEY.exec(key)
  if (!m) throw new RangeError(`Not a date key: ${key}`)
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function fromUtcMs(ms: number): DateKey {
  const d = new Date(ms)
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

const DAY_MS = 86_400_000

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS)
}

export function addDays(key: DateKey, days: number): DateKey {
  return fromUtcMs(toUtcMs(key) + days * DAY_MS)
}

/** Day of the week, Monday = 0 … Sunday = 6 (Romanian weeks start on Monday). */
export function weekdayMondayFirst(key: DateKey): number {
  return (new Date(toUtcMs(key)).getUTCDay() + 6) % 7
}

/** The seven days (Monday to Sunday) of the week containing `key`. */
export function weekOf(key: DateKey): DateKey[] {
  const monday = addDays(key, -weekdayMondayFirst(key))
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** Day of the month and month index (0–11) of a key. */
export function dateParts(key: DateKey): { year: number; month: number; day: number } {
  const d = new Date(toUtcMs(key))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() }
}

/** Epoch ms of the next local midnight after `at`. */
export function nextLocalMidnight(at: number = Date.now()): number {
  const d = new Date(at)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime()
}
