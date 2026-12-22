/**
 * E6-11 — Intentionally broken: fails the schema itself (see
 * ../mandolin/unit-01.ts for the music problems, checked once a file parses).
 */
import { defineUnit } from '@/features/lessons/schema'

export default defineUnit({
  id: 'unit-01',
  titleRo: 'Schemă greșită',
  lessons: [
    {
      id: 'MA1',
      titleRo: 'Întrebare greșită',
      summaryRo: 'Răspunsul corect nu există.',
      steps: [
        // Only two answers: correct must be 0 or 1.
        {
          type: 'multipleChoice',
          promptRo: 'Care?',
          answers: [{ textRo: 'a' }, { textRo: 'b' }],
          correct: 2,
        },
      ],
    },
  ],
})
