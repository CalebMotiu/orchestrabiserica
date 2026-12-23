/**
 * E7-02 — Pitch detection: which note is being played, frame by frame.
 *
 * pitchy (McLeod pitch method) on each 2048-sample frame; a reading counts only
 * when the sound is above the noise gate (E7-08) and clear enough (clarity);
 * the output is the median of the last 5 frames, which removes the odd octave
 * slip at a pluck's attack.
 */
import { PitchDetector } from 'pitchy'
import { fromFrequency, type Pitch } from '@/core/pitch'
import { median, rms } from './dsp/fft'
import { FRAME_SIZE } from './frames'

/** Below this clarity (0–1) a frame has no clear pitch. */
export const MIN_CLARITY = 0.9
/** Frames in the median. */
export const SMOOTHING_FRAMES = 5
/** Of the last SMOOTHING_FRAMES, at least this many must have a pitch. */
export const MIN_VALID_FRAMES = 3
/** Lowest and highest pitch heard: below guitar low E (82 Hz), above mandolin E6 (1319 Hz). */
export const PITCH_RANGE_HZ = [60, 1600] as const

export interface PitchReading {
  /** Audio-clock time of the frame. */
  time: number
  /** Smoothed frequency, or null (silence, noise, no clear pitch). */
  hz: number | null
  /** Nearest note (sounding pitch, sharps) and how far from it, in cents. */
  note: Pitch | null
  /** MIDI number of `note`. */
  midi: number | null
  cents: number | null
  /** Clarity of this frame (0–1). */
  clarity: number
  /** Level of this frame (RMS). */
  rms: number
  /** True when the level is above the gate. */
  gateOpen: boolean
}

export interface PitchTracker {
  process(samples: Float32Array, time: number): PitchReading
  reset(): void
}

export interface PitchTrackerOptions {
  sampleRate: number
  /** Current gate (RMS); read on every frame so the sensitivity applies live. */
  gate?: () => number
  minClarity?: number
  frameSize?: number
}

const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440)
const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function createPitchTracker(options: PitchTrackerOptions): PitchTracker {
  const { sampleRate, gate = () => 0, minClarity = MIN_CLARITY, frameSize = FRAME_SIZE } = options
  const detector = PitchDetector.forFloat32Array(frameSize)
  // pitchy's own volume gate is off: ours is RMS-based and set by the settings.
  detector.minVolumeDecibels = -1000
  /** Raw MIDI (fractional) of the last frames, null where there was no pitch. */
  const history: (number | null)[] = []

  return {
    process(samples, time) {
      const level = rms(samples)
      const gateOpen = level >= gate()
      let clarity = 0
      let raw: number | null = null
      if (gateOpen) {
        const [hz, c] = detector.findPitch(samples, sampleRate)
        clarity = Number.isFinite(c) ? c : 0
        if (clarity >= minClarity && hz >= PITCH_RANGE_HZ[0] && hz <= PITCH_RANGE_HZ[1]) {
          raw = hzToMidi(hz)
        }
      }
      history.push(raw)
      if (history.length > SMOOTHING_FRAMES) history.shift()
      const valid = history.filter((m): m is number => m !== null)
      // Silence ends the note right away; a pitch needs most of the window.
      if (raw === null || valid.length < MIN_VALID_FRAMES) {
        return {
          time,
          hz: null,
          note: null,
          midi: null,
          cents: null,
          clarity,
          rms: level,
          gateOpen,
        }
      }
      const hz = midiToHz(median(valid))
      const { pitch, cents } = fromFrequency(hz)
      return {
        time,
        hz,
        note: pitch,
        midi: Math.round(median(valid)),
        cents,
        clarity,
        rms: level,
        gateOpen,
      }
    },
    reset() {
      history.length = 0
    },
  }
}
