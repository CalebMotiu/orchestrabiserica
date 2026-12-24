/**
 * E6-11 — Intentionally broken lesson content: `npm run validate-content --
 * src/test/content-broken` must fail on it (CI checks that it does), and
 * validateContent.test.ts expects each problem below. Never loaded by the app.
 */
import { defineUnit } from '@/features/lessons/schema'

export default defineUnit({
  id: 'unit-01',
  titleRo: 'Unitate stricată',
  lessons: [
    {
      id: 'M1',
      titleRo: 'Note în afara mandolinei',
      summaryRo: 'Do2 e prea jos pentru mandolină.',
      steps: [
        // C2 is below the open Sol string (G3).
        { type: 'staffRead', promptRo: 'Citește', notePool: ['A4', 'C2'], count: 4 },
        // The mandolin has 4 strings (0–3): string 5 does not exist.
        {
          type: 'explain',
          textRo: 'Unde e nota?',
          visual: { kind: 'fretboard', markers: [{ string: 5, fret: 2 }] },
        },
      ],
    },
    {
      id: 'M2',
      titleRo: 'Măsuri greșite',
      summaryRo: 'Ritm care nu umple măsura.',
      steps: [
        // Three quarters in 4/4: the measure is not complete.
        { type: 'rhythmTap', promptRo: 'Bate', events: 'A4 A4 A4', timeSig: '4/4', bpm: 70 },
        // La string fret 5 plays D5, not E5.
        {
          type: 'fretboardTap',
          promptRo: 'Unde e Mi?',
          target: { kind: 'note', note: 'E5', position: { string: 2, fret: 5 } },
        },
      ],
      // A dotted half and a half: the second note crosses the bar line.
      micExercise: {
        type: 'micNotes',
        promptRo: 'Cântă',
        events: 'A4:h. A4:h A4:q',
        timeSig: '4/4',
        bpm: 60,
      },
    },
    {
      // M3 is missing: the numbering jumps.
      id: 'M4',
      titleRo: 'Lecție sărită',
      summaryRo: 'După M2 vine M3.',
      steps: [{ type: 'explain', textRo: 'Text.' }],
    },
  ],
})
