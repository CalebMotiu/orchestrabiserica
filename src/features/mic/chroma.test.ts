import { parseChordSymbol } from '@/core/chords'
import { CHORD_SHAPES, shapeFor, soundingPitches } from '@/core/chordShapes'
import { toFrequency } from '@/core/pitch'
import { chunks, mixInto, noise, rng, SAMPLE_RATE, strum } from '@/test/audioSynth'
import { createMicAnalyzer } from './analysis'
import {
  averageChroma,
  chordTemplate,
  confusionsOf,
  cosine,
  matchChord,
  STRUM_WINDOW,
} from './chroma'
import { fromDb } from './dsp/fft'
import { createFrameAssembler, HOP_SIZE } from './frames'

/** Chroma of a strum: frames in the first 300 ms after its onset, averaged. */
export function strumChroma(signal: Float32Array, start = 0.1): Float32Array | null {
  const analyzer = createMicAnalyzer({
    sampleRate: SAMPLE_RATE,
    gate: () => fromDb(-50),
    chroma: true,
  })
  const vectors: (Float32Array | null)[] = []
  let onset: number | null = null
  const asm = createFrameAssembler(SAMPLE_RATE, (f) => {
    const a = analyzer.process(f)
    if (onset === null && a.onset !== null && a.onset >= start - 0.05) onset = a.onset
    if (onset !== null && a.time > onset + 0.03 && a.time <= onset + STRUM_WINDOW) {
      vectors.push(a.chroma)
    }
  })
  let t = 0
  for (const chunk of chunks(signal, HOP_SIZE)) {
    t += HOP_SIZE / SAMPLE_RATE
    asm.push(chunk, t)
  }
  return averageChroma(vectors)
}

/** A strummed chord shape with human variation: spread, loudness, a little detuning, room noise. */
function strummed(symbol: string, seed: number): Float32Array {
  const random = rng(seed)
  const shape = shapeFor(symbol)
  if (!shape) throw new Error(`no shape for ${symbol}`)
  const freqs = soundingPitches(shape).map(
    (p) => toFrequency(p) * 2 ** (((random() - 0.5) * 12) / 1200),
  )
  const signal = new Float32Array(SAMPLE_RATE * 0.8)
  mixInto(
    signal,
    strum(freqs, 0.7, { spreadMs: 8 + random() * 35, seed, amp: 0.15 + random() * 0.15 }),
    0.1 * SAMPLE_RATE,
  )
  mixInto(signal, noise(0.8, fromDb(-58), seed), 0)
  return signal
}

const CURRICULUM = [...new Set(CHORD_SHAPES.map((s) => s.symbol))]
const TRIES = 20

describe('chord detection (E7-06)', () => {
  it('templates: chord tones and their overtones, unit length', () => {
    const c = chordTemplate(parseChordSymbol('C'))
    expect(Math.hypot(...c)).toBeCloseTo(1)
    // C E G strongest; C♯ nothing.
    expect(c[0]).toBeGreaterThan(0.4)
    expect(c[1]).toBe(0)
  })

  it('confusions: same root other quality, relative chord, neighbours', () => {
    const symbols = confusionsOf(parseChordSymbol('G')).map(
      (c) =>
        `${c.root.step}${c.root.alter === 1 ? '#' : c.root.alter === -1 ? 'b' : ''}${c.quality}`,
    )
    expect(symbols).toEqual(expect.arrayContaining(['Gmin', 'G7', 'Emin', 'Cmaj', 'Dmaj', 'D7']))
  })

  it.each(CURRICULUM)('recognises %s at least 85 percent of the time', (symbol) => {
    const expected = parseChordSymbol(symbol)
    let ok = 0
    for (let i = 0; i < TRIES; i++) {
      const chroma = strumChroma(strummed(symbol, 1000 + i * 7 + symbol.length))
      if (chroma && matchChord(chroma, expected).matches) ok++
    }
    expect(ok / TRIES).toBeGreaterThanOrEqual(0.85)
  })

  it.each([
    ['G', 'Em'],
    ['Em', 'G'],
    ['C', 'Am'],
    ['Am', 'C'],
  ])('tells %s from %s', (played, expected) => {
    let confused = 0
    for (let i = 0; i < TRIES; i++) {
      const chroma = strumChroma(strummed(played, 500 + i))
      if (chroma && matchChord(chroma, parseChordSymbol(expected)).matches) confused++
    }
    expect(confused / TRIES).toBeLessThanOrEqual(0.1)
  })

  it('names the chord it heard instead', () => {
    const chroma = strumChroma(strummed('G', 42))
    const result = matchChord(chroma!, parseChordSymbol('Em'))
    expect(result.matches).toBe(false)
    expect(result.symbol).toBe('G')
  })

  it('a single note is not a chord', () => {
    const signal = new Float32Array(SAMPLE_RATE * 0.8)
    mixInto(signal, strum([196], 0.7), 0.1 * SAMPLE_RATE)
    const chroma = strumChroma(signal)
    expect(chroma && matchChord(chroma, parseChordSymbol('G')).matches).toBe(false)
  })

  it('cosine similarity', () => {
    expect(cosine([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])).toBe(
      1,
    )
    expect(cosine(new Float32Array(12), new Float32Array(12))).toBe(0)
  })
})
