/**
 * E7 — Everything the mic exercises need from one frame, computed once:
 * level and gate, pitch (E7-02), onset (E7-04) and, when asked, chroma (E7-06).
 */
import { createSpectrumAnalyser, rms } from './dsp/fft'
import { createChromaExtractor } from './chroma'
import type { MicFrame } from './frames'
import { createOnsetDetector } from './onsets'
import { createPitchTracker, type PitchReading } from './pitch'

export interface MicAnalysis {
  /** Audio-clock time of the frame (after its newest sample). */
  time: number
  /** Level of the newest hop. */
  rms: number
  gateOpen: boolean
  pitch: PitchReading
  /** Audio-clock time of an onset found at this hop, or null. */
  onset: number | null
  /** 12 pitch-class energies (C … B), normalised; null unless asked for. */
  chroma: Float32Array | null
}

export interface MicAnalyzerOptions {
  sampleRate: number
  gate: () => number
  chroma?: boolean
  onFlux?: (time: number, flux: number, threshold: number) => void
}

export interface MicAnalyzer {
  process(frame: Pick<MicFrame, 'samples' | 'hop' | 'time'>): MicAnalysis
  reset(): void
}

export function createMicAnalyzer(options: MicAnalyzerOptions): MicAnalyzer {
  const { sampleRate, gate } = options
  const pitch = createPitchTracker({ sampleRate, gate })
  const onsets = createOnsetDetector({ sampleRate, gate, onFlux: options.onFlux })
  const fft = options.chroma ? createSpectrumAnalyser(4096) : null
  const chroma = options.chroma ? createChromaExtractor(sampleRate, 4096) : null
  /** Chroma needs a longer window than a frame: the last 4096 samples. */
  const long = options.chroma ? new Float32Array(4096) : null
  return {
    process(frame) {
      const level = rms(frame.hop)
      const reading = pitch.process(frame.samples, frame.time)
      const onset = onsets.process(frame.samples, frame.hop, frame.time)
      let vector: Float32Array | null = null
      if (fft && chroma && long) {
        long.copyWithin(0, frame.hop.length)
        long.set(frame.hop, long.length - frame.hop.length)
        vector = reading.gateOpen ? chroma.extract(fft.magnitudes(long)) : null
      }
      return {
        time: frame.time,
        rms: level,
        gateOpen: reading.gateOpen,
        pitch: reading,
        onset,
        chroma: vector,
      }
    },
    reset() {
      pitch.reset()
      onsets.reset()
      long?.fill(0)
    },
  }
}
