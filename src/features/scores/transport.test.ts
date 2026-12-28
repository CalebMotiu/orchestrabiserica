import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SequenceOptions, TimelineItem } from '@/audio/engine'
import { parseScore } from './parse'
import { audibleParts, createScoreTransport, type TransportDeps } from './transport'

const xml = readFileSync(join(process.cwd(), 'public/scores/01-domnul-e-bun.musicxml'), 'utf8')
const score = parseScore(xml) // guitar + mandolin, 4/4, 60 bpm, 24 measures

function setup() {
  let metronomeBeat: number | null = null
  const calls: { items: readonly TimelineItem[]; options: SequenceOptions }[] = []
  const stops = vi.fn()
  const metronome = {
    configure: vi.fn(),
    setClicksOn: vi.fn(),
    countInThen: vi.fn((measures: number) => {
      metronomeBeat = measures > 0 ? -measures * 4 : 0
      return Promise.resolve(12.5)
    }),
    stop: vi.fn(() => {
      metronomeBeat = null
    }),
  }
  const deps: TransportDeps = {
    metronome,
    heardBeat: () => metronomeBeat,
    playTimeline: (items, options) => {
      calls.push({ items, options })
      return { stop: stops, finished: Promise.resolve() }
    },
    setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
    clearInterval: (id) => globalThis.clearInterval(id as number),
  }
  const transport = createScoreTransport(score, deps, (p) =>
    p.instrument === 'guitar' ? 'guitar' : 'mandolin',
  )
  return {
    transport,
    metronome,
    calls,
    stops,
    heard: (beat: number | null) => (metronomeBeat = beat),
  }
}

describe('score transport (E10-04, E10-09)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('counts in one measure, then every part starts on the same downbeat', async () => {
    const { transport, metronome, calls } = setup()
    await transport.play()
    expect(metronome.configure).toHaveBeenCalledWith({ bpm: 60, beatsPerMeasure: 4 })
    expect(metronome.countInThen).toHaveBeenCalledWith(1)
    expect(transport.getState().status).toBe('counting')
    // Both parts scheduled against the downbeat that the metronome reported.
    expect(calls).toHaveLength(2)
    expect(calls.map((c) => c.options.startAt)).toEqual([12.5, 12.5])
    expect(calls.map((c) => c.options.voice).sort()).toEqual(['guitar', 'mandolin'])
    transport.dispose()
  })

  it('the position follows the metronome, stays at the start during the count-in', async () => {
    const { transport, heard } = setup()
    await transport.play()
    heard(-2)
    expect(transport.getBeat()).toBe(0)
    heard(6.5)
    expect(transport.getBeat()).toBe(6.5)
    vi.advanceTimersByTime(60)
    expect(transport.getState().status).toBe('playing')
    transport.dispose()
  })

  it('pauses where it is and resumes from there, with a count-in', async () => {
    const { transport, metronome, heard, calls } = setup()
    await transport.play()
    heard(9)
    transport.pause()
    expect(transport.getState()).toMatchObject({ status: 'paused', beat: 9 })
    expect(metronome.stop).toHaveBeenCalled()
    calls.length = 0
    await transport.play()
    // The first note scheduled is at or after beat 9 (starts counted from there).
    expect(calls[0]?.items[0]?.start).toBeGreaterThanOrEqual(0)
    expect(transport.getState().beat).toBe(9)
    transport.dispose()
  })

  it('tempo 50 % halves the metronome tempo; a change while playing restarts in place without a count-in', async () => {
    const { transport, metronome, heard } = setup()
    transport.setPercent(50)
    expect(transport.getState().bpm).toBe(40) // 30 would be below the metronome minimum
    await transport.play()
    heard(4)
    transport.setPercent(100)
    await Promise.resolve()
    expect(metronome.countInThen).toHaveBeenLastCalledWith(0)
    expect(metronome.configure).toHaveBeenLastCalledWith({ bpm: 60, beatsPerMeasure: 4 })
    expect(transport.getState().beat).toBe(4)
    transport.dispose()
  })

  it('jumps to a measure, stopped or playing', async () => {
    const { transport, metronome } = setup()
    transport.seekMeasure(5)
    expect(transport.getState().beat).toBe(20)
    await transport.play()
    expect(metronome.countInThen).toHaveBeenCalledWith(1)
    transport.seekMeasure(2)
    await Promise.resolve()
    expect(metronome.countInThen).toHaveBeenLastCalledWith(0)
    expect(transport.getState().beat).toBe(8)
    transport.dispose()
  })

  it('mute and solo choose which parts sound', async () => {
    const { transport, calls } = setup()
    const [guitar, mandolin] = score.parts
    expect(audibleParts(score.parts, [], null)).toHaveLength(2)
    expect(audibleParts(score.parts, [guitar!.id], null)).toEqual([mandolin])
    expect(audibleParts(score.parts, [], mandolin!.id)).toEqual([mandolin])
    transport.toggleMute(guitar!.id)
    await transport.play()
    expect(calls).toHaveLength(1)
    expect(calls[0]?.options.voice).toBe('mandolin')
    transport.dispose()
  })

  it('metronome off silences the steady clicks but the count-in still clicks', async () => {
    const { transport, metronome } = setup()
    transport.setMetronomeOn(false)
    await transport.play()
    expect(metronome.setClicksOn).toHaveBeenLastCalledWith(false)
    expect(metronome.countInThen).toHaveBeenCalledWith(1)
    transport.dispose()
  })

  it('stops itself at the end and starts over from the top on the next play', async () => {
    const { transport, heard, stops } = setup()
    transport.setCountInOn(false)
    await transport.play()
    heard(999)
    vi.advanceTimersByTime(60)
    expect(transport.getState().status).toBe('ended')
    expect(stops).toHaveBeenCalled()
    await transport.play()
    expect(transport.getState().beat).toBe(0)
    transport.dispose()
  })

  it('restart goes back to the start and stops', async () => {
    const { transport, heard } = setup()
    await transport.play()
    heard(10)
    transport.restart()
    expect(transport.getState()).toMatchObject({ status: 'idle', beat: 0 })
  })

  it('a late audio start cannot resurrect a run that was paused meanwhile', async () => {
    const { transport, calls } = setup()
    const started = transport.play()
    transport.pause()
    await started
    expect(calls).toHaveLength(0)
  })

  it('plays only the chosen measures: starts there, stops at the end of the range, restarts there', async () => {
    const { transport, heard, calls, stops } = setup()
    transport.setCountInOn(false)
    transport.setRange(2, 3) // measures 3 and 4: beats 8–16
    expect(transport.getState()).toMatchObject({ beat: 8, from: 2, to: 3 })
    await transport.play()
    expect(calls[0]?.items[0]?.start).toBe(0)
    // 60 bpm = 1 s per beat; nothing after beat 16 is scheduled.
    expect(Math.max(...(calls[0]?.items ?? []).map((i) => i.start))).toBeLessThan(8)
    heard(8)
    vi.advanceTimersByTime(60)
    expect(transport.getState().status).toBe('ended')
    expect(stops).toHaveBeenCalled()
    await transport.play()
    expect(transport.getState().beat).toBe(8)
    transport.restart()
    expect(transport.getState().beat).toBe(8)
    transport.dispose()
  })
})
