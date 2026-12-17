import { parse } from './pitch'
import {
  TIME_SIGNATURES,
  beatsOf,
  dur,
  durationNameRo,
  formatDuration,
  measureFill,
  measureIsComplete,
  parseDuration,
  parseEvents,
  scheduleEvents,
  ticksOf,
  toSeconds,
  type MusicEvent,
} from './rhythm'

const { '4/4': FOUR, '3/4': THREE, '2/4': TWO, '6/8': SIX_EIGHT } = TIME_SIGNATURES

/** Note from shorthand: n('h.'), n('q', 'G4', true) for a tie to the next note. */
const n = (code: string, pitch = 'C4', tieToNext = false): MusicEvent => ({
  kind: 'note',
  pitches: [parse(pitch)],
  duration: parseDuration(code),
  ...(tieToNext ? { tieToNext } : {}),
})
const r = (code: string): MusicEvent => ({ kind: 'rest', duration: parseDuration(code) })

describe('ticksOf', () => {
  it.each([
    ['w', 192],
    ['h', 96],
    ['q', 48],
    ['8', 24],
    ['16', 12],
    ['h.', 144],
    ['q.', 72],
    ['8.', 36],
    ['q..', 84],
    ['16.', 18],
  ])('%s = %d ticks', (code, ticks) => {
    expect(ticksOf(parseDuration(code))).toBe(ticks)
  })

  it('a dotted value equals the value plus its half', () => {
    expect(ticksOf(dur('q', 1))).toBe(ticksOf(dur('q')) + ticksOf(dur('8')))
  })
})

describe('beatsOf', () => {
  it.each([
    ['w', FOUR, 4],
    ['h', FOUR, 2],
    ['q', FOUR, 1],
    ['8', FOUR, 0.5],
    ['h.', THREE, 3],
    ['q.', THREE, 1.5],
    ['8', SIX_EIGHT, 1],
    ['q', SIX_EIGHT, 2],
    ['q.', SIX_EIGHT, 3],
    ['h.', SIX_EIGHT, 6],
  ])('%s in %o = %d beats', (code, ts, beats) => {
    expect(beatsOf(parseDuration(code), ts)).toBe(beats)
  })
})

describe('measures', () => {
  it.each<[string, MusicEvent[], typeof FOUR | typeof THREE | typeof TWO | typeof SIX_EIGHT]>([
    ['4/4: four quarters', [n('q'), n('q'), n('q'), n('q')], FOUR],
    ['4/4: whole note', [n('w')], FOUR],
    ['4/4: dotted half + quarter', [n('h.'), n('q')], FOUR],
    ['4/4: dotted quarter + eighth + half', [n('q.'), n('8'), n('h')], FOUR],
    ['4/4: notes and rests', [n('q'), r('q'), n('8'), n('8'), r('q')], FOUR],
    ['3/4: dotted half', [n('h.')], THREE],
    ['3/4: half + quarter', [n('h'), n('q')], THREE],
    ['3/4: three quarters', [n('q'), r('q'), n('q')], THREE],
    ['2/4: two quarters', [n('q'), n('q')], TWO],
    ['6/8: six eighths', [n('8'), n('8'), n('8'), n('8'), n('8'), n('8')], SIX_EIGHT],
    ['6/8: two dotted quarters', [n('q.'), n('q.')], SIX_EIGHT],
    ['6/8: quarter + eighth, twice', [n('q'), n('8'), n('q'), r('8')], SIX_EIGHT],
    ['6/8: dotted half', [n('h.')], SIX_EIGHT],
  ])('complete — %s', (_label, events, ts) => {
    expect(measureFill(events, ts)).toBe('complete')
    expect(measureIsComplete(events, ts)).toBe(true)
  })

  it('incomplete measures', () => {
    expect(measureFill([n('q'), n('q'), n('q')], FOUR)).toBe('incomplete')
    expect(measureFill([n('h')], THREE)).toBe('incomplete')
    expect(measureFill([n('q'), n('q')], SIX_EIGHT)).toBe('incomplete')
    expect(measureFill([], TWO)).toBe('incomplete')
    expect(measureIsComplete([n('h'), n('q')], FOUR)).toBe(false)
  })

  it('overfull measures', () => {
    expect(measureFill([n('h.'), n('h')], FOUR)).toBe('overfull')
    expect(measureFill([n('w')], THREE)).toBe('overfull')
    expect(measureFill([n('h.'), n('8')], THREE)).toBe('overfull')
    expect(measureFill([n('h.'), n('8')], SIX_EIGHT)).toBe('overfull')
    expect(measureIsComplete([n('h'), n('h'), n('8')], FOUR)).toBe(false)
  })

  it('3/4 and 6/8 hold the same ticks but count different beats', () => {
    expect(measureIsComplete([n('h.')], THREE)).toBe(true)
    expect(measureIsComplete([n('h.')], SIX_EIGHT)).toBe(true)
    expect(beatsOf(dur('h', 1), THREE)).toBe(3)
    expect(beatsOf(dur('h', 1), SIX_EIGHT)).toBe(6)
  })
})

