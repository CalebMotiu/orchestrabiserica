/**
 * E4-05 — App-wide metronome state (Zustand), driving the shared metronome.
 *
 * Lessons, mic exercises and the score player all read and change the same
 * tempo, so the floating panel shows what is really playing. The store follows
 * the metronome's beat events (already delayed to when the beat is heard).
 */
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { metronome as sharedMetronome, type Metronome } from '@/audio/metronome'
import { BPM_DEFAULT, clampBpm } from '@/audio/tempo'

export interface MetronomeState {
  bpm: number
  beatsPerMeasure: number
  accentFirst: boolean
  /** "Metronom" toggle: click on every beat (off = only the count-in clicks). */
  clicksOn: boolean
  /** "Numărătoare înainte": one measure counted in when starting. */
  countInOn: boolean
  running: boolean
  /** 0-based beat in the measure being heard, or null when stopped. */
  beat: number | null
  /** Beats heard since start, to restart beat animations even in 1-beat loops. */
  beatCount: number
  /** Count-in number being heard (4, 3, 2, 1) or null. */
  countIn: number | null
  panelOpen: boolean

  start(): Promise<void>
  stop(): void
  toggle(): Promise<void>
  /**
   * Counts in `measures` (default 1) and keeps the beat going; resolves with the
   * audio-clock time of the downbeat, so an exercise can start exactly on it.
   */
  countInThen(measures?: number): Promise<number | undefined>
  setBpm(bpm: number): void
  setBeatsPerMeasure(beats: number): void
  setAccentFirst(accent: boolean): void
  setClicksOn(on: boolean): void
  setCountInOn(on: boolean): void
  /** Sets several settings at once (a lesson's tempo and meter). */
  configure(
    settings: Partial<Pick<MetronomeState, 'bpm' | 'beatsPerMeasure' | 'accentFirst'>>,
  ): void
  openPanel(): void
  closePanel(): void
}

export type MetronomeStore = UseBoundStore<StoreApi<MetronomeState>>

export function createMetronomeStore(metronome: Metronome): MetronomeStore {
  const store = create<MetronomeState>()((set, get) => {
    const begin = (countInMeasures: number) => {
      const { bpm, beatsPerMeasure, accentFirst, clicksOn } = get()
      set({ running: true, beat: null, countIn: null, beatCount: 0 })
      return metronome
        .start({
          bpm,
          beatsPerMeasure,
          accentFirst,
          countInMeasures,
          clicks: clicksOn ? 'always' : 'countIn',
        })
        .then((started) => {
          if (!started) set({ running: false })
          return started?.downbeat
        })
    }
    return {
      bpm: BPM_DEFAULT,
      beatsPerMeasure: 4,
      accentFirst: true,
      clicksOn: true,
      countInOn: false,
      running: false,
      beat: null,
      beatCount: 0,
      countIn: null,
      panelOpen: false,

      async start() {
        await begin(get().countInOn ? 1 : 0)
      },
      stop() {
        metronome.stop()
        set({ running: false, beat: null, countIn: null })
      },
      async toggle() {
        if (get().running) get().stop()
        else await get().start()
      },
      countInThen(measures = 1) {
        return begin(measures)
      },
      setBpm(bpm) {
        const value = clampBpm(bpm)
        metronome.setBpm(value)
        set({ bpm: value })
      },
      setBeatsPerMeasure(beats) {
        metronome.setBeatsPerMeasure(beats)
        set({ beatsPerMeasure: metronome.settings().beatsPerMeasure })
      },
      setAccentFirst(accent) {
        metronome.setAccentFirst(accent)
        set({ accentFirst: accent })
      },
      setClicksOn(on) {
        metronome.setClicks(on ? 'always' : 'countIn')
        set({ clicksOn: on })
      },
      setCountInOn(on) {
        set({ countInOn: on })
      },
      configure(settings) {
        if (settings.bpm !== undefined) get().setBpm(settings.bpm)
        if (settings.beatsPerMeasure !== undefined)
          get().setBeatsPerMeasure(settings.beatsPerMeasure)
        if (settings.accentFirst !== undefined) get().setAccentFirst(settings.accentFirst)
      },
      openPanel: () => set({ panelOpen: true }),
      closePanel: () => set({ panelOpen: false }),
    }
  })

  metronome.subscribe((event) => {
    if (event.type === 'beat') {
      store.setState((s) => ({
        beat: event.inMeasure,
        countIn: event.countIn,
        beatCount: s.beatCount + 1,
      }))
    } else if (event.type === 'stop') {
      store.setState({ running: false, beat: null, countIn: null })
    }
  })
  return store
}

/** The store of the shared metronome. */
export const useMetronomeStore = createMetronomeStore(sharedMetronome)
