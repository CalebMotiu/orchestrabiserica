/** E6-11 — Intentionally broken guitar content (see ../mandolin/unit-01.ts). */
import { defineUnit } from '@/features/lessons/schema'

export default defineUnit({
  id: 'unit-01',
  titleRo: 'Acorduri fără diagramă',
  lessons: [
    {
      id: 'C1',
      titleRo: 'Acorduri',
      summaryRo: 'Un acord pe care chitara nu-l are în bibliotecă.',
      steps: [
        {
          type: 'explain',
          textRo: 'Acordul **C♯m7**.',
          visual: { kind: 'chordDiagram', chord: 'C#m7' },
        },
      ],
      micExercise: {
        type: 'micChords',
        promptRo: 'Cântă',
        measures: ['G', 'C#m7'],
        timeSig: '4/4',
        bpm: 60,
        technique: 'fingerpicking',
      },
    },
  ],
})
