import { format } from '@/core/pitch'
import { chunks, midiToHz, mixInto, noise, pluck, SAMPLE_RATE, sine } from '@/test/audioSynth'
import { fromDb } from './dsp/fft'
import { createFrameAssembler, HOP_SIZE } from './frames'
import { createPitchTracker, type PitchReading } from './pitch'

/** Runs a signal through frames and the tracker; returns every reading. */
function track(signal: Float32Array, gate = 0): PitchReading[] {
  const tracker = createPitchTracker({ sampleRate: SAMPLE_RATE, gate: () => gate })
  const readings: PitchReading[] = []
  const asm = createFrameAssembler(SAMPLE_RATE, (f) =>
    readings.push(tracker.process(f.samples, f.time)),
  )
  let t = 0
  for (const chunk of chunks(signal, HOP_SIZE)) {
    t += HOP_SIZE / SAMPLE_RATE
    asm.push(chunk, t)
  }
  return readings
}

/** Cents between a reading and the true frequency, from the frames after the attack. */
function settledCents(readings: PitchReading[], hz: number): number[] {
  return readings
    .slice(8, 30)
    .filter((r) => r.hz !== null)
    .map((r) => 1200 * Math.log2((r.hz as number) / hz))
}

// G3 (55) … E6 (88): the mandolin's range, and most of the guitar's.
const MIDI_RANGE = Array.from({ length: 88 - 55 + 1 }, (_, i) => 55 + i)

describe('pitch detection (E7-02)', () => {
  it.each(MIDI_RANGE)('sine at MIDI %i is within ±10 cents', (midi) => {
    const hz = midiToHz(midi)
    const cents = settledCents(track(sine(hz, 0.4)), hz)
    expect(cents.length).toBeGreaterThan(10)
    for (const c of cents) expect(Math.abs(c)).toBeLessThan(10)
  })

  it.each(MIDI_RANGE)('plucked string (Karplus-Strong) at MIDI %i is within ±10 cents', (midi) => {
    const hz = midiToHz(midi)
    const readings = track(pluck(hz, 0.5, { seed: midi }))
    const cents = settledCents(readings, hz)
    expect(cents.length).toBeGreaterThan(10)
    for (const c of cents) expect(Math.abs(c)).toBeLessThan(10)
    // The note name is right too (no octave errors once settled).
    const named = readings.slice(8, 30).filter((r) => r.midi !== null)
    for (const r of named) expect(r.midi).toBe(midi)
  })

  it('reads the guitar low E (E2) too', () => {
    const hz = midiToHz(40)
    const readings = track(pluck(hz, 0.6, { seed: 2 }))
    const settled = readings.slice(10, 40).filter((r) => r.note)
    expect(settled.length).toBeGreaterThan(20)
    for (const r of settled) expect(format(r.note!)).toBe('E2')
  })

  it('gives the note, its MIDI number and the offset in cents', () => {
    // A4 + 20 cents.
    const r = track(sine(440 * 2 ** (20 / 1200), 0.3)).at(-1)!
    expect(format(r.note!)).toBe('A4')
    expect(r.midi).toBe(69)
    expect(r.cents).toBeCloseTo(20, 0)
  })

  it('is silent below the noise gate', () => {
    const quiet = sine(440, 0.3, fromDb(-55))
    const gate = fromDb(-45)
    const readings = track(quiet, gate)
    expect(readings.every((r) => r.hz === null && !r.gateOpen)).toBe(true)
    // Same tone, louder than the gate.
    expect(track(sine(440, 0.3, 0.3), gate).at(-1)?.hz).toBeCloseTo(440, 0)
  })

  it('finds no pitch in noise', () => {
    const readings = track(noise(0.5, 0.05))
    expect(readings.filter((r) => r.hz !== null).length).toBe(0)
  })

  it('keeps the pitch with some room noise', () => {
    const hz = midiToHz(64)
    const signal = pluck(hz, 0.5, { seed: 4 })
    mixInto(signal, noise(0.5, 0.005), 0)
    const cents = settledCents(track(signal), hz)
    expect(cents.length).toBeGreaterThan(10)
    for (const c of cents) expect(Math.abs(c)).toBeLessThan(10)
  })

  it('ends the note as soon as the sound stops', () => {
    const signal = new Float32Array(SAMPLE_RATE * 0.6)
    mixInto(signal, sine(440, 0.3), 0)
    const readings = track(signal)
    const lastPitched = readings.findLastIndex((r) => r.hz !== null)
    const endFrame = Math.ceil((0.3 * SAMPLE_RATE) / HOP_SIZE)
    // Gone within the frame length (2048 samples = 4 hops) after the end.
    expect(lastPitched).toBeLessThanOrEqual(endFrame + 4)
  })
})
