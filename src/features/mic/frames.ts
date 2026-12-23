/**
 * E7-01 — Turns the mic's small chunks (the audio worklet posts a few hundred
 * samples at a time) into overlapping analysis frames: FRAME_SIZE samples,
 * a new one every HOP_SIZE samples, each stamped with the audio-clock time of
 * its last sample. Pure: tests feed it synthetic chunks.
 */

/** Samples per analysis frame (pitch, chroma). */
export const FRAME_SIZE = 2048
/** Samples between frames: ~11 ms at 44.1–48 kHz, fine enough for onsets. */
export const HOP_SIZE = 512

export interface MicFrame {
  /** The last FRAME_SIZE samples, oldest first. Reused: copy to keep. */
  samples: Float32Array
  /** The newest HOP_SIZE samples (a view into `samples`). */
  hop: Float32Array
  sampleRate: number
  /** Audio-clock time (s) just after the last sample was captured. */
  time: number
}

export interface FrameAssembler {
  /**
   * Adds captured samples ending at audio-clock time `endTime`; calls `onFrame`
   * for every hop completed.
   */
  push(chunk: ArrayLike<number>, endTime: number): void
  reset(): void
}

export function createFrameAssembler(
  sampleRate: number,
  onFrame: (frame: MicFrame) => void,
  frameSize = FRAME_SIZE,
  hopSize = HOP_SIZE,
): FrameAssembler {
  const samples = new Float32Array(frameSize)
  const hop = samples.subarray(frameSize - hopSize)
  /** Samples gathered towards the next hop. */
  const pending = new Float32Array(hopSize)
  let filled = 0
  return {
    push(chunk, endTime) {
      const n = chunk.length
      for (let i = 0; i < n; i++) {
        pending[filled++] = chunk[i] as number
        if (filled === hopSize) {
          samples.copyWithin(0, hopSize)
          samples.set(pending, frameSize - hopSize)
          filled = 0
          // Time just after sample i of this chunk.
          const time = endTime - (n - 1 - i) / sampleRate
          onFrame({ samples, hop, sampleRate, time })
        }
      }
    },
    reset() {
      samples.fill(0)
      filled = 0
    },
  }
}
