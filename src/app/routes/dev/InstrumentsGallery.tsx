/**
 * Development-only demo of the instrument components (route /dev/instruments).
 * Excluded from production builds and from the no-hardcoded-strings check;
 * labels are developer-facing English.
 */
import { useState, type ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import { Toggle } from '@/components/ui/Toggle'
import { Fretboard } from '@/components/instruments/Fretboard'
import { allPositions, GUITAR_DEMO, MANDOLIN_DEMO } from './fretboardDemos'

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
  const [phone, setPhone] = useState(false)
  const [stringNames, setStringNames] = useState(true)
  const [noteNames, setNoteNames] = useState(false)
  const common = { showStringNames: stringNames, showNoteNames: noteNames }

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4 pb-12">
      <header>
        <h1 className="text-title">/dev/instruments</h1>
        <p className="text-small text-ink-muted">E4-01 — Fretboard component demo</p>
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
          title="Mandolin — first position [0, 5], all positions"
          note="Turn on note names to check every note."
        >
          <Fretboard
            instrument="mandolin"
            fretRange={[0, 5]}
            markers={allPositions(4, 5)}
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
      </div>
    </main>
  )
}
