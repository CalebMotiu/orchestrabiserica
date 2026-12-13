/**
 * Development-only demo of the instrument components (route /dev/instruments).
 * Excluded from production builds and from the no-hardcoded-strings check;
 * labels are developer-facing English.
 */
import { useState, type ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import { Toggle } from '@/components/ui/Toggle'
import { ChordDiagram, TRANSITION_MS } from '@/components/instruments/ChordDiagram'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { Button } from '@/components/ui/Button'
import { CHORD_SHAPES, shapeFor, soundingPitches } from '@/core/chordShapes'
import { playChord } from '@/audio/engine'
import {
  firstPositionRange,
  getInstrumentConfig,
  type FrettedInstrumentId,
} from '@/core/instruments'
import { format, nameLetter, nameRo, type Pitch } from '@/core/pitch'
import { allPositions, GUITAR_DEMO, MANDOLIN_DEMO } from './fretboardDemos'
import { AudioDemo } from './AudioDemo'
import { MetronomeDemo } from './MetronomeDemo'
import { StaffDemo } from './StaffDemo'

/** Progression for the slide demo: common changes plus barre and base-fret shapes. */
const shapes = (symbols: string[]) =>
  symbols.flatMap((s) => {
    const shape = shapeFor(s)
    return shape ? [shape] : []
  })
const PROGRESSION = shapes(['G', 'C', 'D', 'Em', 'Am', 'F', 'Bm', 'C#m', 'E', 'A7'])
/** Movable barre chords that need a base-fret label. */
const BARRE_EXTRAS = shapes(['C#m', 'G#', 'Bb', 'Ebm'])

function TapDemo({ instrument }: { instrument: FrettedInstrumentId }) {
  const [tap, setTap] = useState<{ string: number; fret: number; pitch: Pitch } | null>(null)
  const markers: FretboardMarker[] = tap
    ? [{ string: tap.string, fret: tap.fret, state: 'target', label: nameRo(tap.pitch) }]
    : []
  return (
    <div className="flex flex-col gap-2">
      <Fretboard
        instrument={instrument}
        fretRange={firstPositionRange(getInstrumentConfig(instrument))}
        markers={markers}
        onPositionTap={(string, fret, pitch) => setTap({ string, fret, pitch })}
        soundOnTap
      />
      <p data-testid={`tap-result-${instrument}`} className="text-body font-extrabold">
        {tap
          ? `string ${tap.string}, fret ${tap.fret} → ${nameRo(tap.pitch)} (${nameLetter(tap.pitch)}) · ${format(tap.pitch)}`
          : 'Tap a position…'}
      </p>
    </div>
  )
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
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

export function Component() {
  // /dev/instruments?phone=1 opens with the 360 px frame on (handy for screenshots).
  const [phone, setPhone] = useState(
    () => new URLSearchParams(window.location.search).get('phone') === '1',
  )
  const [stringNames, setStringNames] = useState(true)
  const [noteNames, setNoteNames] = useState(false)
  const [animate, setAnimate] = useState(true)
  const [chordIndex, setChordIndex] = useState(0)
  const common = { showStringNames: stringNames, showNoteNames: noteNames }
  const current = PROGRESSION[chordIndex % PROGRESSION.length]

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 pb-12">
      <header>
        <h1 className="text-title">/dev/instruments</h1>
        <p className="text-small text-ink-muted">E4-01 — Fretboard component demo</p>
        <p className="text-small text-ink-muted">E4-02 — Tapping and chord diagrams</p>
        <p className="text-small text-ink-muted">E4-03 — Staff (VexFlow)</p>
        <p className="text-small text-ink-muted">E4-04 — Audio engine (Tone.js)</p>
        <p className="text-small text-ink-muted">E4-05 — Metronome and count-in</p>
      </header>

      <Card className="flex flex-col gap-1 p-4">
        <Toggle label="Simulate 360 px phone" checked={phone} onChange={setPhone} />
        <Toggle label="Show string names" checked={stringNames} onChange={setStringNames} />
        <Toggle
          label="Show note names (instead of finger numbers)"
          checked={noteNames}
          onChange={setNoteNames}
        />
      </Card>

      <div
        data-testid="demo-frame"
        className={
          phone
            ? 'mx-auto flex w-[360px] flex-col gap-4 outline-2 outline-dashed outline-line-strong'
            : 'flex flex-col gap-4'
        }
      >
        <Section
          title="Mandolin — 4 double courses, 12 frets"
          note="Mi open ○, Sol muted ×, fingers 1–4, target Mi on Re (halo), next Fa♯ (dashed), wrong at fret 4, correct at Sol fret 9."
        >
          <Fretboard {...MANDOLIN_DEMO} {...common} />
        </Section>

        <Section
          title="Guitar — 6 strings, 12 frets"
          note="Building Am: low Mi muted ×, La open ○, fingers 1–2, target La on Sol, wrong at fret 3, open high Mi played correctly."
        >
          <Fretboard {...GUITAR_DEMO} {...common} />
        </Section>

        <Section
          title="Mandolin — first position [0, 6], all positions"
          note="Fret 6 completes each string up to the next open string: Sol♯ on Re, Re♯ on La. Turn on note names to check."
        >
          <Fretboard
            instrument="mandolin"
            fretRange={firstPositionRange(getInstrumentConfig('mandolin'))}
            markers={allPositions(4, 6)}
            {...common}
          />
        </Section>

        <Section title="Guitar — first position [0, 5], all positions">
          <Fretboard
            instrument="guitar"
            fretRange={[0, 5]}
            markers={allPositions(6, 5)}
            {...common}
          />
        </Section>

        <Section
          title="Guitar — fifth position [5, 9]"
          note="No nut, no open column; fret 0 markers are hidden."
        >
          <Fretboard
            instrument="guitar"
            fretRange={[5, 9]}
            markers={[
              { string: 0, fret: 5, finger: 1, state: 'neutral' },
              { string: 1, fret: 7, finger: 3, state: 'target', label: 'Mi' },
              { string: 2, fret: 7, finger: 4, state: 'correct' },
              { string: 3, fret: 6, state: 'wrong' },
              { string: 4, fret: 0, finger: 1, state: 'neutral' },
            ]}
            {...common}
          />
        </Section>

        <Section
          title="Mandolin — full neck [0, 17]"
          note="Below 21 px per fret the board scrolls inside its card instead of overflowing the page."
        >
          <Fretboard instrument="mandolin" fretRange={[0, 17]} {...common} />
        </Section>

        <Section
          title="Tap — mandolin, first position [0, 6]"
          note="Every target is at least 40 × 40 px. Press shows a halo; the tapped note becomes the target and plays (E4-04)."
        >
          <TapDemo instrument="mandolin" />
        </Section>

        <Section title="Tap — guitar, first position [0, 5]">
          <TapDemo instrument="guitar" />
        </Section>

        <Section
          title="Chord change — dots slide"
          note={`Each finger slides to its new place in ${TRANSITION_MS} ms. Turn animation off to compare.`}
        >
          <Toggle label="Animate chord changes" checked={animate} onChange={setAnimate} />
          <div className="flex items-center gap-4">
            {current && <ChordDiagram shape={current} animate={animate} width={180} />}
            <div className="flex flex-col gap-2">
              <Button
                onClick={() => {
                  const next = PROGRESSION[(chordIndex + 1) % PROGRESSION.length]
                  if (next) void playChord(soundingPitches(next))
                  setChordIndex((i) => i + 1)
                }}
              >
                Next chord (plays it)
              </Button>
              <p className="text-small text-ink-muted">
                {PROGRESSION.map((s) => s.symbol).join(' → ')}
              </p>
            </div>
          </div>
        </Section>

        <Section
          title={`All curriculum chords (${CHORD_SHAPES.length})`}
          note="Every hand-written shape from src/core/chordShapes.ts."
        >
          <div className="flex flex-wrap gap-3" data-testid="all-chords">
            {CHORD_SHAPES.map((s) => (
              <div key={`${s.symbol}-${s.variant}`} className="flex flex-col items-center">
                <ChordDiagram shape={s} width={110} />
                <span className="text-caption text-ink-muted uppercase">{s.variant}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Movable barre shapes" note="Base fret label replaces the nut.">
          <div className="flex flex-wrap gap-3">
            {BARRE_EXTRAS.map((s) => (
              <ChordDiagram key={s.symbol} shape={s} width={110} />
            ))}
          </div>
        </Section>

        <AudioDemo />
        <MetronomeDemo />

        <StaffDemo />
      </div>
    </main>
  )
}
