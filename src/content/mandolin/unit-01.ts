/**
 * E8-01 — Mandolin unit 1: Primii pași (M1–M4), as in docs/curriculum.md.
 * Strings: 0 Sol (G3), 1 Re (D4), 2 La (A4), 3 Mi (E5).
 */
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, playNotes, readNotes, tapNote } from '../build'

const OPEN = [
  { string: 0, fret: 0 },
  { string: 1, fret: 0 },
  { string: 2, fret: 0 },
  { string: 3, fret: 0 },
]

export default defineUnit({
  id: 'unit-01',
  titleRo: 'Primii pași',
  lessons: [
    {
      id: 'M1',
      titleRo: 'Cunoaște mandolina',
      summaryRo: 'Părțile mandolinei, cele 4 perechi de corzi, cum se ține instrumentul și pana',
      steps: [
        explain(
          'Mandolina are un **corp** rotund, un **grif** lung și un **cap** cu cheițe. Pe grif apasă mâna stângă.',
          { visual: { kind: 'fretboard', markers: [], showStaff: false } },
        ),
        explain('Are 8 corzi, în **4 perechi**. Fiecare pereche se cântă ca o singură coardă.', {
          visual: { kind: 'fretboard', markers: OPEN, showStaff: false },
          animate: { positions: OPEN, bpm: 60 },
        }),
        explain(
          'Sprijină mandolina pe corp și ține capul ușor mai sus. **Pana** se ține între degetul mare și arătător, relaxat.',
        ),
        choice(
          'Câte perechi de corzi are mandolina?',
          ['2', '4', '8'],
          1,
          'Sunt 8 corzi, în 4 perechi.',
        ),
        choice(
          'Cu ce lovești corzile mandolinei?',
          ['Cu pana', 'Cu arcușul', 'Cu degetul mare stâng'],
          0,
          'Mâna dreaptă ține pana și lovește corzile.',
        ),
      ],
      micExercise: {
        type: 'micSound',
        promptRo: 'Lovește orice coardă cu pana, de 3 ori. Aplicația te aude.',
        plucks: 3,
      },
    },
    {
      id: 'M2',
      titleRo: 'Acordajul Sol-Re-La-Mi',
      summaryRo: 'Numele corzilor de jos în sus, cum se folosește acordorul din aplicație',
      reviewFrom: ['M1'],
      steps: [
        explain(
          'Corzile, de jos în sus, sunt **Sol, Re, La, Mi**. Se acordează la fel ca vioara.',
          {
            visual: { kind: 'fretboard', markers: OPEN, showStaff: false },
            animate: { positions: OPEN, bpm: 60 },
          },
        ),
        explain(
          'Acordorul arată cât de aproape ești de notă. Când acul e la mijloc și devine **verde**, coarda e acordată.',
        ),
        choice(
          'Care e ordinea corzilor de jos în sus?',
          ['Sol, Re, La, Mi', 'Mi, La, Re, Sol', 'Do, Re, Mi, Fa'],
          0,
          'De jos în sus: Sol, Re, La, Mi.',
        ),
        choice(
          'Ce culoare arată acordorul când coarda e acordată?',
          ['Verde', 'Portocaliu', 'Gri'],
          0,
          'Verde înseamnă că ești în ± 5 cenți de notă.',
        ),
        tapNote('Atinge coarda La liberă pe grif', 'A4', { string: 2, fret: 0 }),
      ],
      micExercise: {
        type: 'micTune',
        promptRo: 'Acordează fiecare coardă până devine verde.',
        strings: [0, 1, 2, 3],
      },
    },
    {
      id: 'M3',
      titleRo: 'Portativul și cheia Sol',
      summaryRo: 'Liniile și spațiile, unde stau Do, Re, Mi, Fa, Sol, La, Si',
      reviewFrom: ['M1', 'M2'],
      steps: [
        explain(
          'Notele se scriu pe **portativ**: 5 linii și 4 spații. La început stă **cheia Sol**.',
          {
            visual: {
              kind: 'staff',
              events: 'E4:q F4:q G4:q A4:q B4:q C5:q D5:q E5:q',
              timeSig: '4/4',
              showNoteLabels: true,
            },
          },
        ),
        explain('Notele sunt **Do, Re, Mi, Fa, Sol, La, Si**. După Si urmează iar Do, mai sus.', {
          visual: {
            kind: 'staff',
            events: 'C5:q D5:q E5:q F5:q G5:q A5:q B5:q C6:q',
            timeSig: '4/4',
            showNoteLabels: true,
          },
          listen: { kind: 'sequence', events: 'C5:q D5:q E5:q F5:q G5:q A5:q B5:q C6:q', bpm: 80 },
        }),
        choice('Ce notă este?', ['Sol', 'Fa', 'La'], 0, 'A doua linie a portativului este Sol.', {
          prompt: { kind: 'staff', events: 'G4:w', timeSig: '4/4' },
        }),
        choice(
          'Ce notă este?',
          ['Re', 'Do', 'Mi'],
          1,
          'Do stă în al treilea spațiu al portativului.',
          {
            prompt: { kind: 'staff', events: 'C5:w', timeSig: '4/4' },
          },
        ),
        readNotes(
          'Citește 10 note, cât mai repede',
          ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'],
          10,
          { timed: { seconds: 45 } },
        ),
      ],
    },
    {
      id: 'M4',
      titleRo: 'Corzile libere pe portativ',
      summaryRo: 'Unde stau Sol, Re, La, Mi pe portativ și pe grif',
      introduces: ['G3', 'D4', 'A4', 'E5'],
      reviewFrom: ['M3', 'M2'],
      steps: [
        explain(
          'Corzile libere (fără deget pe grif) sunt **Sol, Re, La, Mi**. Iată-le pe grif și pe portativ.',
          {
            visual: { kind: 'fretboard', markers: OPEN, showStaff: true },
            animate: { positions: OPEN, bpm: 60 },
          },
        ),
        explain(
          'Sol e cea mai joasă notă, sub portativ. Mi e cea mai înaltă dintre corzile libere.',
        ),
        tapNote('Atinge nota Re pe grif', 'D4', { string: 1, fret: 0 }),
        tapNote('Atinge nota Mi pe grif', 'E5', { string: 3, fret: 0 }),
        readNotes('Citește notele corzilor libere', ['G3', 'D4', 'A4', 'E5'], 8),
      ],
      micExercise: playNotes(
        'Cântă coarda liberă cerută de portativ, 8 note la rând',
        'G3:q D4:q A4:q E5:q E5:q A4:q D4:q G3:q',
        60,
      ),
    },
  ],
})
