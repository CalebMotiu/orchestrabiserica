/**
 * Sample lesson content for tests (E6-01): one lesson using every step type.
 * Not real curriculum content: the real units are written in E8/E9.
 */
import { defineUnit, type LessonInput, type UnitInput } from '@/features/lessons/schema'

export const SAMPLE_LESSON = {
  id: 'M11',
  titleRo: 'Coarda La',
  summaryRo: 'La, Si, Do și Re pe coarda La.',
  kind: 'normal',
  steps: [
    {
      type: 'explain',
      textRo: 'Pe coarda **La** cânți patru note: La, Si, Do și Re.',
      visual: {
        kind: 'fretboard',
        markers: [
          { string: 2, fret: 0 },
          { string: 2, fret: 2, finger: 1 },
        ],
        fretRange: [0, 6],
      },
      listen: { kind: 'sequence', events: 'A4 B4 C5 D5:h', bpm: 60 },
      animate: {
        positions: [
          { string: 2, fret: 0 },
          { string: 2, fret: 2 },
          { string: 2, fret: 3 },
          { string: 2, fret: 5 },
        ],
      },
    },
    {
      type: 'explain',
      textRo: 'Așa arată acordul Sol.',
      visual: { kind: 'chordDiagram', chord: 'G' },
      listen: { kind: 'chord', chord: 'G' },
    },
    {
      type: 'explain',
      textRo: 'Mandolina are opt corzi, în perechi.',
      visual: { kind: 'image', src: '/images/mandolin.svg', altRo: 'O mandolină' },
      listen: { kind: 'note', note: 'A4' },
    },
    {
      type: 'multipleChoice',
      id: 'm11-which-note',
      promptRo: 'Ce notă este?',
      prompt: { kind: 'staff', events: 'C5:w', showNoteLabels: false },
      answers: [{ textRo: 'Do' }, { textRo: 'Re' }, { textRo: 'Si' }],
      correct: 0,
      explanationRo: 'Do stă în al treilea spațiu.',
    },
    {
      type: 'multipleChoice',
      promptRo: 'Ce ai auzit?',
      prompt: { kind: 'sound', sound: { kind: 'note', note: 'B4' } },
      answers: [{ note: 'B4' }, { note: 'A4' }],
      correct: 0,
    },
    {
      type: 'multipleChoice',
      promptRo: 'Ce acord este?',
      prompt: { kind: 'fretboard', markers: [{ string: 0, fret: 3 }] },
      answers: [{ chord: 'G' }, { chord: 'Em' }],
      correct: 1,
    },
    {
      type: 'fretboardTap',
      promptRo: 'Unde cânți Re?',
      target: { kind: 'note', note: 'D5' },
    },
    {
      type: 'fretboardTap',
      promptRo: 'Cântă Re pe coarda La.',
      target: { kind: 'note', note: 'D5', position: { string: 2, fret: 5 } },
      showStaff: false,
    },
    {
      type: 'fretboardTap',
      promptRo: 'Pune degetele pentru Sol.',
      // Mandolin has no chord shapes yet: the dots are given (G: La 2, Mi 3).
      target: {
        kind: 'chord',
        chord: 'G',
        positions: [
          { string: 2, fret: 2 },
          { string: 3, fret: 3 },
        ],
      },
    },
    {
      type: 'staffRead',
      promptRo: 'Citește notele.',
      notePool: ['A4', 'B4', 'C5', 'D5'],
      count: 10,
      timed: { seconds: 30 },
    },
    {
      type: 'rhythmTap',
      promptRo: 'Bate ritmul.',
      events: 'A4:q A4:q r:q A4:q A4:h A4:h',
      timeSig: '4/4',
      bpm: 60,
    },
    {
      type: 'build',
      promptRo: 'Construiește gama Sol major.',
      task: { mode: 'scale', tonic: 'G3', scale: 'major', input: 'fretboard' },
    },
    {
      type: 'build',
      promptRo: 'Alege notele acordului.',
      task: { mode: 'chord', chord: 'D7' },
    },
    {
      type: 'build',
      promptRo: 'Scrie treptele.',
      task: { mode: 'degrees', key: 'C', chords: ['C', 'F', 'G', 'C'] },
    },
    {
      type: 'build',
      promptRo: 'Transpune în Sol.',
      task: { mode: 'transpose', fromKey: 'C', toKey: 'G', chords: ['C', 'Am', 'F', 'G7'] },
    },
    {
      type: 'micTremolo',
      promptRo: 'Tremolo pe La.',
      mode: 'free',
      events: 'A4:w',
      timeSig: '4/4',
      bpm: 60,
      minStrokesPerSecond: 8,
    },
    {
      type: 'micChords',
      promptRo: 'Cântă G – C – D.',
      measures: ['G', 'C', 'D', 'G'],
      timeSig: '4/4',
      bpm: 70,
      strum: { value: 'q', pattern: ['down', 'down', 'down', 'down'] },
    },
    { type: 'micSound', promptRo: 'Ciupește orice coardă.', plucks: 3 },
    { type: 'micTune', promptRo: 'Acordează coardele.', strings: [0, 1, 2, 3] },
  ],
  micExercise: {
    type: 'micNotes',
    promptRo: 'Cântă notele de pe portativ.',
    events: 'A4 B4 C5 D5 C5 B4 A4:h',
    timeSig: '4/4',
    key: 'C',
    bpm: 70,
  },
} satisfies LessonInput

export const SAMPLE_UNIT: UnitInput = defineUnit({
  id: 'unit-03',
  titleRo: 'Primele note cu mâna stângă',
  lessons: [
    SAMPLE_LESSON,
    {
      id: 'M12',
      titleRo: 'Coarda Mi',
      summaryRo: 'Mi, Fa, Sol, La.',
      kind: 'recap',
      steps: [{ type: 'explain', textRo: 'Coarda Mi.' }],
    },
  ],
})

/** A deep copy that tests can break without touching the sample. */
export function cloneSample<T>(value: T): T {
  return structuredClone(value)
}
