import { parseChordSymbol } from '@/core/chords'
import { shapeFor, soundingPitches } from '@/core/chordShapes'
import { parse, toFrequency } from '@/core/pitch'
import { dur, TIME_SIGNATURES } from '@/core/rhythm'
import { chunks, mixInto, rng, SAMPLE_RATE, strum } from '@/test/audioSynth'
import { createMicAnalyzer } from './analysis'
import { chordTemplate } from './chroma'
import { createFrameAssembler, HOP_SIZE } from './frames'
import {
  capoShapeSymbol,
  chordStaff,
  chordStars,
  chordsRunEnd,
  judgeChords,
  strumPositions,
  type ChordExercise,
  type ChordsInput,
} from './micChordsModel'

const FOUR = TIME_SIGNATURES['4/4']
const chords = (...symbols: string[]) => symbols.map(parseChordSymbol)

/** Down on every beat. */
const QUARTERS: ChordExercise = {
  measures: chords('G', 'C', 'G', 'D'),
  timeSig: FOUR,
  technique: 'strum',
  strum: { value: dur('q'), pattern: ['down', 'down', 'down', 'down'] },
}

/**
 * Simulated stream (60 BPM, beats = seconds): strums at `strums` (beat, chord
 * symbol); each sounds its chord's template (with a little noise) until the next.
 */
function simulate(strums: [number, string][], end: number, seed = 1): ChordsInput {
  const random = rng(seed)
  const frames = []
  for (let t = 0; t < end; t += 0.01) {
    const current = [...strums].reverse().find(([at]) => t >= at)
    if (!current) continue
    const template = chordTemplate(parseChordSymbol(current[1]))
    frames.push({
      time: t,
      chroma: Float32Array.from(template, (v) => Math.max(0, v + (random() - 0.5) * 0.1)),
    })
  }
  return { onsets: strums.map(([at]) => at), frames }
}

/** Every beat of every measure strummed with the measure's chord, shifted by `late` beats. */
function strumAll(symbols: string[], late = 0): [number, string][] {
  return symbols.flatMap((s, m) =>
    [0, 1, 2, 3].map((b) => [m * 4 + b + late, s] as [number, string]),
  )
}

