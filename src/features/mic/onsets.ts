/**
 * E7-04 — Onset detection: when a note starts (a pluck, a strum, a tremolo
 * stroke), for rhythm, rests and timing.
 *
 * Spectral flux: how much the (log-compressed) spectrum grew since the last
 * hop, summed over the bins. A pluck makes it jump, even on a note that is
 * still ringing. A hop is an onset when its flux is a local peak above an
 * adaptive threshold (the median of the recent flux, times a factor, plus a
 * floor), the sound is above the noise gate, and the last onset is at least
 * MIN_INTERVAL ago.
 *
 * Peaks are confirmed one hop later; the time reported is corrected for that
 * and for the window, so it is close to when the string was plucked (the rest
 * is device latency, measured by the calibration in Settings).
 */
import { createSpectrumAnalyser, median, rms } from './dsp/fft'

/** Flux history for the adaptive threshold, in hops (~190 ms). */
export const THRESHOLD_HOPS = 18
/** Threshold = median × FACTOR + FLOOR. */
export const THRESHOLD_FACTOR = 1.6
export const THRESHOLD_FLOOR = 0.08
/** Two onsets closer than this are one (20 strokes/s is beyond any tremolo). */
export const MIN_INTERVAL = 0.05
/** Samples analysed per hop: the newest part of the frame, short for sharp attacks. */
export const ONSET_FFT_SIZE = 1024
/**
 * After an onset the threshold also stays above MASK_RATIO × its flux, fading
 * with MASK_DECAY seconds: the tail of one attack is not a second onset.
 */
export const MASK_RATIO = 0.6
export const MASK_DECAY = 0.06
/** Log compression of magnitudes: log(1 + C·|X|). */
const COMPRESSION = 100
/** Bins used: about 50 Hz … 8 kHz. */
const MIN_HZ = 50
const MAX_HZ = 8000
/**
 * Seconds from the pluck to the end of the frame whose flux peaks, measured on
 * synthetic plucks (onsets.test.ts); subtracted from the reported time.
 */
export const DETECTION_DELAY = 0.008

export interface OnsetDetector {
  /**
   * One hop: the frame (newest sample last), its newest hop (for the gate) and
   * the audio time after its last sample. Returns the onset time, or null.
   */
  process(samples: Float32Array, hop: Float32Array, time: number): number | null
  reset(): void
}

export interface OnsetOptions {
  sampleRate: number
  gate?: () => number
  /** Debug view (E7-08): every hop's flux and threshold. */
  onFlux?: (time: number, flux: number, threshold: number) => void
}

export function createOnsetDetector(options: OnsetOptions): OnsetDetector {
  const { sampleRate, gate = () => 0, onFlux } = options
  const fftSize = ONSET_FFT_SIZE
  const fft = createSpectrumAnalyser(fftSize)
  const binHz = sampleRate / fftSize
  const lo = Math.max(1, Math.floor(MIN_HZ / binHz))
  const hi = Math.min(fftSize / 2, Math.ceil(MAX_HZ / binHz))
  const previous = new Float32Array(hi + 1)
  let hasPrevious = false
  const history: number[] = []
  /** The last two hops: [flux, time, gate open]. */
  let before = { flux: 0, time: -Infinity, open: false }
  let last = { flux: 0, time: -Infinity, open: false }
  let lastOnset = -Infinity
  let lastOnsetFlux = 0

  return {
    process(samples, hop, time) {
      const magnitudes = fft.magnitudes(samples.subarray(samples.length - fftSize))
      let flux = 0
      for (let k = lo; k <= hi; k++) {
        const v = Math.log1p(COMPRESSION * (magnitudes[k] ?? 0))
        const d = v - (previous[k] ?? 0)
        if (d > 0 && hasPrevious) flux += d
        previous[k] = v
      }
      hasPrevious = true
      flux /= hi - lo + 1
      const current = { flux, time, open: rms(hop) >= gate() }

      // Is the previous hop a peak above the threshold?
      const mask = MASK_RATIO * lastOnsetFlux * Math.exp(-(last.time - lastOnset) / MASK_DECAY)
      const threshold = Math.max(
        (history.length ? median(history) : 0) * THRESHOLD_FACTOR + THRESHOLD_FLOOR,
        mask,
      )
      onFlux?.(last.time - DETECTION_DELAY, last.flux, threshold)
      let onset: number | null = null
      const peak = last.flux > before.flux && last.flux >= current.flux
      // The gate looks at the peak hop or the next (the attack may straddle them).
      if (peak && last.flux > threshold && (last.open || current.open)) {
        const t = last.time - DETECTION_DELAY
        if (t - lastOnset >= MIN_INTERVAL) {
          lastOnset = t
          lastOnsetFlux = last.flux
          onset = t
        }
      }
      history.push(flux)
      if (history.length > THRESHOLD_HOPS) history.shift()
      before = last
      last = current
      return onset
    },
    reset() {
      hasPrevious = false
      history.length = 0
      before = { flux: 0, time: -Infinity, open: false }
      last = { flux: 0, time: -Infinity, open: false }
      lastOnset = -Infinity
      lastOnsetFlux = 0
    },
  }
}
