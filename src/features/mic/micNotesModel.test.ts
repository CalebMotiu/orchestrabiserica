import { parseEvents, TIME_SIGNATURES } from '@/core/rhythm'
import {
  createNoteSegmenter,
  judgeNotes,
  noteSlots,
  practiceResult,
  practiceStep,
  runEnd,
  starsFor,
  startPractice,
  type PlayedNote,
  type SegmenterInput,
} from './micNotesModel'

const FOUR = TIME_SIGNATURES['4/4']
// Mi Fa Sol La on the Mi string (mandolin, M11-style): E5 F5 G5 A5.
const MELODY = parseEvents('E5:q F5:q G5:q A5:q')
const E5 = 76
const F5 = 77
const G5 = 79
const A5 = 81

/** Simulated pitch stream at 60 BPM (1 s = 1 beat), 100 frames a second. */
function stream(
  notes: { at: number; midi: number; length?: number; onset?: boolean }[],
  end: number,
) {
  const frames: SegmenterInput[] = []
  for (let t = 0; t < end; t += 0.01) {
    const time = Math.round(t * 100) / 100
    // A note sounds until its length ends or the next note starts (pitch settles in 30 ms).
    const note = notes.find((n, i) => {
      const next = notes[i + 1]
      const end = Math.min(n.at + (n.length ?? 0.9), next ? next.at + 0.03 : Infinity)
      return time >= n.at + 0.03 && time < end
    })
    const onset = notes.find((n) => n.onset !== false && Math.abs(time - n.at) < 0.005)
    frames.push({ time, midi: note ? note.midi : null, onset: onset ? onset.at : null })
  }
  return frames
}

function play(frames: SegmenterInput[]): PlayedNote[] {
  const seg = createNoteSegmenter()
  return frames.flatMap((f) => {
    const n = seg.push(f)
    return n ? [n] : []
  })
}

describe('expected notes (E7-03)', () => {
  it('one slot per note, in beats, with ± half-beat windows', () => {
    const slots = noteSlots(MELODY, FOUR)
    expect(slots.map((s) => [s.start, s.midi[0]])).toEqual([
      [0, E5],
      [1, F5],
      [2, G5],
      [3, A5],
    ])
    expect(slots[1]?.window).toEqual([0.5, 1.5])
    expect(runEnd(slots)).toBe(4)
  })

  it('narrows the windows for eighth notes, keeps ties as one note, counts rests', () => {
    const slots = noteSlots(parseEvents('E5:8 F5:8 G5:q~ G5:q r:q'), FOUR)
    expect(slots.filter((s) => s.kind === 'note').map((s) => s.window)).toEqual([
      [-0.5, 0.25],
      [0.25, 0.75],
      [0.75, 1.5],
    ])
    expect(slots.find((s) => s.kind === 'rest')).toMatchObject({ start: 3, end: 4 })
  })
})

describe('played notes from the pitch stream (E7-03)', () => {
  it('a note starts at its onset', () => {
    const played = play(stream([{ at: 1, midi: E5 }], 2))
    expect(played).toEqual([{ time: 1, midi: E5 }])
  })

  it('the same note plucked again counts again (onset), held it does not', () => {
    const repeated = play(
      stream(
        [
          { at: 0, midi: E5, length: 1.2 },
          { at: 1, midi: E5 },
        ],
        2,
      ),
    )
    expect(repeated.map((n) => n.time)).toEqual([0, 1])
    const held = play(stream([{ at: 0, midi: E5, length: 1.9 }], 2))
    expect(held).toHaveLength(1)
  })

  it('a change of pitch without an onset (slur) is a new note at the change', () => {
    const played = play(
      stream(
        [
          { at: 0, midi: E5, length: 1.04 },
          { at: 1, midi: F5, onset: false },
        ],
        2,
      ),
    )
    expect(played.map((n) => n.midi)).toEqual([E5, F5])
    expect(played[1]?.time).toBeCloseTo(1.03, 2)
  })
})

