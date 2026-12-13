import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useMetronomeStore, type MetronomeState } from './metronomeStore'

export interface UseMetronomeOptions {
  bpm?: number
  beatsPerMeasure?: number
  accentFirst?: boolean
}

/**
 * E4-05 — The shared metronome from a screen. Options set the screen's tempo
 * and meter when it opens (a lesson at 60 BPM in 3/4); the child can still
 * change them from the floating panel.
 */
export function useMetronome(options: UseMetronomeOptions = {}): MetronomeState {
  const { bpm, beatsPerMeasure, accentFirst } = options
  const configure = useMetronomeStore((s) => s.configure)
  useEffect(() => {
    configure({ bpm, beatsPerMeasure, accentFirst })
  }, [configure, bpm, beatsPerMeasure, accentFirst])
  return useMetronomeStore(useShallow((s) => s))
}
