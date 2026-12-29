import type { Pitch } from '@/core/pitch'

/** 'F#4' style name, for tests and debugging. */
export const formatPitch = (p: Pitch): string =>
  `${p.step}${p.alter > 0 ? '#' : p.alter < 0 ? 'b' : ''}${p.octave}`
