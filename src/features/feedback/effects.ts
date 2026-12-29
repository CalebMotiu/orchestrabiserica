/**
 * E11-04 — sound and light vibration after an answer.
 *
 * The sounds are the sampled grand piano, never a synth beep: a bright rising
 * C-major arpeggio when right, one soft low note when wrong (never harsh).
 * Both can be switched off in Settings; vibration only exists on phones that have it.
 */
import { playChord, playNote } from '@/audio/engine'
import { parse } from '@/core/pitch'
import { useSettingsStore } from '@/features/progress/settingsStore'

export type FeedbackKind = 'success' | 'error'

/** Vibration patterns in ms: one tap when right, two soft taps when wrong. */
export const HAPTIC_PATTERNS: Record<FeedbackKind, number | number[]> = {
  success: 18,
  error: [28, 50, 28],
}

export interface FeedbackDeps {
  sounds: boolean
  haptics: boolean
  chord(kind: FeedbackKind): Promise<void>
  vibrate(pattern: number | number[]): void
}

const SUCCESS_CHORD = ['C5', 'E5', 'G5'].map(parse)
const ERROR_NOTE = parse('E3')

const defaultDeps = (): FeedbackDeps => {
  const { feedbackSounds, haptics } = useSettingsStore.getState()
  return {
    sounds: feedbackSounds,
    haptics,
    chord: (kind) =>
      kind === 'success'
        ? playChord(SUCCESS_CHORD, { voice: 'piano', spreadMs: 70, duration: 0.7 })
        : playNote(ERROR_NOTE, 0.6, { voice: 'piano' }),
    vibrate: (pattern) => {
      if (typeof navigator.vibrate === 'function') navigator.vibrate(pattern)
    },
  }
}

/** Plays the chime and the vibration for an answer. Never throws: feedback is a nicety. */
export function giveFeedback(kind: FeedbackKind, deps: FeedbackDeps = defaultDeps()): void {
  try {
    if (deps.sounds) void deps.chord(kind).catch(() => undefined)
    if (deps.haptics) deps.vibrate(HAPTIC_PATTERNS[kind])
  } catch {
    // Silent: a missing audio device must not break a lesson.
  }
}
