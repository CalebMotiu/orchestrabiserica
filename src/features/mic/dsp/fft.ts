/**
 * E7 — A small radix-2 FFT for the mic analysis (onsets, chroma). One FFT per
 * hop is shared by every detector, so it is computed once, here, without
 * allocations after setup.
 */

/** Hann window of length n. */
export function hann(n: number): Float32Array {
  const w = new Float32Array(n)
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))
  return w
}

export interface SpectrumAnalyser {
  readonly size: number
  /**
   * Magnitudes of bins 0 … size/2 of the windowed frame. The returned array is
   * reused by the next call: copy it to keep it.
   */
  magnitudes(frame: ArrayLike<number>): Float32Array
}

/** FFT magnitudes for frames of `size` samples (a power of two), Hann-windowed. */
export function createSpectrumAnalyser(size: number): SpectrumAnalyser {
  if (size < 2 || (size & (size - 1)) !== 0) throw new RangeError(`FFT size ${size} is not 2^n`)
  const window = hann(size)
  const re = new Float64Array(size)
  const im = new Float64Array(size)
  const out = new Float32Array(size / 2 + 1)
  const bits = Math.log2(size)
  const reverse = new Uint32Array(size)
  for (let i = 0; i < size; i++) {
    let r = 0
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b)
    reverse[i] = r
  }
  const cos = new Float64Array(size / 2)
  const sin = new Float64Array(size / 2)
  for (let i = 0; i < size / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / size)
    sin[i] = -Math.sin((2 * Math.PI * i) / size)
  }

  return {
    size,
    magnitudes(frame) {
      if (frame.length !== size)
        throw new RangeError(`frame has ${frame.length} samples, not ${size}`)
      for (let i = 0; i < size; i++) {
        const j = reverse[i] as number
        re[j] = (frame[i] as number) * (window[i] as number)
        im[j] = 0
      }
      for (let len = 2; len <= size; len <<= 1) {
        const half = len >> 1
        const step = size / len
        for (let start = 0; start < size; start += len) {
          for (let k = 0; k < half; k++) {
            const wr = cos[k * step] as number
            const wi = sin[k * step] as number
            const a = start + k
            const b = a + half
            const br = re[b] as number
            const bi = im[b] as number
            const tr = br * wr - bi * wi
            const ti = br * wi + bi * wr
            re[b] = (re[a] as number) - tr
            im[b] = (im[a] as number) - ti
            re[a] = (re[a] as number) + tr
            im[a] = (im[a] as number) + ti
          }
        }
      }
      for (let i = 0; i < out.length; i++) {
        out[i] = Math.hypot(re[i] as number, im[i] as number)
      }
      return out
    },
  }
}

/** Root mean square of a frame. */
export function rms(frame: ArrayLike<number>): number {
  let sum = 0
  for (let i = 0; i < frame.length; i++) {
    const v = frame[i] as number
    sum += v * v
  }
  return frame.length ? Math.sqrt(sum / frame.length) : 0
}

/** Linear amplitude → dBFS (−∞ for silence). */
export const toDb = (amplitude: number) => (amplitude > 0 ? 20 * Math.log10(amplitude) : -Infinity)

/** dBFS → linear amplitude. */
export const fromDb = (db: number) => 10 ** (db / 20)

/** Median of a list (NaN when empty). */
export function median(values: readonly number[]): number {
  if (values.length === 0) return NaN
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2
}
