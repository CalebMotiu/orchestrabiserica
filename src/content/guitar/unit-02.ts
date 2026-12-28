/**
 * E9-02 — Guitar unit 2: Primul ritm (C6–C10). Rhythm only (no fingerpicking
 * yet). Rhythm staffs show the bass line, the chord above and ↓ arrows.
 * Every mic exercise checks chord match and strum timing (micChords).
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  playChords,
  strumRhythm,
  strumStaff,
  tapChord,
  tapRhythm,
} from '../build'
import { chordsOf, songStaff } from './songs'

export default defineUnit({
  id: 'unit-02',
  titleRo: 'Primul ritm',
  lessons: [
    {
      id: 'C6',
      titleRo: 'Ritmul și lovitura în jos',
      summaryRo: 'Numărăm 1-2-3-4 și lovim corzile în jos',
      kind: 'normal',
      reviewFrom: ['C4', 'C5'],
      steps: [
        explain(
          '**Pulsul** e bătaia regulată a muzicii, ca bătăile inimii. Numărăm **1-2-3-4** și o luăm de la capăt.',
          {
            visual: strumStaff(['Em']),
          },
        ),
        explain(
          '**Lovitura în jos** (↓): treci cu mâna peste corzi, de la cele groase la cele subțiri. Dai o lovitură la fiecare număr.',
        ),
        choice(
          'Numeri 1-2-3-4 și lovești la fiecare număr. Câte lovituri ai?',
          ['4', '2', '8'],
          0,
          'O lovitură la fiecare număr: 4.',
        ),
        tapRhythm(
          'Bate câte o lovitură ↓ la fiecare număr, de 2 ori 1-2-3-4',
          strumRhythm(['Em', 'Em']),
          70,
          '4/4',
          {
            picking: true,
          },
        ),
      ],
      micExercise: playChords(
        'Cântă Em, o lovitură ↓ la fiecare număr, în ritmul metronomului',
        ['Em', 'Em', 'Em', 'Em'],
        70,
      ),
    },
    {
      id: 'C7',
      titleRo: 'Acordul D',
      summaryRo: 'Un acord nou: D',
      reviewFrom: ['C5', 'C6'],
      steps: [
        explain(
          '**D** are trei degete, pe corzile subțiri. Cele două corzi groase (Mi și La) **nu se lovesc** (×).',
          {
            visual: { kind: 'chordDiagram', chord: 'D' },
            listen: { kind: 'chord', chord: 'D', strum: 'down' },
          },
        ),
        explain('Începi lovitura de la coarda Re, ca să nu lovești corzile groase.', {
          visual: strumStaff(['Am', 'D']),
        }),
        tapChord('Atinge pe grif locurile unde pui degetele pentru D', 'D'),
        choice(
          'Ce corzi nu lovești la D?',
          ['Mi și La (cele groase)', 'Si și Mi (cele subțiri)', 'Niciuna'],
          0,
          'La D începi de la coarda Re.',
          {
            prompt: { kind: 'chordDiagram', chord: 'D' },
          },
        ),
        tapRhythm(
          'Bate ↓ la fiecare număr: întâi Am, apoi D',
          strumRhythm(['Am', 'D']),
          70,
          '4/4',
          {
            picking: true,
          },
        ),
      ],
      micExercise: playChords(
        'Cântă Am și D, o lovitură ↓ la fiecare număr',
        ['Am', 'D', 'Am', 'D'],
        70,
      ),
    },
    {
      id: 'C8',
      titleRo: 'Acordul G',
      summaryRo: 'Acordul G: varianta completă și cea ușoară',
      reviewFrom: ['C6', 'C7'],
      steps: [
        explain('**G** complet se cântă cu trei degete. Lovești toate cele 6 corzi.', {
          visual: { kind: 'chordDiagram', chord: 'G' },
          listen: { kind: 'chord', chord: 'G', strum: 'down' },
        }),
        explain(
          'Varianta **ușoară** are un singur deget, pe coarda Mi subțire, căsuța 3. Lovești doar cele 4 corzi subțiri.',
          {
            visual: { kind: 'chordDiagram', chord: 'G', variant: 'easy' },
            listen: { kind: 'chord', chord: 'G', strum: 'down' },
          },
        ),
        tapChord('Atinge pe grif locurile unde pui degetele pentru G', 'G'),
        choice(
          'Câte corzi lovești la G ușor?',
          ['4', '6', '2'],
          0,
          'La varianta ușoară lovești cele 4 corzi subțiri.',
          {
            prompt: { kind: 'chordDiagram', chord: 'G', variant: 'easy' },
          },
        ),
        tapRhythm('Bate ↓ la fiecare număr: întâi G, apoi D', strumRhythm(['G', 'D']), 70, '4/4', {
          picking: true,
        }),
      ],
      micExercise: playChords(
        'Cântă G și D, o lovitură ↓ la fiecare număr',
        ['G', 'D', 'G', 'D'],
        70,
      ),
    },
    {
      id: 'C9',
      titleRo: 'Acordul C',
      summaryRo: 'Un acord nou: C',
      reviewFrom: ['C7', 'C8'],
      steps: [
        explain(
          '**C** are trei degete, ca o scară: degetul 3 pe coarda La, degetul 2 pe coarda Re, degetul 1 pe coarda Si.',
          {
            visual: { kind: 'chordDiagram', chord: 'C' },
            listen: { kind: 'chord', chord: 'C', strum: 'down' },
          },
        ),
        explain('Coarda Mi groasă **nu se lovește** (×). Începi lovitura de la coarda La.', {
          visual: strumStaff(['C', 'G']),
        }),
        tapChord('Atinge pe grif locurile unde pui degetele pentru C', 'C'),
        choice(
          'Ce coardă nu lovești la C?',
          ['Mi groasă', 'Si', 'Sol'],
          0,
          'La C începi de la coarda La.',
          {
            prompt: { kind: 'chordDiagram', chord: 'C' },
          },
        ),
        tapRhythm('Bate ↓ la fiecare număr: întâi C, apoi G', strumRhythm(['C', 'G']), 70, '4/4', {
          picking: true,
        }),
      ],
      micExercise: playChords(
        'Cântă C și G, o lovitură ↓ la fiecare număr',
        ['C', 'G', 'C', 'G'],
        70,
      ),
    },
    {
      id: 'C10',
      titleRo: 'Trei acorduri: G – C – D',
      summaryRo: 'Trei acorduri care merg bine împreună',
      kind: 'recap',
      reviewFrom: ['C7', 'C8', 'C9'],
      steps: [
        explain('G, C și D merg bine împreună. Multe cântece folosesc doar aceste trei acorduri.', {
          visual: strumStaff(['G', 'C', 'D', 'G']),
        }),
        explain(
          'Imnul „Aleluia” are doar aceste trei acorduri. Numele acordului e scris deasupra notelor.',
          {
            visual: songStaff(5, 2, 5, -1),
          },
        ),
        diagramQuestion('D', ['Em', 'Am'], undefined, 'Ce acord este?'),
        choice(
          'Care sunt cele trei acorduri din această lecție?',
          ['G, C, D', 'Em, Am, D', 'D, Am, C'],
          0,
          'G, C și D.',
        ),
        tapRhythm(
          'Bate ↓ la fiecare număr: G – C – D – G',
          strumRhythm(['G', 'C', 'D', 'G']),
          70,
          '4/4',
          {
            picking: true,
          },
        ),
      ],
      micExercise: playChords(
        'Cântă imnul „Aleluia”: G – C – D – G, de două ori, cu lovituri ↓',
        chordsOf(5, 2, 9),
        60,
      ),
    },
  ],
})
