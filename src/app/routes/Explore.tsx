import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { playChord } from '@/audio/engine'
import { ChordDiagram } from '@/components/instruments/ChordDiagram'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { Staff } from '@/components/notation/Staff'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ChevronRightIcon } from '@/components/ui/icons'
import { isActiveInstrument } from '@/content/instruments'
import { soundingPitches } from '@/core/chordShapes'
import { getInstrumentConfig, stringLabelRo, type FrettedInstrumentId } from '@/core/instruments'
import { nameRo, type Pitch } from '@/core/pitch'
import { dur, type MusicEvent } from '@/core/rhythm'
import {
  chordOnFretboard,
  displayLetter,
  needsVariantLabel,
  PICKER_GROUPS,
  PICKER_SHAPES,
} from '@/features/explore/explore'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { Component as NotFound } from './NotFound'

const FRETTED: readonly FrettedInstrumentId[] = ['mandolin', 'guitar', 'mandola', 'bass']
const isFretted = (id: string | undefined): id is FrettedInstrumentId =>
  FRETTED.some((f) => f === id)

/** E4-06 — /explore/:instrument: free play on the full fretboard (and chords on guitar). */
export function Component() {
  const { instrument } = useParams()
  if (!isFretted(instrument) || !isActiveInstrument(instrument)) return <NotFound />
  return <Explore key={instrument} instrumentId={instrument} />
}

interface TappedNote {
  string: number
  fret: number
  pitch: Pitch
}

function Explore({ instrumentId }: { instrumentId: FrettedInstrumentId }) {
  const instrument = getInstrumentConfig(instrumentId)
  const [note, setNote] = useState<TappedNote | null>(null)
  const [chordId, setChordId] = useState<string | null>(null)
  const chord = PICKER_SHAPES.find((c) => c.id === chordId)?.shape
  const onBoard = chord ? chordOnFretboard(chord) : undefined

  const markers: FretboardMarker[] =
    onBoard?.markers ??
    (note
      ? [{ string: note.string, fret: note.fret, state: 'target', label: nameRo(note.pitch) }]
      : [])

  const strum = (id: string) => {
    const shape = PICKER_SHAPES.find((c) => c.id === id)?.shape
    if (shape) void playChord(soundingPitches(shape))
  }

  const noteEvents: MusicEvent[] = note
    ? [{ kind: 'note', pitches: [note.pitch], duration: dur('w') }]
    : []

  return (
    <div className="flex flex-col gap-4 pb-6">
      <Link
        to={`/instrument/${instrumentId}`}
        className="-ml-2 flex min-h-tap w-fit items-center gap-1 rounded-pill px-2 text-body font-bold text-primary"
      >
        <ChevronRightIcon size={20} className="rotate-180" />
        {ro.explore.back}
      </Link>
      <header>
        <h1 className="text-title">{ro.explore.title[instrumentId]}</h1>
        <p className="text-body text-ink-muted">{ro.explore.hint}</p>
      </header>

      <Fretboard
        instrument={instrument}
        fretRange={[0, 12]}
        markers={markers}
        openMuted={onBoard?.openMuted}
        soundOnTap
        onPositionTap={(string, fret, pitch) => {
          setChordId(null)
          setNote({ string, fret, pitch })
        }}
      />

      <Card className="flex min-h-32 items-center gap-4 p-4" aria-live="polite">
        {note ? (
          <>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 className="text-small font-extrabold text-ink-muted uppercase">
                {ro.explore.noteHeading}
              </h2>
              <p className="text-title" data-testid="explore-note">
                {nameRo(note.pitch)}
              </p>
              <p className="text-body">{ro.explore.letterName(displayLetter(note.pitch))}</p>
              <p className="text-small text-ink-muted">
                {ro.fretboard.position(stringLabelRo(note.string, instrument), note.fret)}
              </p>
            </div>
            <div className="w-[150px] shrink-0">
              <Staff events={noteEvents} instrument={instrument} width={150} />
            </div>
          </>
        ) : (
          <p className="text-body text-ink-muted">{ro.explore.pickNote}</p>
        )}
      </Card>

      {instrumentId === 'guitar' && (
        <Card className="flex flex-col gap-3 p-4">
          <div>
            <h2 className="text-heading">{ro.explore.chordsHeading}</h2>
            <p className="text-small text-ink-muted">{ro.explore.chordsHint}</p>
          </div>
          {PICKER_GROUPS.map((group) => (
            <div key={group.quality} className="flex flex-col gap-2">
              <h3 className="text-small font-extrabold text-ink-muted uppercase">
                {ro.explore.chordGroups[group.quality]}
              </h3>
              <div
                role="group"
                aria-label={ro.explore.chordGroups[group.quality]}
                className="flex flex-wrap gap-2"
              >
                {group.shapes.map(({ id, shape }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={chordId === id}
                    onClick={() => {
                      setChordId(id)
                      setNote(null)
                      strum(id)
                    }}
                    className={cn(
                      'min-h-tap min-w-tap rounded-lg border-2 px-3 text-body font-extrabold',
                      chordId === id
                        ? 'border-guitar bg-guitar text-on-color'
                        : 'border-line bg-surface-raised text-ink',
                    )}
                  >
                    {ro.explore.chordChip(
                      shape.symbol,
                      needsVariantLabel(shape) ? ro.explore.variants[shape.variant] : '',
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {chord && chordId && (
            <div className="flex items-center justify-center gap-6">
              <ChordDiagram shape={chord} width={140} />
              <Button variant="secondary" onClick={() => strum(chordId)}>
                {ro.explore.strumAgain}
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
