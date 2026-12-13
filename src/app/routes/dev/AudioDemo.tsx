/**
 * Development-only audio demo (E4-04), shown on /dev/instruments.
 * Labels are developer-facing English. Test this one on real phones.
 */
import { useRef, useState } from 'react'
import {
  getMasterVolume,
  isAudioSupported,
  playChord,
  playNote,
  playSequence,
  setMasterVolume,
  type PlaybackHandle,
  type VoiceId,
} from '@/audio/engine'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Slider } from '@/components/ui/Slider'
import { soundingPitches, shapeFor } from '@/core/chordShapes'
import { parse } from '@/core/pitch'
import { seq } from './staffDemos'

/** 16 eighths, up and down a C major scale: the "no glitches" check. */
const SCALE_16 = seq(
  'C4:8 D4:8 E4:8 F4:8 G4:8 A4:8 B4:8 C5:8 C5:8 B4:8 A4:8 G4:8 F4:8 E4:8 D4:8 C4:8',
)
/** Mandolin open strings G D A E as a chord. */
const MANDOLIN_OPEN = ['G3', 'D4', 'A4', 'E5'].map(parse)

export function AudioDemo() {
  const [voice, setVoice] = useState<VoiceId>('piano')
  const [volume, setVolume] = useState(getMasterVolume())
  const [bpm, setBpm] = useState(120)
  const [current, setCurrent] = useState<number | null>(null)
  const playback = useRef<PlaybackHandle | null>(null)

  const chord = () => {
    const g = shapeFor('G')
    return voice !== 'mandolin' && g ? soundingPitches(g) : MANDOLIN_OPEN
  }

  const stop = () => {
    playback.current?.stop()
    playback.current = null
    setCurrent(null)
  }

  const playScale = () => {
    stop()
    const handle = playSequence(SCALE_16, bpm, { voice, onEvent: setCurrent })
    playback.current = handle
    void handle.finished.then(() => {
      if (playback.current === handle) {
        playback.current = null
        setCurrent(null)
      }
    })
  }

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-heading">Audio — Tone.js engine</h2>
        <p className="text-small text-ink-muted">
          {isAudioSupported()
            ? 'Default sound: warm grand piano (Salamander, CC-BY 3.0). The first tap anywhere unlocks audio and loads the samples. On iOS, sound also plays with the silent switch on (iOS 17+).'
            : 'This browser has no Web Audio.'}
        </p>
      </div>

      <div className="flex gap-2">
        {(['piano', 'mandolin', 'guitar'] as const).map((v) => (
          <Button
            key={v}
            variant={voice === v ? 'primary' : 'secondary'}
            onClick={() => setVoice(v)}
          >
            {v}
          </Button>
        ))}
      </div>

      <Slider
        label="Master volume"
        value={Math.round(volume * 100)}
        min={0}
        max={100}
        valueText={`${Math.round(volume * 100)}%`}
        onChange={(v) => {
          setVolume(v / 100)
          setMasterVolume(v / 100)
        }}
      />

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void playNote(parse('A4'), 1.5, { voice })}>
          Note A4 (440 Hz)
        </Button>
        <Button
          variant="secondary"
          onClick={() => void playNote(parse(voice === 'guitar' ? 'E2' : 'G3'), 2, { voice })}
        >
          Lowest string
        </Button>
        <Button
          variant="secondary"
          onClick={() => void playChord(chord(), { voice, strum: 'down' })}
        >
          Chord ↓
        </Button>
        <Button variant="secondary" onClick={() => void playChord(chord(), { voice, strum: 'up' })}>
          Chord ↑
        </Button>
      </div>

      <Slider
        label="Tempo"
        value={bpm}
        min={40}
        max={200}
        valueText={`${bpm} BPM`}
        onChange={setBpm}
      />
      <div className="flex items-center gap-2">
        <Button onClick={playScale}>Play 16-note scale</Button>
        <Button variant="danger" onClick={stop}>
          Stop
        </Button>
        <span className="text-body font-extrabold" data-testid="audio-current">
          {current === null ? '—' : `note ${current + 1} / 16`}
        </span>
      </div>
      <p className="text-small text-ink-muted">
        Listen for even timing, no clicks and no missing notes; Stop should cut it within a moment.
      </p>
    </Card>
  )
}
