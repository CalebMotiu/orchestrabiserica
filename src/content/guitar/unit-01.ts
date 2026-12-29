/**
 * E9-01 — Guitar unit 1: Primii pași (C1–C5). Strings: 0 Mi grav (E2), 1 La,
 * 2 Re, 3 Sol, 4 Si, 5 Mi acut (E4). Mic exercises use micChords.
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  playChords,
  playNotes,
  tapChord,
  tapNote,
} from '../build'

const OPEN = [0, 1, 2, 3, 4, 5].map((string) => ({ string, fret: 0 }))

export default defineUnit({
  id: 'unit-01',
  titleRo: 'Primii pași',
  lessons: [
    {
      id: 'C1',
      titleRo: 'Cunoaște chitara',
      summaryRo: 'Din ce e făcută chitara și cum o ții',
      steps: [
        explain(
          'Chitara are un **corp**, un **grif** lung și un **cap** cu cheițe. Are **6 corzi**: unele groase, altele subțiri.',
          {
            visual: { kind: 'fretboard', markers: OPEN, showStaff: false },
          },
        ),
        explain(
          'Stai jos și sprijină chitara pe picior. **Mâna stângă apasă corzile**, mâna dreaptă le face să sune.',
        ),
        choice('Câte corzi are chitara?', ['4', '6', '8'], 1, 'Chitara are 6 corzi.'),
        choice(
          'Care mână apasă corzile pe grif (dacă ești dreptaci)?',
          ['Mâna stângă', 'Mâna dreaptă'],
          0,
          'Mâna stângă apasă corzile pe grif. Mâna dreaptă le face să sune.',
        ),
      ],
      micExercise: playNotes(
        'Ciupește pe rând corzile libere, de la cea mai groasă la cea mai subțire',
        'E2:q A2:q D3:q G3:q B3:h E4:h',
        60,
      ),
    },
    {
      id: 'C2',
      titleRo: 'Numele corzilor și acordarea',
      summaryRo: 'Cum se numesc corzile și cum le acordezi cu aplicația',
      reviewFrom: ['C1'],
      steps: [
        explain(
          'Începi de la coarda cea mai groasă. Corzile se numesc **Mi, La, Re, Sol, Si, Mi**.',
          {
            visual: { kind: 'fretboard', markers: OPEN, showStaff: false },
            animate: { positions: OPEN, bpm: 60 },
          },
        ),
        explain(
          'Aplicația îți arată dacă sunetul e bun. Când acul e la mijloc și devine **verde**, coarda e acordată.',
        ),
        choice(
          'Cum se numesc corzile, de la cea mai groasă?',
          ['Mi, La, Re, Sol, Si, Mi', 'Mi, Si, Sol, Re, La, Mi', 'Do, Re, Mi, Fa, Sol, La'],
          0,
          'Mi, La, Re, Sol, Si, Mi.',
        ),
        tapNote('Atinge pe grif coarda Sol (liberă, fără deget)', 'G3', { string: 3, fret: 0 }),
      ],
      micExercise: {
        type: 'micTune',
        promptRo: 'Acordează cele 6 corzi, una câte una, până devin verzi.',
        strings: [0, 1, 2, 3, 4, 5],
      },
    },
    {
      id: 'C3',
      titleRo: 'Cum citești o diagramă de acord',
      summaryRo: 'Desenul cu degetele, numerele 1–4, semnul × și literele pentru note',
      reviewFrom: ['C1', 'C2'],
      steps: [
        explain(
          'O **diagramă de acord** e un desen al grifului. Liniile în sus sunt corzile, liniile orizontale sunt liniile de metal.',
          {
            visual: { kind: 'chordDiagram', chord: 'Em' },
          },
        ),
        explain(
          'Cifra din punct arată **ce deget** pui (1–4). **0** = coardă liberă, **×** = coarda nu se lovește.',
        ),
        explain('Acordurile se scriu cu litere: **C D E F G A B** sunt **Do Re Mi Fa Sol La Si**.'),
        choice('Litera G este nota…', ['Sol', 'Do', 'Re'], 0, 'G = Sol.'),
        choice(
          'Ce arată semnul × pe o diagramă?',
          ['Coarda nu se lovește', 'Coarda e liberă', 'Folosești degetul 4'],
          0,
          '× = nu lovești coarda aceea.',
        ),
        // The final exercise (no mic): read one diagram (Em, the first chord of C4).
        // Questions ask only about the drawing, not the chord name.
        choice('Câte degete sunt pe diagramă?', ['2', '3', '4'], 0, 'Sunt 2 degete, pe căsuța 2.', {
          prompt: { kind: 'chordDiagram', chord: 'Em' },
        }),
        choice('Pe ce căsuță sunt degetele?', ['2', '1', '3'], 0, 'Degetele sunt pe căsuța 2.', {
          prompt: { kind: 'chordDiagram', chord: 'Em' },
        }),
        choice(
          'Câte corzi lovești în desen?',
          ['Toate 6', 'Doar 4', 'Doar 2'],
          0,
          'Nu e niciun ×, deci lovești toate cele 6 corzi.',
          { prompt: { kind: 'chordDiagram', chord: 'Em' } },
        ),
        choice(
          'Care coardă e liberă (are 0) în desen?',
          ['Coarda Si, cea subțire', 'Coarda La, cea groasă', 'Nicio coardă'],
          0,
          'Corzile subțiri (Sol, Si și Mi) sunt libere.',
          { prompt: { kind: 'chordDiagram', chord: 'Em' } },
        ),
      ],
    },
    {
      id: 'C4',
      titleRo: 'Primul acord: Em',
      summaryRo: 'Un acord cu două degete',
      reviewFrom: ['C3'],
      steps: [
        explain('Primul acord este **Em**. Pui doar două degete: degetele 2 și 3, pe căsuța 2.', {
          visual: { kind: 'chordDiagram', chord: 'Em' },
          listen: { kind: 'chord', chord: 'Em', strum: 'down' },
        }),
        explain(
          'Apasă cu vârful degetelor, lângă linia de metal din fața degetului. Toate cele 6 corzi trebuie să sune clar.',
        ),
        tapChord('Atinge pe grif locurile unde pui degetele pentru Em', 'Em'),
        choice('Câte degete apeși la Em?', ['2', '3', '1'], 0, 'Em se cântă cu 2 degete.', {
          prompt: { kind: 'chordDiagram', chord: 'Em' },
        }),
        choice(
          'O coardă sună înfundat, fără sunet clar. Ce faci?',
          [
            'Apeși cu vârful degetului, lângă linia de metal',
            'Lovești mai tare',
            'Apeși mai departe de linia de metal',
          ],
          0,
          'Vârful degetului, lângă linia de metal, dă un sunet clar.',
        ),
      ],
      micExercise: playChords(
        'Cântă acordul Em: o lovitură în jos la fiecare timp',
        ['Em', 'Em', 'Em', 'Em'],
        60,
      ),
    },
    {
      id: 'C5',
      titleRo: 'Acordul Am și schimbarea Em ↔ Am',
      summaryRo: 'Un acord nou și cum treci de la un acord la altul',
      reviewFrom: ['C3', 'C4'],
      steps: [
        explain('**Am** are trei degete: 2 și 3 pe căsuța 2, degetul 1 pe căsuța 1.', {
          visual: { kind: 'chordDiagram', chord: 'Am' },
          listen: { kind: 'chord', chord: 'Am', strum: 'down' },
        }),
        explain(
          'De la Em la Am, muți degetele 2 și 3 împreună, cu o coardă mai jos. Apoi pui degetul 1 pe coarda Si.',
        ),
        tapChord('Atinge pe grif locurile unde pui degetele pentru Am', 'Am'),
        diagramQuestion('Am', ['Em'], undefined, 'Ce acord este?'),
        choice(
          'Cum schimbi Em → Am fără pauză?',
          [
            'Muți degetele toate odată, înainte de timpul următor',
            'Te oprești și o iei de la capăt',
            'Ridici mâna dreaptă',
          ],
          0,
          'Muți degetele din timp, ca ritmul să nu se oprească.',
        ),
      ],
      micExercise: playChords(
        'Schimbă de 4 ori Em → Am, în ritmul metronomului',
        ['Em', 'Am', 'Em', 'Am', 'Em', 'Am', 'Em', 'Am'],
        60,
        { value: 'h', pattern: ['down', 'down'] },
      ),
    },
  ],
})
