/**
 * E8-04 — Mandolin unit 4: Toate corzile și gama Do major (M15–M19).
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  explain,
  line,
  onString,
  playNotes,
  readNotes,
  scaleNotes,
  tapNote,
} from '../build'

const D_STRING = ['D4', 'E4', 'F4', 'G4']
const G_STRING = ['G3', 'A3', 'B3', 'C4']
const LEARNED = [...G_STRING, ...D_STRING, 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5']
const C_MAJOR = scaleNotes('C4')
/** First-position places of the C major scale, Do to Do. */
const C_MAJOR_ON_BOARD = [
  { string: 0, fret: 5 },
  { string: 1, fret: 0 },
  { string: 1, fret: 2 },
  { string: 1, fret: 3 },
  { string: 1, fret: 5 },
  { string: 2, fret: 0 },
  { string: 2, fret: 2 },
  { string: 2, fret: 3 },
]

export default defineUnit({
  id: 'unit-04',
  titleRo: 'Toate corzile și gama Do major',
  lessons: [
    {
      id: 'M15',
      titleRo: 'Coarda Re',
      summaryRo: 'Re (0), Mi (2), Fa (3), Sol (5)',
      introduces: ['E4', 'F4', 'G4'],
      reviewFrom: ['M11', 'M12'],
      steps: [
        explain(
          'Pe coarda **Re** găsești: Re (liberă), Mi (căsuța 2), Fa (căsuța 3), Sol (căsuța 5).',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(1, [0, 2, 3, 5]),
              fretRange: [0, 6],
              showStaff: true,
            },
            animate: { positions: onString(1, [0, 2, 3, 5]), bpm: 60 },
          },
        ),
        tapNote('Atinge nota Mi pe coarda Re', 'E4', { string: 1, fret: 2 }),
        choice(
          'Ce notă e la căsuța 3 pe coarda Re?',
          ['Fa', 'Mi', 'Sol'],
          0,
          'Coarda Re: Re, Mi (2), Fa (3), Sol (5).',
        ),
        readNotes('Citește notele coardei Re', D_STRING, 8),
      ],
      micExercise: playNotes(
        'Cântă notele de pe portativ pe coarda Re',
        'D4:q E4:q F4:q G4:q G4:q F4:q E4:q D4:q',
        60,
      ),
    },
    {
      id: 'M16',
      titleRo: 'Coarda Sol',
      summaryRo: 'Sol (0), La (2), Si (4), Do (5)',
      introduces: ['A3', 'B3', 'C4'],
      reviewFrom: ['M12', 'M15'],
      steps: [
        explain(
          'Pe coarda **Sol** găsești: Sol (liberă), La (căsuța 2), Si (căsuța 4), Do (căsuța 5).',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(0, [0, 2, 4, 5]),
              fretRange: [0, 6],
              showStaff: true,
            },
            animate: { positions: onString(0, [0, 2, 4, 5]), bpm: 60 },
          },
        ),
        tapNote('Atinge nota Si pe coarda Sol', 'B3', { string: 0, fret: 4 }),
        tapNote('Atinge nota Do pe coarda Sol', 'C4', { string: 0, fret: 5 }),
        readNotes('Citește notele corzilor Sol și Re', [...G_STRING, ...D_STRING], 8),
      ],
      micExercise: playNotes(
        'Cântă notele de pe portativ pe coarda Sol',
        'G3:q A3:q B3:q C4:q C4:q B3:q A3:q G3:q',
        60,
      ),
    },
    {
      id: 'M17',
      titleRo: 'Aceeași notă în două locuri',
      summaryRo: 'De ce Re e și coarda Sol la căsuța 7, și coarda Re liberă',
      reviewFrom: ['M15', 'M16'],
      steps: [
        explain(
          'Aceeași notă poate fi în două locuri. **Re** e coarda Re liberă și coarda Sol la **căsuța 7**.',
          {
            visual: {
              kind: 'fretboard',
              markers: [
                { string: 1, fret: 0 },
                { string: 0, fret: 7 },
              ],
              fretRange: [0, 7],
              showStaff: true,
            },
          },
        ),
        explain(
          'Sunetul e același, dar degetele sunt altele. Alegi locul care ți se potrivește mai bine.',
        ),
        tapNote('Atinge nota Re oriunde pe grif', 'D4', undefined, { fretRange: [0, 7] }),
        tapNote(
          'Atinge nota La pe coarda Re, căsuța 7',
          'A4',
          { string: 1, fret: 7 },
          { fretRange: [0, 7] },
        ),
        choice(
          'Ce notă e pe coarda Sol, căsuța 7?',
          ['Re', 'Mi', 'La'],
          0,
          'Căsuța 7 pe coarda Sol dă Re, ca și coarda Re liberă.',
        ),
      ],
      micExercise: playNotes(
        'Cântă Re pe coarda Re liberă și pe coarda Sol (căsuța 7), apoi La pe coarda La și pe coarda Re (căsuța 7)',
        'D4:h D4:h A4:h A4:h',
        60,
      ),
    },
    {
      id: 'M18',
      titleRo: 'Gama Do major',
      summaryRo: 'Do-Re-Mi-Fa-Sol-La-Si-Do în prima poziție',
      reviewFrom: ['M15', 'M16', 'M17'],
      steps: [
        explain(
          '**Gama Do major** are 8 note: Do Re Mi Fa Sol La Si Do. Nu are nici diezi, nici bemoli.',
          {
            visual: {
              kind: 'fretboard',
              markers: C_MAJOR_ON_BOARD,
              fretRange: [0, 6],
              showStaff: true,
            },
            animate: { positions: C_MAJOR_ON_BOARD, bpm: 70 },
          },
        ),
        explain('Cântă gama în ordine, fără să sari nicio notă. Mergi în sus, apoi în jos.'),
        {
          type: 'build',
          promptRo: 'Atinge pe grif notele gamei Do major, în ordine',
          task: { mode: 'scale', tonic: 'C4', scale: 'major', input: 'fretboard' },
        },
        readNotes('Citește notele gamei Do major', C_MAJOR, 8),
        choice(
          'Cu ce notă începe și se termină gama Do major?',
          ['Do', 'Sol', 'Re'],
          0,
          'Începe pe Do și se termină pe Do, o octavă mai sus.',
        ),
      ],
      micExercise: playNotes(
        'Cântă gama Do major urcând și coborând',
        `${line(C_MAJOR, 'q')} ${line(C_MAJOR.slice(1, -1).reverse(), 'q')} C4:h`,
        60,
      ),
    },
    {
      id: 'M19',
      titleRo: 'Recapitulare: citit pe tot grif-ul',
      summaryRo: 'Note pe toate cele 4 corzi',
      kind: 'recap',
      reviewFrom: ['M15', 'M16', 'M17', 'M18'],
      steps: [
        explain(
          'Recapitulăm notele de pe **toate cele 4 corzi**. Citește nota, apoi caută-o pe grif.',
        ),
        readNotes('Citește note de pe toate corzile', LEARNED, 12),
        tapNote('Atinge nota Fa pe coarda Re', 'F4', { string: 1, fret: 3 }),
        choice('Ce notă este?', ['Si', 'La', 'Do'], 0, 'Si e linia a treia a portativului.', {
          prompt: { kind: 'staff', events: 'B4:w', timeSig: '4/4' },
        }),
      ],
      // TODO(melody): replace with the recap melody that uses all four strings (Caleb sends it).
      micExercise: playNotes(
        'Cântă notele de pe toate cele 4 corzi, urcând',
        line(LEARNED.slice(0, 16), 'q'),
        60,
      ),
    },
  ],
})
