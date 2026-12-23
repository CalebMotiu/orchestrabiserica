/**
 * E8-05 — Mandolin unit 5: Ritmuri mai rapide (M20–M23). Eighths with ↓↑
 * picking arrows, dotted notes, 3/4 and 2/4.
 */
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, line, playNotes, tapRhythm } from '../build'

const eighths = (note: string, n: number) => line(Array<string>(n).fill(note), '8')

export default defineUnit({
  id: 'unit-05',
  titleRo: 'Ritmuri mai rapide',
  lessons: [
    {
      id: 'M20',
      titleRo: 'Optimea și pana jos-sus',
      summaryRo: 'Două note pe timp, alternanța jos-sus',
      reviewFrom: ['M8', 'M9'],
      steps: [
        explain(
          '**Optimea** ține o jumătate de timp: pe un timp cântăm **două** optimi. Numărăm „1 și 2 și”.',
          {
            visual: {
              kind: 'staff',
              events: `${eighths('A4', 4)} A4:q A4:q`,
              timeSig: '4/4',
              picking: true,
            },
            listen: { kind: 'sequence', events: `${eighths('A4', 4)} A4:q A4:q`, bpm: 70 },
          },
        ),
        explain(
          'Pana merge **în jos (↓)** pe timp și **în sus (↑)** pe „și”. Mâna se mișcă tot timpul, la fel.',
        ),
        choice('Câte optimi încap într-un timp?', ['2', '4', '1'], 0, 'Două optimi fac un timp.'),
        choice('Pe „și”, pana merge…', ['În sus', 'În jos'], 0, 'Jos pe timp, sus pe „și”.'),
        tapRhythm('Bate optimi: ↓ pe timp, ↑ pe „și”', eighths('A4', 8), 70, '4/4', {
          picking: true,
        }),
      ],
      micExercise: playNotes(
        'Cântă optimi pe o notă la 70 BPM, uniform',
        eighths('A4', 16),
        70,
        '4/4',
        { picking: true },
      ),
    },
    {
      id: 'M21',
      titleRo: 'Nota cu punct',
      summaryRo: 'Doimea cu punct, pătrimea cu punct',
      reviewFrom: ['M6', 'M20'],
      steps: [
        explain(
          '**Punctul** adaugă jumătate din durata notei. Doimea cu punct ține 3 timpi, pătrimea cu punct 1 timp și jumătate.',
          {
            visual: { kind: 'staff', events: 'A4:h. A4:q A4:q. A4:8 A4:h', timeSig: '4/4' },
            listen: { kind: 'sequence', events: 'A4:h. A4:q A4:q. A4:8 A4:h', bpm: 60 },
          },
        ),
        explain('Pătrimea cu punct e des urmată de o optime: 1,5 + 0,5 = 2 timpi.'),
        choice('Câți timpi ține o doime cu punct?', ['3', '2', '4'], 0, '2 + 1 = 3 timpi.'),
        choice(
          'Câți timpi ține o pătrime cu punct?',
          ['1 și jumătate', '2', '1'],
          0,
          '1 + 0,5 = 1,5 timpi.',
        ),
        tapRhythm(
          'Bate: doime cu punct, pătrime, pătrime cu punct și optime',
          'A4:h. A4:q A4:q. A4:8 A4:h',
          60,
        ),
      ],
      // TODO(melody): the curriculum says "într-o melodie scurtă"; this is a dotted-rhythm drill until Caleb sends the tune.
      micExercise: playNotes(
        'Cântă ritmul cu note cu punct',
        'A4:h. A4:q A4:q. A4:8 A4:h E5:h. E5:q E5:q. E5:8 E5:h',
        60,
      ),
    },
    {
      id: 'M22',
      titleRo: 'Măsurile de 3/4 și 2/4',
      summaryRo: 'Cum se numără, unde e accentul',
      reviewFrom: ['M21', 'M20'],
      steps: [
        explain(
          'În **3/4** numărăm 1-2-3, în **2/4** numărăm 1-2. Primul timp al măsurii are **accent**: îl cânți mai apăsat.',
          {
            visual: {
              kind: 'staff',
              events: line(Array<string>(6).fill('A4'), 'q'),
              timeSig: '3/4',
            },
            listen: { kind: 'sequence', events: line(Array<string>(6).fill('A4'), 'q'), bpm: 60 },
          },
        ),
        explain('3/4 se simte ca un vals, iar 2/4 ca un marș.'),
        choice('Câți timpi are o măsură de 3/4?', ['3', '2', '4'], 0, 'În 3/4 numărăm 1-2-3.'),
        tapRhythm('Bate în 3/4, cu accent pe 1', 'A4:h. A4:q A4:q A4:q', 60, '3/4'),
        tapRhythm('Bate în 2/4', 'A4:q A4:q A4:h A4:q A4:q', 60, '2/4'),
      ],
      // TODO(melody): replace with the colind in 3/4 (Caleb sends it).
      micExercise: playNotes(
        'Cântă în 3/4, cu accent pe primul timp',
        'A4:h. A4:q A4:q A4:q E5:h. E5:q A4:q A4:q',
        60,
        '3/4',
      ),
    },
    {
      id: 'M23',
      titleRo: 'Recapitulare: ritm și citit',
      summaryRo: 'Optimi, note cu punct, măsuri diferite',
      kind: 'recap',
      reviewFrom: ['M20', 'M21', 'M22'],
      steps: [
        explain(
          'Recapitulăm **optimile**, **notele cu punct** și măsurile de **3/4** și **2/4**. Poți alege tempoul.',
        ),
        choice(
          'Câți timpi ține o pătrime cu punct și o optime împreună?',
          ['2', '1', '3'],
          0,
          '1,5 + 0,5 = 2 timpi.',
        ),
        tapRhythm('Bate optimi și pătrimi', `${eighths('A4', 4)} A4:q A4:q`, 70, '4/4', {
          picking: true,
        }),
        tapRhythm('Bate în 3/4', 'A4:q A4:q A4:q A4:h.', 60, '3/4'),
      ],
      // TODO(melody): replace with the 8-measure recap melody (Caleb sends it).
      micExercise: playNotes(
        'Cântă ritmul de 4 măsuri; alege tu tempoul',
        `A4:8 A4:8 A4:q A4:q A4:q E5:q. E5:8 E5:h ${eighths('A4', 4)} A4:h D4:w`,
        70,
      ),
    },
  ],
})
