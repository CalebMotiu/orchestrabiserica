/**
 * E7-03 — Mic exercise "play the notes" (docs/design/05 Exercițiu la
 * microfon): the melody on a staff, the fretboard under it showing where the
 * current note is played (and the next one, dashed), count-in and metronome at
 * the lesson tempo (the kid can lower it), live green / red marks. Practice
 * mode plays without the metronome and waits for the right note.
 */
import { useMemo, useRef, useState } from 'react'
import { Fretboard, type FretboardMarker } from '@/components/instruments/Fretboard'
import { Staff } from '@/components/notation/Staff'
import { Toggle } from '@/components/ui/Toggle'
import {
  firstPositionRange,
  getInstrumentConfig,
  preferredPosition,
  stringNameRo,
} from '@/core/instruments'
import { fromMidi, nameRo } from '@/core/pitch'
import { MicExerciseShell } from '@/features/mic/exercise/MicExerciseShell'
import { useMicRun } from '@/features/mic/exercise/useMicRun'
import {
  createNoteSegmenter,
  judgeNotes,
  noteSlots,
  practiceResult,
  practiceStep,
  startPractice,
  type MicNotesResult,
  type PlayedNote,
  type PracticeState,
} from '@/features/mic/micNotesModel'
import { useMicAnalysis } from '@/features/mic/useMic'
import { ro } from '@/i18n/ro'
import type { StepProps } from '../player/steps'
import type { StepOf } from '../schema'
import { isFretted } from './explainModel'
import { pickingArrows } from './picking'

type MicNotesData = StepOf<'micNotes'>

const noteName = (midi: number) => nameRo(fromMidi(midi))

