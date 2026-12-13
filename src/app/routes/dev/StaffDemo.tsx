/**
 * Development-only Staff demo (E4-03), shown on /dev/instruments.
 * Labels are developer-facing English.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { playNote, playSequence, type PlaybackHandle } from '@/audio/engine'
import { Button } from '@/components/ui/Button'
import { Staff, type StaffProps } from '@/components/notation/Staff'
import { Card } from '@/components/ui/Card'
import { Toggle } from '@/components/ui/Toggle'
import { format } from '@/core/pitch'
import { durationNameRo } from '@/core/rhythm'
import {
  C_MAJOR_SCALE,
  EIGHT_MEASURES,
  KEY_OF_D,
  MELODY_WITH_CHORDS,
  RHYTHM_WITH_RESTS,
} from './staffDemos'

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-heading">{title}</h2>
        {note && <p className="text-small text-ink-muted">{note}</p>}
      </div>
      {children}
    </Card>
  )
}

/** Shows how long the last engraving took. */
function Timed(props: StaffProps) {
  const [ms, setMs] = useState<number | null>(null)
  return (
    <>
      <Staff {...props} onRender={(r) => setMs(r.ms)} />
      <p className="text-small text-ink-muted" data-testid="render-ms">
        {ms === null ? 'loading VexFlow…' : `engraved in ${ms.toFixed(1)} ms (target < 50 ms)`}
      </p>
    </>
  )
}

export function StaffDemo() {
  const [labels, setLabels] = useState(true)
  const [current, setCurrent] = useState(0)
  const [tapped, setTapped] = useState('Tap a note…')
  const playback = useRef<PlaybackHandle | null>(null)

  // Stop the melody when leaving the page.
  useEffect(() => () => playback.current?.stop(), [])

  const play = () => {
    playback.current?.stop()
    const handle = playSequence(MELODY_WITH_CHORDS.events, 100, { onEvent: setCurrent })
    playback.current = handle
  }

  return (
    <>
      <Block title="Staff — C major scale with note names">
        <Toggle label="Show note names" checked={labels} onChange={setLabels} />
        <Timed {...C_MAJOR_SCALE} showNoteLabels={labels} />
      </Block>

      <Block
        title="Staff — 4/4 rhythm with rests"
        note="Half, quarter, dotted quarter, eighth and sixteenth notes; rests of each length."
      >
        <Timed {...RHYTHM_WITH_RESTS} />
      </Block>

      <Block
        title="Staff — melody with chord symbols and strum arrows (guitar)"
        note="The E1-07 example. Data is sounding pitch (G3…); guitar is written an octave higher, so the staff shows G4. Play: the highlight follows the sound. Tap a note to hear it."
      >
        <div className="flex gap-2">
          <Button onClick={play}>Play at 100 BPM</Button>
          <Button variant="danger" onClick={() => playback.current?.stop()}>
            Stop
          </Button>
        </div>
        <Timed
          {...MELODY_WITH_CHORDS}
          highlightIndex={current}
          onNoteTap={(i, e) => {
            setCurrent(i)
            if (e.kind === 'note') e.pitches.forEach((p) => void playNote(p, 1))
            setTapped(
              `#${i}: ${e.kind === 'rest' ? 'rest' : e.pitches.map(format).join('+')} (sounding), ${durationNameRo(e.duration, e.kind === 'rest')}`,
            )
          }}
        />
        <p className="text-body font-extrabold" data-testid="staff-tap-result">
          {tapped}
        </p>
      </Block>

      <Block
        title="Staff — key of D"
        note="F♯ and C♯ in the key signature, so no accidentals on F♯4/C♯5; the C natural gets ♮. Tie across the bar line."
      >
        <Timed {...KEY_OF_D} />
      </Block>

      <Block
        title="Staff — 8 measures (timing check)"
        note="3/4, mandolin, eighths, dots and a tie. Check the time on a mid-range phone."
      >
        <Timed {...EIGHT_MEASURES} />
      </Block>
    </>
  )
}
