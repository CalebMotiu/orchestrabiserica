import {
  midiToHz,
  mixInto,
  noise,
  pluckTrain,
  rng,
  SAMPLE_RATE,
  type TrainNote,
} from '@/test/audioSynth'
import { detectOnsets, scoreOnsets as score } from '@/test/onsetScore'
import { fromDb } from './dsp/fft'

/** A melody of `count` notes at `bpm`, `perBeat` notes per beat, random notes G3–E6 (some repeated). */
function melody(bpm: number, count: number, perBeat: number, seed: number): TrainNote[] {
  const random = rng(seed)
  let midi = 64
  return Array.from({ length: count }, (_, i) => {
    // A third of the notes repeat the one before (re-plucking a ringing string).
    if (random() > 0.33) midi = 55 + Math.floor(random() * 34)
    return { at: 0.3 + (i * 60) / bpm / perBeat, hz: midiToHz(midi), amp: 0.25 + 0.3 * random() }
  })
}

const TEMPOS = [60, 80, 100, 120, 140, 160]

describe('onset detection (E7-04)', () => {
  it.each(TEMPOS)('finds at least 95 percent of plucks at %i BPM, under 3 percent false', (bpm) => {
    let hits = 0
    let falses = 0
    let total = 0
    for (const seed of [1, 2, 3]) {
      const notes = melody(bpm, 24, 1, seed * 100 + bpm)
      const end = (notes.at(-1)?.at ?? 0) + 1
      const found = detectOnsets(pluckTrain(notes, end, { seed }))
      const s = score(
        notes.map((n) => n.at),
        found,
      )
      hits += s.hits
      falses += s.falseRate * notes.length
      total += notes.length
    }
    expect(hits / total).toBeGreaterThanOrEqual(0.95)
    expect(falses / total).toBeLessThan(0.03)
  })

  it.each([60, 90, 120])('finds eighth notes at %i BPM', (bpm) => {
    const notes = melody(bpm, 32, 2, bpm)
    const found = detectOnsets(pluckTrain(notes, (notes.at(-1)?.at ?? 0) + 1))
    const s = score(
      notes.map((n) => n.at),
      found,
    )
    expect(s.recall).toBeGreaterThanOrEqual(0.95)
    expect(s.falseRate).toBeLessThan(0.03)
  })

  it('reports times close to the pluck (mean error under 10 ms)', () => {
    const notes = melody(100, 24, 1, 9)
    const found = detectOnsets(pluckTrain(notes, (notes.at(-1)?.at ?? 0) + 1))
    const s = score(
      notes.map((n) => n.at),
      found,
    )
    expect(Math.abs(s.meanError)).toBeLessThan(0.01)
  })

  it('works with quiet room noise', () => {
    const notes = melody(120, 24, 1, 5)
    const end = (notes.at(-1)?.at ?? 0) + 1
    const signal = pluckTrain(notes, end)
    mixInto(signal, noise(end, fromDb(-55)), 0)
    const s = score(
      notes.map((n) => n.at),
      detectOnsets(signal),
    )
    expect(s.recall).toBeGreaterThanOrEqual(0.95)
    expect(s.falseRate).toBeLessThan(0.03)
  })

  it('finds nothing in noise below the gate', () => {
    expect(detectOnsets(noise(2, fromDb(-60)), fromDb(-45))).toEqual([])
  })

  it('finds nothing in a steady tone', () => {
    const signal = new Float32Array(SAMPLE_RATE * 2)
    for (let i = 0; i < signal.length; i++)
      signal[i] = 0.3 * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE)
    // At most the start of the tone.
    expect(detectOnsets(signal).length).toBeLessThanOrEqual(1)
  })
})