describe('chord changes model (E7-07)', () => {
  it('strum positions from the pattern; the run ends after the last measure', () => {
    const p = strumPositions({
      ...QUARTERS,
      strum: {
        value: dur('8'),
        pattern: ['down', 'rest', 'down', 'up', 'rest', 'up', 'down', 'up'],
      },
    })
    expect(p.map((s) => s.at)).toEqual([0, 1, 1.5, 2.5, 3, 3.5])
    expect(chordsRunEnd(QUARTERS)).toBe(16.5)
  })

  it('right chords, changed on time, steady: 3 stars', () => {
    const r = judgeChords(QUARTERS, simulate(strumAll(['G', 'C', 'G', 'D']), 17), 60, 17)
    expect(r.measures.map((m) => m.mark)).toEqual(['correct', 'correct', 'correct', 'correct'])
    expect(r.chordScore).toBe(1)
    expect(r.changeScore).toBe(1)
    expect(r.rhythmScore).toBe(1)
    expect(r.stars).toBe(3)
    expect(r.done).toBe(true)
  })

  it('a wrong chord is marked and named', () => {
    const r = judgeChords(QUARTERS, simulate(strumAll(['G', 'Am', 'G', 'D']), 17), 60, 17)
    expect(r.measures[1]).toMatchObject({ mark: 'wrong', changedOnTime: false })
    expect(r.measures[1]?.match?.symbol).toBe('Am')
    expect(r.chordScore).toBe(0.75)
    expect(r.stars).toBe(2)
  })

  it('the chord family is enough (G for G7)', () => {
    const exercise = { ...QUARTERS, measures: chords('G7', 'C', 'G7', 'C') }
    const r = judgeChords(exercise, simulate(strumAll(['G', 'C', 'G', 'C']), 17), 60, 17)
    expect(r.chordScore).toBe(1)
  })

  it('late changes: chords right, changes not on time, 1 star', () => {
    const r = judgeChords(QUARTERS, simulate(strumAll(['G', 'C', 'G', 'D'], 0.45), 17.5), 60, 17.5)
    expect(r.chordScore).toBe(1)
    expect(r.changeScore).toBe(0)
    expect(r.stars).toBe(1)
  })

  it('unsteady strumming: changes on time but strums off the beat, 2 stars', () => {
    const strums: [number, string][] = ['G', 'C', 'G', 'D'].flatMap((s, m) => [
      [m * 4, s] as [number, string],
      [m * 4 + 1.4, s] as [number, string],
      [m * 4 + 2.6, s] as [number, string],
    ])
    const r = judgeChords(QUARTERS, simulate(strums, 17), 60, 17)
    expect(r.changeScore).toBe(1)
    expect(r.rhythmScore).toBeLessThan(0.8)
    expect(r.stars).toBe(2)
  })

  it('nothing played: missed measures, no stars', () => {
    const r = judgeChords(QUARTERS, { onsets: [], frames: [] }, 60, 17)
    expect(r.measures.every((m) => m.mark === 'missed')).toBe(true)
    expect(r.stars).toBe(0)
  })

  it('is live: measures not over yet are not judged', () => {
    const r = judgeChords(QUARTERS, simulate(strumAll(['G']), 4.3), 60, 4.3)
    expect(r.measures.map((m) => m.mark)).toEqual(['correct', null, null, null])
    expect(r.done).toBe(false)
  })

  it('fingerpicking: chords only, over the whole measure', () => {
    const picking: ChordExercise = {
      measures: chords('Am', 'E', 'Am', 'E'),
      timeSig: FOUR,
      technique: 'fingerpicking',
    }
    // Plucks off the beat do not matter.
    const notes: [number, string][] = ['Am', 'E', 'Am', 'E'].flatMap((s, m) =>
      [0.1, 0.9, 1.7, 2.3, 3.2].map((b) => [m * 4 + b, s] as [number, string]),
    )
    const r = judgeChords(picking, simulate(notes, 17), 60, 17)
    expect(r.rhythmScore).toBeNull()
    expect(r.stars).toBe(3)
    expect(chordStars('fingerpicking', 0.6, 0, null)).toBe(1)
  })

  it('staff: strums as notes with arrows, the chord on each measure', () => {
    const exercise: ChordExercise = {
      ...QUARTERS,
      measures: chords('G', 'C'),
      strum: { value: dur('q'), pattern: ['down', 'down', 'up', 'rest'] },
    }
    const staff = chordStaff(exercise, ['G', 'C'], parse('B3'))
    expect(staff.events).toHaveLength(8)
    expect(staff.chordSymbols).toEqual(['G', null, null, null, 'C', null, null, null])
    expect(staff.strumArrows.slice(0, 4)).toEqual(['down', 'down', 'up', null])
    expect(staff.events[3]?.kind).toBe('rest')
    expect(staff.measureStart).toEqual([0, 4])
    const picking = chordStaff({ ...exercise, technique: 'fingerpicking' }, ['G', 'C'], parse('B3'))
    expect(picking.events.map((e) => e.duration.value)).toEqual(['w', 'w'])
  })

  it('E9-03: the basic pattern ↓ ↓↑ ↑↓↑ has ghost strokes that are drawn lighter and never expected to sound', () => {
    // 1:↓  1&:ghost  2:↓  2&:↑  3:ghost  3&:↑  4:↓  4&:↑
    const basic: ChordExercise = {
      measures: chords('G'),
      timeSig: FOUR,
      technique: 'strum',
      strum: {
        value: dur('8'),
        pattern: ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'],
      },
    }
    expect(strumPositions(basic).map((p) => [p.at, p.strum])).toEqual([
      [0, 'down'],
      [1, 'down'],
      [1.5, 'up'],
      [2.5, 'up'],
      [3, 'down'],
      [3.5, 'up'],
    ])
    const staff = chordStaff(basic, ['G'], parse('B3'))
    expect(staff.strumArrows).toEqual([
      'down',
      'ghostUp',
      'down',
      'up',
      'ghostDown',
      'up',
      'down',
      'up',
    ])
    expect(staff.events.map((e) => e.kind)).toEqual([
      'note',
      'rest',
      'note',
      'note',
      'rest',
      'note',
      'note',
      'note',
    ])
  })
})

