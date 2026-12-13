/**
 * Development-only metronome demo (E4-05), shown on /dev/instruments.
 * The floating button (bottom right) opens the real panel used in lessons.
 */
import { useEffect, useRef, useState } from 'react'
import { playSequence, type PlaybackHandle } from '@/audio/engine'
import { metronome } from '@/audio/metronome'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { BeatDots } from '@/features/metronome/BeatDots'
import { MetronomePanel } from '@/features/metronome/MetronomePanel'
import { useMetronomeStore } from '@/features/metronome/metronomeStore'
import { seq } from './staffDemos'

const MELODY = seq('C4:q D4:q E4:q F4:q  G4:h G4:h  A4:q A4:q A4:q A4:q  G4:w')

export function MetronomeDemo() {
  const m = useMetronomeStore()
  const playback = useRef<PlaybackHandle | null>(null)
  const [transport, setTransport] = useState<string>('–')

  // Live transport readout, the value the mic module will compare onsets with.
  useEffect(() => {
    const id = setInterval(() => {
      const t = metronome.getTransportTime()
      const zero = metronome.timeOfBeat(0)
      const beat = t === null || zero === null ? null : metronome.beatAt(zero + t)
      setTransport(t === null ? '–' : `${t.toFixed(3)} s · beat ${beat?.toFixed(2) ?? '–'}`)
    }, 100)
    return () => clearInterval(id)
  }, [])

  useEffect(() => () => playback.current?.stop(), [])

  const countInAndPlay = async () => {
    playback.current?.stop()
    const downbeat = await m.countInThen(1)
    if (downbeat === undefined) return
    playback.current = playSequence(MELODY, m.bpm, { startAt: downbeat })
    void playback.current.finished.then(() => useMetronomeStore.getState().stop())
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-heading">Metronome — E4-05</h2>
        <p className="text-small text-ink-muted">
          Floating button bottom-right opens the lesson panel. Wood-block clicks, accent on beat 1,
          40–200 BPM; tempo changes apply on the next beat.
        </p>
      </div>
      <div className="flex items-center justify-between">
        <BeatDots
          beatsPerMeasure={m.beatsPerMeasure}
          current={m.beat}
          accentFirst={m.accentFirst}
          pulseKey={m.beatCount}
        />
        <span className="text-subheading text-primary">
          {m.bpm} BPM · {m.beatsPerMeasure}/4
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void m.toggle()}>{m.running ? 'Stop' : 'Start'}</Button>
        <Button variant="secondary" onClick={() => m.setBpm(m.bpm - 10)}>
          −10
        </Button>
        <Button variant="secondary" onClick={() => m.setBpm(m.bpm + 10)}>
          +10
        </Button>
        <Button variant="secondary" onClick={() => void countInAndPlay()}>
          Count-in + melody
        </Button>
      </div>
      <p className="text-small text-ink-muted" data-testid="transport">
        Transport: {transport}
      </p>
      <MetronomePanel />
    </Card>
  )
}
