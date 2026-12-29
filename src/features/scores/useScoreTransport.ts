import { useEffect, useRef, useState } from 'react'
import { getAudioContext, playTimeline } from '@/audio/engine'
import { metronome } from '@/audio/metronome'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import type { ScoreModel } from './model'
import {
  createScoreTransport,
  type ScoreTransport,
  type TransportDeps,
  type TransportState,
} from './transport'

/** The real clock and sound: the shared metronome and the audio engine. */
export function realTransportDeps(): TransportDeps {
  return {
    metronome: {
      configure: (settings) => useMetronomeStore.getState().configure(settings),
      setClicksOn: (on) => useMetronomeStore.getState().setClicksOn(on),
      countInThen: (measures) => useMetronomeStore.getState().countInThen(measures),
      stop: () => useMetronomeStore.getState().stop(),
    },
    // What is heard now = audio time minus the output latency (Bluetooth headphones).
    heardBeat: () => {
      const ctx = getAudioContext()
      return ctx ? metronome.beatAt(ctx.currentTime - metronome.outputLatency()) : null
    },
    playTimeline,
    setInterval: (fn, ms) => globalThis.setInterval(fn, ms),
    clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
  }
}

/** One transport per open score; it stops when the screen closes. */
export function useScoreTransport(score: ScoreModel) {
  const [transport] = useState<ScoreTransport>(() =>
    createScoreTransport(score, realTransportDeps(), (part) =>
      part.instrument === 'mandolin' ? 'mandolinSampled' : 'guitarSampled',
    ),
  )
  const [state, setState] = useState<TransportState>(() => transport.getState())
  useEffect(() => {
    const off = transport.subscribe(setState)
    return () => {
      off()
      transport.dispose()
    }
  }, [transport])
  return { transport, state }
}

/** Calls `onFrame(beat)` every animation frame with the current score beat. */
export function useBeatLoop(transport: ScoreTransport, onFrame: (beat: number) => void) {
  const callback = useRef(onFrame)
  useEffect(() => {
    callback.current = onFrame
  })
  useEffect(() => {
    let id = 0
    const tick = () => {
      callback.current(transport.getBeat())
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [transport])
}