describe('judging with the metronome (E7-03)', () => {
  const slots = noteSlots(MELODY, FOUR)

  it('all correct and on time: 3 stars', () => {
    const played = play(
      stream(
        [
          { at: 0.02, midi: E5 },
          { at: 1.05, midi: F5 },
          { at: 1.97, midi: G5 },
          { at: 3.1, midi: A5 },
        ],
        4.6,
      ),
    )
    const r = judgeNotes(slots, played, 4.6)
    expect(r.notes.map((n) => n.mark)).toEqual(['correct', 'correct', 'correct', 'correct'])
    expect(r.noteAccuracy).toBe(1)
    expect(r.timingAccuracy).toBe(1)
    expect(r.stars).toBe(3)
    expect(r.done).toBe(true)
  })

  it('a wrong note is red; an octave off is wrong too', () => {
    const played = play(
      stream(
        [
          { at: 0, midi: E5 },
          { at: 1, midi: G5 },
          { at: 2, midi: G5 - 12 },
          { at: 3, midi: A5 },
        ],
        4.6,
      ),
    )
    const r = judgeNotes(slots, played, 4.6)
    expect(r.notes.map((n) => n.mark)).toEqual(['correct', 'wrong', 'wrong', 'correct'])
    expect(r.notes[1]?.playedMidi).toBe(G5)
    expect(r.noteAccuracy).toBe(0.5)
    expect(r.stars).toBe(0)
  })

  it('late (but inside the window): right note, timing wrong', () => {
    const played = play(
      stream(
        [
          { at: 0, midi: E5 },
          { at: 1.4, midi: F5 },
          { at: 2, midi: G5 },
          { at: 3, midi: A5 },
        ],
        4.6,
      ),
    )
    const r = judgeNotes(slots, played, 4.6)
    expect(r.notes[1]).toMatchObject({ mark: 'correct', timing: 'late' })
    expect(r.noteAccuracy).toBe(1)
    expect(r.timingAccuracy).toBe(0.75)
    expect(r.stars).toBe(2)
  })

  it('too late (after the window) or not played: missed', () => {
    const played = play(
      stream(
        [
          { at: 0, midi: E5 },
          { at: 2, midi: G5 },
          { at: 3.7, midi: A5 },
        ],
        4.6,
      ),
    )
    const r = judgeNotes(slots, played, 4.6)
    expect(r.notes.map((n) => n.mark)).toEqual(['correct', 'missed', 'correct', 'missed'])
    expect(r.stars).toBe(0)
  })

  it('is live: a note whose window is still open is not judged yet', () => {
    const played = play(stream([{ at: 0, midi: E5 }], 0.8))
    const r = judgeNotes(slots, played, 0.8)
    expect(r.notes.map((n) => n.mark)).toEqual(['correct', null, null, null])
    expect(r.done).toBe(false)
  })

  it('a note played in a rest is a rest error and costs timing', () => {
    const rests = noteSlots(parseEvents('E5:q r:q G5:q r:q'), FOUR)
    const played = play(
      stream(
        [
          { at: 0, midi: E5, length: 0.6 },
          { at: 2, midi: G5, length: 0.6 },
          { at: 3.5, midi: A5, length: 0.4 },
        ],
        4.6,
      ),
    )
    const r = judgeNotes(rests, played, 4.6)
    expect(r.restErrors).toEqual([3])
    expect(r.noteAccuracy).toBe(1)
    expect(r.timingAccuracy).toBeCloseTo(2 / 3)
    expect(r.stars).toBe(1)
  })

  it('star rules: ★ notes ≥ 70 %, ★★ + timing ≥ 70 %, ★★★ both ≥ 90 %', () => {
    expect(starsFor(0.69, 1)).toBe(0)
    expect(starsFor(0.7, 0.5)).toBe(1)
    expect(starsFor(0.7, 0.7)).toBe(2)
    expect(starsFor(0.95, 0.85)).toBe(2)
    expect(starsFor(0.9, 0.9)).toBe(3)
    expect(starsFor(1, null)).toBe(1)
  })
})

describe('practice mode (E7-03)', () => {
  const slots = noteSlots(MELODY, FOUR)

  it('waits for the right note, then moves on', () => {
    let s = startPractice(slots)
    s = practiceStep(s, slots, E5)
    expect(s.position).toBe(1)
    s = practiceStep(s, slots, G5)
    expect(s).toMatchObject({ position: 1, lastWrong: G5 })
    s = practiceStep(s, slots, F5)
    s = practiceStep(s, slots, G5)
    s = practiceStep(s, slots, A5)
    expect(s.done).toBe(true)
    expect(s.firstTry).toEqual([true, false, true, true])
    expect(practiceResult(s)).toEqual({ noteAccuracy: 0.75, stars: 1 })
  })
})

describe('end to end on synthetic audio (E7-03)', () => {
  /** Plays notes as plucks and runs them through the real analysis. */
  async function playAudio(notes: { at: number; midi: number }[], seconds: number) {
    const { pluckTrain, midiToHz, chunks, SAMPLE_RATE } = await import('@/test/audioSynth')
    const { createMicAnalyzer } = await import('./analysis')
    const { createFrameAssembler, HOP_SIZE } = await import('./frames')
    const signal = pluckTrain(
      notes.map((n) => ({ at: n.at, hz: midiToHz(n.midi) })),
      seconds,
    )
    const analyzer = createMicAnalyzer({ sampleRate: SAMPLE_RATE, gate: () => 0.003 })
    const seg = createNoteSegmenter()
    const played: PlayedNote[] = []
    const asm = createFrameAssembler(SAMPLE_RATE, (f) => {
      const a = analyzer.process(f)
      const n = seg.push({ time: a.time, midi: a.pitch.midi, onset: a.onset })
      if (n) played.push(n)
    })
    let t = 0
    for (const c of chunks(signal, HOP_SIZE)) {
      t += HOP_SIZE / SAMPLE_RATE
      asm.push(c, t)
    }
    return played
  }

  it('a plucked melody at 60 BPM: every note right and on time', async () => {
    // Downbeat at 1 s; 60 BPM so beats = seconds − 1.
    const notes = [E5, F5, G5, A5, A5, G5].map((midi, i) => ({ at: 1 + i, midi }))
    const played = (await playAudio(notes, 7.5)).map((p) => ({ ...p, time: p.time - 1 }))
    const slots = noteSlots(parseEvents('E5:q F5:q G5:q A5:q A5:q G5:q'), FOUR)
    const r = judgeNotes(slots, played, 6.5)
    expect(r.notes.map((n) => n.mark)).toEqual(Array(6).fill('correct'))
    expect(r.notes.every((n) => n.timing === 'ok')).toBe(true)
    for (const n of r.notes) expect(Math.abs(n.error ?? 1)).toBeLessThan(0.05)
    expect(r.stars).toBe(3)
  })

  it('an octave error and a missing note are caught', async () => {
    const notes = [
      { at: 1, midi: E5 },
      { at: 2, midi: F5 - 12 },
      { at: 4, midi: A5 },
    ]
    const played = (await playAudio(notes, 5.5)).map((p) => ({ ...p, time: p.time - 1 }))
    const r = judgeNotes(noteSlots(MELODY, FOUR), played, 4.5)
    expect(r.notes.map((n) => n.mark)).toEqual(['correct', 'wrong', 'missed', 'correct'])
  })
})