describe('toSeconds', () => {
  it.each([
    ['q', 60, 1],
    ['q', 120, 0.5],
    ['h', 60, 2],
    ['w', 120, 2],
    ['8', 60, 0.5],
    ['q.', 60, 1.5],
    ['h.', 90, 2],
  ])('%s at %d bpm = %d s', (code, bpm, seconds) => {
    expect(toSeconds(parseDuration(code), bpm)).toBeCloseTo(seconds, 10)
  })

  it('accepts a dotted-quarter beat for 6/8', () => {
    expect(toSeconds(dur('q', 1), 60, dur('q', 1))).toBeCloseTo(1, 10)
    expect(toSeconds(dur('8'), 60, dur('q', 1))).toBeCloseTo(1 / 3, 10)
  })

  it.each([0, -60, Number.NaN])('rejects bpm %d', (bpm) => {
    expect(() => toSeconds(dur('q'), bpm)).toThrow(RangeError)
  })
})

describe('scheduleEvents', () => {
  it('gives absolute onset times', () => {
    const s = scheduleEvents([n('q'), n('8'), n('8'), r('q'), n('h.')], 60)
    expect(s.map((e) => e.start)).toEqual([0, 1, 1.5, 2, 3])
    expect(s.map((e) => e.duration)).toEqual([1, 0.5, 0.5, 1, 3])
  })

  it('rests are not attacked', () => {
    const s = scheduleEvents([n('q'), r('q')], 60)
    expect(s[0]).toMatchObject({ attack: true, sounding: 1 })
    expect(s[1]).toMatchObject({ attack: false, sounding: 0 })
  })

  it('merges a tie across the middle of a 4/4 bar into one sound', () => {
    // quarter, half tied to quarter (crosses beat 3), quarter — rhythm "1 2-3-4"
    const events = [n('q', 'E4'), n('q', 'G4', true), n('q', 'G4'), n('q', 'A4')]
    const s = scheduleEvents(events, 60)
    expect(s.map((e) => e.attack)).toEqual([true, true, false, true])
    expect(s[1]).toMatchObject({ start: 1, sounding: 2 })
    expect(s[2]).toMatchObject({ start: 2, sounding: 0 })
  })

  it('merges a chain of ties, including across a bar line', () => {
    const events = [n('h', 'D4', true), n('h', 'D4', true), n('q', 'D4'), r('q')]
    const s = scheduleEvents(events, 120)
    expect(s[0]).toMatchObject({ attack: true, sounding: 2.5 })
    expect(s.slice(1, 3).every((e) => !e.attack)).toBe(true)
    expect(s[3]?.start).toBeCloseTo(2.5, 10)
  })

  it('ignores a tie to a different pitch (re-attacks)', () => {
    const s = scheduleEvents([n('q', 'C4', true), n('q', 'D4')], 60)
    expect(s.map((e) => e.attack)).toEqual([true, true])
  })

  it('ignores a tie into a rest', () => {
    const s = scheduleEvents([n('q', 'C4', true), r('q'), n('q', 'C4')], 60)
    expect(s.map((e) => e.attack)).toEqual([true, false, true])
    expect(s[0]?.sounding).toBe(1)
  })

  it('schedules 6/8 at a dotted-quarter tempo', () => {
    const events = [n('8'), n('8'), n('8'), n('q.')]
    const s = scheduleEvents(events, 60, dur('q', 1))
    expect(s[3]?.start).toBeCloseTo(1, 10)
  })

  it('returns an empty schedule for no events', () => {
    expect(scheduleEvents([], 100)).toEqual([])
  })
})

describe('parse / format duration', () => {
  it.each(['w', 'h', 'q', '8', '16', 'h.', 'q.', 'q..'])('round-trips %s', (code) => {
    expect(formatDuration(parseDuration(code))).toBe(code)
  })

  it.each(['', 'x', '32', 'q...', '.q', 'Q'])('rejects "%s"', (code) => {
    expect(() => parseDuration(code)).toThrow(SyntaxError)
  })
})

describe('Romanian names', () => {
  it.each([
    ['w', 'întreagă'],
    ['h', 'doime'],
    ['q', 'pătrime'],
    ['8', 'optime'],
    ['16', 'șaisprezecime'],
    ['h.', 'doime cu punct'],
    ['q.', 'pătrime cu punct'],
    ['q..', 'pătrime cu două puncte'],
  ])('%s → %s', (code, name) => {
    expect(durationNameRo(parseDuration(code))).toBe(name)
  })

  it('names rests', () => {
    expect(durationNameRo(dur('q'), true)).toBe('pauză de pătrime')
    expect(durationNameRo(dur('h', 1), true)).toBe('pauză de doime cu punct')
  })
})

describe('parseEvents', () => {
  it('parses notes, rests, chords, dots and ties', () => {
    expect(parseEvents('A4:q r:h C4+E4:h.~ C4+E4:8 G3')).toEqual([
      { kind: 'note', pitches: [parse('A4')], duration: dur('q') },
      { kind: 'rest', duration: dur('h') },
      { kind: 'note', pitches: [parse('C4'), parse('E4')], duration: dur('h', 1), tieToNext: true },
      { kind: 'note', pitches: [parse('C4'), parse('E4')], duration: dur('8') },
      { kind: 'note', pitches: [parse('G3')], duration: dur('q') },
    ])
  })

  it('names the bad token', () => {
    expect(() => parseEvents('A4:q H4:q')).toThrow('Invalid event "H4:q"')
    expect(() => parseEvents('A4:3')).toThrow('Invalid event "A4:3"')
    expect(() => parseEvents('r:q~')).toThrow('cannot be tied')
    expect(() => parseEvents('A4:q:q')).toThrow('too many')
    expect(() => parseEvents('   ')).toThrow('No events')
  })
})