describe('chord changes on synthetic audio (E7-07)', () => {
  it('G → C → D strummed at 80 BPM, on the beat: 3 stars', () => {
    const bpm = 80
    const spb = 60 / bpm
    const downbeat = 0.5
    const exercise: ChordExercise = {
      measures: chords('G', 'C', 'D'),
      timeSig: FOUR,
      technique: 'strum',
      strum: { value: dur('h'), pattern: ['down', 'down'] },
    }
    const length = downbeat + 3 * 4 * spb + 1
    const signal = new Float32Array(Math.round(length * SAMPLE_RATE))
    ;['G', 'C', 'D'].forEach((symbol, m) => {
      const freqs = soundingPitches(shapeFor(symbol)!).map(toFrequency)
      for (const b of [0, 2]) {
        const at = downbeat + (m * 4 + b) * spb
        // Each strum damps the one before: write it over a fade.
        const start = Math.round(at * SAMPLE_RATE)
        for (let i = start; i < signal.length; i++)
          signal[i] = (signal[i] ?? 0) * Math.max(0, 1 - (i - start) / 2000)
        mixInto(signal, strum(freqs, 2 * spb + 0.05, { seed: m * 10 + b + 1 }), at * SAMPLE_RATE)
      }
    })
    const analyzer = createMicAnalyzer({ sampleRate: SAMPLE_RATE, gate: () => 0.003, chroma: true })
    const input = { onsets: [] as number[], frames: [] as { time: number; chroma: Float32Array }[] }
    const toBeat = (t: number) => (t - downbeat) / spb
    const asm = createFrameAssembler(SAMPLE_RATE, (f) => {
      const a = analyzer.process(f)
      if (a.onset !== null) input.onsets.push(toBeat(a.onset))
      if (a.chroma) input.frames.push({ time: toBeat(a.time), chroma: a.chroma })
    })
    let t = 0
    for (const c of chunks(signal, HOP_SIZE)) {
      t += HOP_SIZE / SAMPLE_RATE
      asm.push(c, t)
    }
    const r = judgeChords(exercise, input, bpm, chordsRunEnd(exercise))
    expect(r.measures.map((m) => m.match?.symbol)).toEqual(['G', 'C', 'D'])
    expect(r.stars).toBe(3)
  })

  describe('one exercise, two techniques (E9-04, C20)', () => {
    // Two picked measures (whole-measure chords), then two strummed ones.
    const MIXED: ChordExercise = {
      ...QUARTERS,
      measures: chords('G', 'C', 'G', 'D'),
      techniques: ['fingerpicking', 'fingerpicking', 'strum', 'strum'],
    }
    const plucks: [number, string][] = [
      [0, 'G'],
      [1.5, 'G'],
      [4, 'C'],
      [5.5, 'C'],
    ]
    const rightStrums = (): [number, string][] => [
      ...plucks,
      ...[8, 9, 10, 11].map((t) => [t, 'G'] as [number, string]),
      ...[12, 13, 14, 15].map((t) => [t, 'D'] as [number, string]),
    ]

    it('plucks in the picked part are not extra strums; both parts earn 3 stars', () => {
      const r = judgeChords(MIXED, simulate(rightStrums(), 17), 60, 17)
      expect(r.rhythmScore).toBe(1)
      expect(r.changeScore).toBe(1)
      expect(r.stars).toBe(3)
    })

    it('the lesson stars are the weaker part', () => {
      // The strummed part plays the wrong chords; the picked part is right.
      const wrong: [number, string][] = [
        ...plucks,
        ...[8, 9, 10, 11].map((t) => [t, 'E'] as [number, string]),
        ...[12, 13, 14, 15].map((t) => [t, 'A'] as [number, string]),
      ]
      const r = judgeChords(MIXED, simulate(wrong, 17), 60, 17)
      expect(r.measures.map((j) => j.mark)).toEqual(['correct', 'correct', 'wrong', 'wrong'])
      expect(r.stars).toBe(0)
    })

    it('draws a whole-measure note for picked measures and the pattern for strummed ones', () => {
      const staff = chordStaff(MIXED, ['G', 'C', 'G', 'D'], parse('B4'))
      expect(staff.measureStart).toEqual([0, 1, 2, 6])
      expect(staff.events.length).toBe(10)
    })
  })

  describe('capo (E9-09, C44)', () => {
    it('shows the shape to play: the sounding chord moved down by the capo fret', () => {
      const shapes = (symbols: string[], capo: number) =>
        symbols.map((s) => capoShapeSymbol(parseChordSymbol(s), capo))
      expect(shapes(['A', 'D', 'E', 'A'], 2)).toEqual(['G', 'C', 'D', 'G'])
      expect(shapes(['Bm', 'F#m'], 2)).toEqual(['Am', 'Em'])
      expect(shapes(['G', 'C', 'D7'], 3)).toEqual(['E', 'A', 'B7'])
    })
  })
})
