/**
 * E10-05/06 — The instrument under the score: mandolin fretboard with the current
 * note (and the next, faint); guitar chord diagram with the next chord small and a
 * warning one beat before a change, or the fretboard when the part has only notes.
 */
import { useState } from 'react'
import { Fretboard } from '@/components/instruments/Fretboard'
import { ChordDiagram } from '@/components/instruments/ChordDiagram'
import { shapeFor } from '@/core/chordShapes'
import type { FrettedInstrumentId } from '@/core/instruments'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { Toggle } from '@/components/ui/Toggle'
import { canToggleView, defaultGuitarView, fretboardView, type GuitarView } from './instrumentView'
import type { ScorePart } from './model'
import { changeComingSoon, chordsAt } from './timeline'

export interface InstrumentPanelProps {
  part: ScorePart
  instrument: FrettedInstrumentId
  /** Score beat; the parent passes a value that changes only when the picture changes. */
  beat: number
  /** Larger drawing for the projector. */
  large?: boolean
}

function ChordBox({ symbol, width, label }: { symbol: string; width: number; label: string }) {
  const shape = shapeFor(symbol)
  return (
    <div className="flex flex-col items-center gap-1" data-testid={`chord-${label}`}>
      <span className="text-small font-extrabold tracking-wide text-ink-muted">{label}</span>
      {shape ? (
        <ChordDiagram shape={shape} width={width} />
      ) : (
        <div
          className="flex items-center justify-center rounded-md border-2 border-dashed border-line px-3 text-center text-small font-bold"
          style={{ width, height: width * 1.2 }}
        >
          {ro.scorePlayer.unknownChord(symbol)}
        </div>
      )}
    </div>
  )
}

export function InstrumentPanel({ part, instrument, beat, large = false }: InstrumentPanelProps) {
  const [view, setView] = useState<GuitarView>(() => defaultGuitarView(part))
  const [names, setNames] = useState(false)
  const showChords =
    instrument === 'guitar' && part.hasChords && (view === 'chords' || !part.hasNotes)

  const toggles = (
    <div className="flex flex-col gap-1">
      {instrument === 'guitar' && canToggleView(part) && (
        <div role="group" aria-label={ro.scorePlayer.viewLabel} className="flex gap-2">
          {(['chords', 'notes'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                'min-h-tap rounded-pill border-2 px-4 text-small font-extrabold',
                view === v ? 'border-primary bg-primary-soft' : 'border-line text-ink-muted',
              )}
            >
              {v === 'chords' ? ro.scorePlayer.chordsView : ro.scorePlayer.notesView}
            </button>
          ))}
        </div>
      )}
      {!showChords && (
        <Toggle label={ro.scorePlayer.noteNames} checked={names} onChange={setNames} />
      )}
    </div>
  )

  if (showChords) {
    const now = chordsAt(part, beat)
    const soon = changeComingSoon(now)
    return (
      <div className="flex flex-col gap-3">
        {toggles}
        <div className="flex items-start justify-center gap-6">
          {now.current && (
            <ChordBox
              symbol={now.current.symbol}
              width={large ? 220 : 150}
              label={ro.scorePlayer.now}
            />
          )}
          {now.next && (
            <ChordBox
              symbol={now.next.symbol}
              width={large ? 130 : 90}
              label={ro.scorePlayer.next}
            />
          )}
        </div>
        <p
          role="status"
          className={cn(
            'text-center text-body font-extrabold text-warning-ink',
            !soon && 'invisible',
          )}
        >
          {ro.scorePlayer.changeSoon}
        </p>
      </div>
    )
  }

  const view2 = fretboardView(part, instrument, beat)
  return (
    <div className="flex flex-col gap-3">
      {toggles}
      <Fretboard
        instrument={instrument}
        fretRange={[0, view2.lastFret + 1]}
        markers={view2.markers}
        showNoteNames={names}
      />
    </div>
  )
}