export function MicNotesStep({ step, instrument, outcome, onComplete }: StepProps<MicNotesData>) {
  const { events, timeSig, bpm } = step
  const slots = useMemo(() => noteSlots(events, timeSig), [events, timeSig])
  const notes = useMemo(() => slots.filter((s) => s.kind === 'note'), [slots])
  const config = isFretted(instrument) ? getInstrumentConfig(instrument) : undefined

  const [practice, setPractice] = useState(false)
  const [practicing, setPracticing] = useState<PracticeState | null>(null)
  /** Played notes, times in beats (metronome mode). */
  const [played, setPlayed] = useState<PlayedNote[]>([])
  const [heard, setHeard] = useState<number | null>(null)
  const [completed, setCompleted] = useState(false)
  const live = useRef({
    played: [] as PlayedNote[],
    practicing: null as PracticeState | null,
    done: false,
  })
  const segmenter = useRef(createNoteSegmenter())

  const complete = (result: Parameters<StepProps['onComplete']>[0]) => {
    if (live.current.done) return
    live.current.done = true
    setCompleted(true)
    onComplete(result)
  }

  // Metronome mode ends once the last note's window has closed.
  const run = useMicRun({
    bpm,
    beatsPerMeasure: timeSig.beats,
    onTick: (now) => {
      const r = judgeNotes(slots, live.current.played, now)
      if (!r.done) return
      run.finish()
      complete({
        correct: r.stars >= 1,
        stars: r.stars,
        accuracy: r.noteAccuracy,
        score: (r.noteAccuracy + r.timingAccuracy) / 2,
        message: [
          ro.micNotes.summary(r.noteAccuracy, r.timingAccuracy),
          r.restErrors.length ? ro.micNotes.restErrors(r.restErrors.length) : '',
        ]
          .filter(Boolean)
          .join(' '),
      })
    },
  })

  useMicAnalysis(
    (a) => {
      const note = segmenter.current.push({ time: a.time, midi: a.pitch.midi, onset: a.onset })
      if (!note) return
      setHeard(note.midi)
      const state = live.current.practicing
      if (state) {
        const next = practiceStep(state, slots, note.midi)
        live.current.practicing = next
        setPracticing(next)
        if (next.done) {
          const r = practiceResult(next)
          complete({
            correct: r.stars >= 1,
            stars: r.stars,
            accuracy: r.noteAccuracy,
            score: r.noteAccuracy,
            message: ro.micNotes.practiceSummary(r.noteAccuracy),
          })
        }
        return
      }
      const beat = run.beatOf(note.time)
      if (beat === null) return
      live.current.played = [...live.current.played, { time: beat, midi: note.midi }]
      setPlayed(live.current.played)
    },
    { enabled: (run.phase === 'running' || practicing !== null) && !completed },
  )

  const start = () => {
    segmenter.current.reset()
    live.current.played = []
    setPlayed([])
    setHeard(null)
    if (practice) {
      live.current.practicing = startPractice(slots)
      setPracticing(live.current.practicing)
    } else {
      void run.start()
    }
  }
  const stopAll = () => {
    live.current.practicing = null
    setPracticing(null)
    run.stop()
  }

  const judged: MicNotesResult | null =
    run.phase === 'running' || run.phase === 'done'
      ? judgeNotes(slots, played, run.now ?? -Infinity)
      : null

  // Marks and the current note.
  const marks = new Map<number, 'correct' | 'wrong'>()
  let current: number | undefined
  if (practicing) {
    practicing.firstTry.forEach((right, i) => {
      const slot = notes[i]
      if (slot && right !== null && i < practicing.position) {
        marks.set(slot.index, right ? 'correct' : 'wrong')
      }
    })
    current = notes[practicing.position]?.index
  } else if (judged) {
    for (const n of judged.notes) {
      if (n.mark === 'correct') marks.set(n.index, 'correct')
      else if (n.mark) marks.set(n.index, 'wrong')
    }
    current = judged.notes.find((n) => n.mark === null)?.index
  } else {
    current = notes[0]?.index
  }
  const currentPos = notes.findIndex((n) => n.index === current)
  const staffMarks = events.map((_, i) => marks.get(i) ?? null)

  // The board: played notes (green / red), the current one and the next.
  const markers: FretboardMarker[] = []
  if (config) {
    const place = (midi: number | undefined) => {
      const pitch = midi === undefined ? undefined : fromMidi(midi)
      const pos = pitch ? preferredPosition(pitch, config) : undefined
      return pitch && pos ? { ...pos, label: nameRo(pitch) } : undefined
    }
    notes.forEach((slot, i) => {
      const mark = marks.get(slot.index)
      const p = place(slot.midi[0])
      if (!p) return
      if (i === currentPos) markers.push({ ...p, state: 'target' })
      else if (i === currentPos + 1) markers.push({ ...p, state: 'next' })
      else if (mark && i < currentPos) markers.push({ ...p, state: mark })
    })
  }
  const maxFret = Math.max(0, ...markers.map((m) => m.fret))
  const range: [number, number] = config
    ? [0, Math.max(firstPositionRange(config)[1], Math.min(12, maxFret + 1))]
    : [0, 5]
  // A board without duplicates: the latest state of each place wins.
  const unique = [...new Map(markers.map((m) => [`${m.string}:${m.fret}`, m])).values()]

  const first = notes[0]
  const firstPitch = first ? fromMidi(first.midi[0] ?? 60) : undefined
  const firstPlace = firstPitch && config ? preferredPosition(firstPitch, config) : undefined
  const countInHint =
    firstPitch && firstPlace && config
      ? ro.micNotes.firstNote(
          nameRo(firstPitch),
          firstPlace.fret === 0
            ? ro.micTremolo.open(stringNameRo(firstPlace.string, config))
            : ro.micTremolo.fretted(stringNameRo(firstPlace.string, config), firstPlace.fret),
        )
      : undefined

  const finished = outcome !== undefined || completed
  const expectedNow = notes[practicing ? practicing.position : currentPos]

  return (
    <MicExerciseShell
      run={
        practicing
          ? { ...run, phase: practicing.done ? 'done' : 'running', stop: stopAll }
          : { ...run, stop: stopAll }
      }
      lessonBpm={bpm}
      timeSig={timeSig}
      heard={
        practicing?.lastWrong !== null && practicing?.lastWrong !== undefined && expectedNow
          ? ro.micNotes.heardInstead(
              noteName(practicing.lastWrong),
              noteName(expectedNow.midi[0] ?? 60),
            )
          : heard !== null
            ? noteName(heard)
            : null
      }
      countInHint={countInHint}
      onStart={start}
      onSkip={() => complete({ correct: true, skipped: true })}
      finished={finished}
      options={<Toggle label={ro.micNotes.practice} checked={practice} onChange={setPractice} />}
    >
      <div className="flex flex-col gap-2 rounded-xl border-2 border-line bg-surface-raised p-3">
        <Staff
          events={events}
          timeSignature={timeSig}
          keySignature={step.key}
          strumArrows={step.picking ? pickingArrows(events, timeSig) : undefined}
          instrument={config}
          highlightIndex={finished ? undefined : current}
          noteMarks={staffMarks}
        />
        {config && step.showFretboard && (
          <Fretboard instrument={config} fretRange={range} markers={unique} showFretNumbers />
        )}
        {practice && run.phase === 'idle' && !practicing && (
          <p className="text-small text-ink-muted">{ro.micNotes.practiceHint}</p>
        )}
        <ol className="sr-only">
          {notes.map((slot, i) => {
            const mark = judged?.notes[i]?.mark ?? marks.get(slot.index)
            return mark ? (
              <li key={slot.index} data-mark={mark}>
                {ro.micNotes.noteStatus(
                  i + 1,
                  noteName(slot.midi[0] ?? 60),
                  ro.micNotes.marks[mark],
                )}
              </li>
            ) : null
          })}
        </ol>
      </div>
    </MicExerciseShell>
  )
}
