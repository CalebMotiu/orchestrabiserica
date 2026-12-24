/**
 * E8-03 — Mandolin unit 3: Primele note cu mâna stângă (M10–M14).
 * First-position fingerings; every exercise uses only the notes taught so far
 * (`introduces`, checked by the validator).
 */
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, onString, playNotes, readNotes, tapNote, upDown } from '../build'

const A_STRING = ['A4', 'B4', 'C5', 'D5']
const E_STRING = ['E5', 'F5', 'G5', 'A5']

export default defineUnit({
  id: 'unit-03',
  titleRo: 'Primele note cu mâna stângă',
  lessons: [
    {
      id: 'M10',
      titleRo: 'Mâna stângă și căsuțele',
      summaryRo: 'Degetele 1–4, ce e o căsuță, unde se apasă',
      introduces: ['A4', 'B4'],
      reviewFrom: ['M4', 'M5'],
      steps: [
        explain(
          'Mâna stângă apasă corzile în **căsuțe**, spațiile dintre barete. Degetele se numără: 1 arătător, 2, 3 și 4 degetul mic.',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(2, [1, 2, 3, 4], [1, 2, 3, 4]),
              fretRange: [0, 5],
              showStaff: false,
            },
          },
        ),
        explain('Apasă în căsuță, aproape de baretă. Căsuța 2 pe coarda La este nota **Si**.', {
          visual: { kind: 'fretboard', markers: [], fretRange: [0, 5], showStaff: true },
          animate: { positions: onString(2, [0, 2]), bpm: 60 },
        }),
        tapNote('Atinge căsuța 2 pe coarda La (nota Si)', 'B4', { string: 2, fret: 2 }),
        choice(
          'Ce deget apasă prima căsuță?',
          ['Arătătorul (1)', 'Degetul mic (4)', 'Degetul mare'],
          0,
          'Degetul 1 e arătătorul.',
        ),
        tapNote('Atinge nota La liberă', 'A4', { string: 2, fret: 0 }),
      ],
      micExercise: playNotes('Apasă căsuța 2 pe coarda La și ține nota 4 timpi', 'B4:w', 60),
    },
    {
      id: 'M11',
      titleRo: 'Coarda La',
      summaryRo: 'La (0), Si (2), Do (3), Re (5)',
      introduces: ['C5', 'D5'],
      reviewFrom: ['M4', 'M10'],
      steps: [
        explain(
          'Pe coarda **La** găsești: La (liberă), Si (căsuța 2), Do (căsuța 3), Re (căsuța 5).',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(2, [0, 2, 3, 5]),
              fretRange: [0, 6],
              showStaff: true,
            },
            animate: { positions: onString(2, [0, 2, 3, 5]), bpm: 60 },
          },
        ),
        tapNote('Atinge nota Do pe coarda La', 'C5', { string: 2, fret: 3 }),
        tapNote('Atinge nota Re pe coarda La', 'D5', { string: 2, fret: 5 }),
        readNotes('Citește notele coardei La', A_STRING, 8),
      ],
      micExercise: playNotes(
        'Cântă notele de pe portativ pe coarda La',
        'A4:q B4:q C5:q D5:q D5:q C5:q B4:q A4:q',
        60,
      ),
    },
    {
      id: 'M12',
      titleRo: 'Coarda Mi',
      summaryRo: 'Mi (0), Fa (1), Sol (3), La (5)',
      introduces: ['E5', 'F5', 'G5', 'A5'],
      reviewFrom: ['M10', 'M11'],
      steps: [
        explain(
          'Pe coarda **Mi** găsești: Mi (liberă), Fa (căsuța 1), Sol (căsuța 3), La (căsuța 5).',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(3, [0, 1, 3, 5]),
              fretRange: [0, 6],
              showStaff: true,
            },
            animate: { positions: onString(3, [0, 1, 3, 5]), bpm: 60 },
          },
        ),
        tapNote('Atinge nota Fa pe coarda Mi', 'F5', { string: 3, fret: 1 }),
        tapNote('Atinge nota Sol pe coarda Mi', 'G5', { string: 3, fret: 3 }),
        readNotes('Citește notele coardelor La și Mi', [...A_STRING, ...E_STRING], 8),
      ],
      micExercise: playNotes(
        'Cântă notele de pe portativ pe coarda Mi',
        'E5:q F5:q G5:q A5:q A5:q G5:q F5:q E5:q',
        60,
      ),
    },
    {
      id: 'M13',
      titleRo: 'Prima melodie',
      summaryRo: 'Trecerea de pe o coardă pe alta, citit fluent',
      reviewFrom: ['M11', 'M12'],
      steps: [
        explain(
          'Acum treci de pe o coardă pe alta. Privește portativul, nu grif-ul: gândește-te la nota următoare.',
        ),
        explain(
          'După Re de pe coarda La urmează Mi, pe coarda Mi liberă. Re și Mi sunt note vecine.',
          {
            visual: { kind: 'fretboard', markers: [], fretRange: [0, 6], showStaff: true },
            animate: {
              positions: [
                { string: 2, fret: 5 },
                { string: 3, fret: 0 },
              ],
              bpm: 60,
            },
          },
        ),
        choice(
          'După Re de pe coarda La, ce notă urmează?',
          ['Mi', 'Do', 'Sol'],
          0,
          'Re și Mi sunt vecine: Mi e coarda Mi liberă.',
        ),
        tapNote('Atinge nota Fa pe grif', 'F5'),
        readNotes('Citește note de pe corzile La și Mi', [...A_STRING, ...E_STRING], 10),
      ],
      // TODO(melody): replace with the colind fragment on the A and E strings (Caleb sends it).
      micExercise: playNotes(
        'Cântă notele pe corzile La și Mi',
        'A4:q B4:q C5:q D5:q E5:q F5:q G5:q A5:q',
        60,
      ),
    },
    {
      id: 'M14',
      titleRo: 'Recapitulare: corzile La și Mi',
      summaryRo: 'Toate notele de pe cele două corzi',
      kind: 'recap',
      reviewFrom: ['M10', 'M11', 'M12', 'M13'],
      steps: [
        explain(
          'Recapitulăm notele corzilor **La** și **Mi**. Citește fiecare notă și caută-o pe grif.',
        ),
        readNotes('Citește notele corzilor La și Mi', [...A_STRING, ...E_STRING], 10),
        tapNote('Atinge nota Sol pe coarda Mi', 'G5', { string: 3, fret: 3 }),
        choice('Ce notă este?', ['Fa', 'Mi', 'Sol'], 0, 'Fa e căsuța 1 pe coarda Mi.', {
          prompt: { kind: 'staff', events: 'F5:w', timeSig: '4/4' },
        }),
      ],
      // TODO(melody): replace with the 8-measure recap melody (Caleb sends it).
      micExercise: playNotes(
        'Cântă notele de pe corzile La și Mi, urcând și coborând',
        upDown([...A_STRING, ...E_STRING]),
        60,
      ),
    },
  ],
})
