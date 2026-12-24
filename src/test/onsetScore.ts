/** E7-04 test helpers: run the onset detector on a signal and score it against the truth. */
import { fromDb } from '@/features/mic/dsp/fft'
import { createFrameAssembler, HOP_SIZE } from '@/features/mic/frames'
import { createOnsetDetector } from '@/features/mic/onsets'
import { chunks, SAMPLE_RATE } from './audioSynth'

/** Onset times found in a signal. */
export function detectOnsets(signal: Float32Array, gate = fromDb(-50)): number[] {
  const detector = createOnsetDetector({ sampleRate: SAMPLE_RATE, gate: () => gate })
  const found: number[] = []
  const asm = createFrameAssembler(SAMPLE_RATE, (f) => {
    const t = detector.process(f.samples, f.hop, f.time)
    if (t !== null) found.push(t)
  })
  let t = 0
  for (const chunk of chunks(signal, HOP_SIZE)) {
    t += HOP_SIZE / SAMPLE_RATE
    asm.push(chunk, t)
  }
  return found
}

/** Matches detections to true onsets within ± tolerance. */
export function scoreOnsets(truth: readonly number[], found: readonly number[], tolerance = 0.05) {
  const used = new Set<number>()
  const errors: number[] = []
  for (const t of truth) {
    let best = -1
    for (let i = 0; i < found.length; i++) {
      if (used.has(i)) continue
      const e = Math.abs((found[i] as number) - t)
      if (e <= tolerance && (best === -1 || e < Math.abs((found[best] as number) - t))) best = i
    }
    if (best >= 0) {
      used.add(best)
      errors.push((found[best] as number) - t)
    }
  }
  return {
    hits: errors.length,
    recall: errors.length / truth.length,
    falseRate: (found.length - used.size) / truth.length,
    meanError: errors.reduce((a, b) => a + b, 0) / Math.max(1, errors.length),
  }
}
