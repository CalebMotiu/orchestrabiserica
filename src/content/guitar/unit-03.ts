/**
 * E9-03 — Guitar unit 3: Jos-sus și primul ciupit (C11–C15). Eighth-note
 * down-up, the basic pattern ↓ ↓↑ ↑↓↑ (ghost strokes lighter), first
 * fingerpicking p-i-m-a, notes on the Mi and Si strings, one piece two ways.
 * Strings: 4 Si (B3), 5 Mi acut (E4).
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  onString,
  patternStaff,
  pickChords,
  playChords,
  playNotes,
  readNotes,
  strumRhythm,
  tapNote,
  tapRhythm,
} from '../build'
import { chordsOf, melodyOf, songStaff } from './songs'

const EIGHTHS = ['down', 'up', 'down', 'up', 'down', 'up', 'down', 'up'] as const
/** ↓ ↓↑ ↑↓↑: strokes in the air on "1 și" and on "3". */
const BASIC = ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'] as const
const eighthsOn = (note: string, n: number) => Array<string>(n).fill(`${note}:8`).join(' ')
const NOTES_LEARNED = ['B3', 'C4', 'D4', 'E4', 'F4', 'G4']

export default defineUnit({
  id: 'unit-03',
  titleRo: 'Jos-sus și primul ciupit',
  lessons: [
    {
      id: 'C11',
      titleRo: 'Lovituri în jos și în sus',
      summaryRo: 'Mâna merge mereu: în jos și în sus',
      reviewFrom: ['C6', 'C8'],
      steps: [
        explain(
          'Acum mâna dreaptă **merge mereu**: ↓ când spui numărul, ↑ când spui „și”. Numeri „1 și 2 și 3 și 4 și”.',
          {
            visual: patternStaff(['G'], '8', EIGHTHS),
          },
        ),
        explain(
          'Loviturile în sus (↑) sunt mai ușoare și ating mai ales corzile subțiri. Mâna se mișcă liniștit, în sus și în jos.',
        ),
        choice(
          'Când spui „și”, mâna merge…',
          ['în sus ↑', 'în jos ↓'],
          0,
          'Jos la număr, sus la „și”.',
        ),
        choice(
          'Numeri „1 și 2 și 3 și 4 și”. Câte lovituri faci?',
          ['8', '4', '16'],
          0,
          'Două lovituri la fiecare număr, deci 8.',
        ),
        tapRhythm(
          'Bate ↓↑ pe G, de 2 ori „1 și 2 și 3 și 4 și”',
          `${eighthsOn('G2', 8)} ${eighthsOn('G2', 8)}`,
          70,
          '4/4',
          {
            picking: true,
          },
        ),
      ],
      micExercise: playChords(
        'Cântă G cu lovituri ↓↑, în ritmul metronomului',
        ['G', 'G', 'G', 'G'],
        70,
        {
          value: '8',
          pattern: EIGHTHS,
        },
      ),
    },
    {
      id: 'C12',
      titleRo: 'Ritmul principal ↓ ↓↑ ↑↓↑',
      summaryRo: 'Lovituri care se aud și lovituri în aer',
      reviewFrom: ['C10', 'C11'],
      steps: [
        explain(
          'Ritmul principal este **↓ ↓↑ ↑↓↑**. Numeri „1 și 2 și 3 și 4 și”, iar mâna merge mereu jos-sus.',
          {
            visual: patternStaff(['G'], '8', BASIC),
          },
        ),
        explain(
          'La loviturile **în aer** (săgețile palide) mâna se mișcă, dar **nu atinge corzile**. Celelalte lovituri se aud.',
        ),
        choice(
          'Ce faci la o lovitură în aer?',
          ['Mișc mâna fără să ating corzile', 'Lovesc mai tare', 'Opresc mâna'],
          0,
          'Mâna nu se oprește niciodată. În aer, trece pe lângă corzi.',
        ),
        choice(
          'Câte lovituri se aud în ritmul principal, la o numărătoare „1 și 2 și 3 și 4 și”?',
          ['6', '8', '4'],
          0,
          'Se aud 6 lovituri, iar 2 sunt în aer.',
        ),
        tapRhythm(
          'Bate ritmul principal de 2 ori (nu bate loviturile în aer)',
          'G2:8 r:8 G2:8 G2:8 r:8 G2:8 G2:8 G2:8 G2:8 r:8 G2:8 G2:8 r:8 G2:8 G2:8 G2:8',
          70,
          '4/4',
          { picking: true },
        ),
      ],
      micExercise: playChords('Cântă G – C – D – G cu ritmul principal', ['G', 'C', 'D', 'G'], 70, {
        value: '8',
        pattern: BASIC,
      }),
    },
    {
      id: 'C13',
      titleRo: 'Primul ciupit: p-i-m-a',
      summaryRo: 'Ce deget ciupește care coardă',
      reviewFrom: ['C5', 'C12'],
      steps: [
        explain(
          'La **ciupit** tragi corzile cu degetele, una câte una. Fiecare deget are coarda lui: **p** (degetul mare) coarda groasă, **i** (arătător) Sol, **m** (mijlociu) Si, **a** (inelar) Mi subțire.',
          {
            visual: {
              kind: 'staff',
              events: 'A2:q G3:q B3:q E4:q',
              timeSig: '4/4',
              chords: ['Am', null, null, null],
            },
            listen: { kind: 'sequence', events: 'A2:q G3:q B3:q E4:q', bpm: 60 },
          },
        ),
        explain('Ține mâna dreaptă relaxată deasupra corzilor. Ciupești pe rând: **p-i-m-a**.'),
        choice(
          'Ce deget ciupește coarda groasă?',
          ['Degetul mare (p)', 'Mijlociul (m)', 'Inelarul (a)'],
          0,
          'p = degetul mare, pe corzile groase.',
        ),
        choice(
          'Care deget ciupește coarda Si?',
          ['Mijlociul (m)', 'Arătătorul (i)', 'Inelarul (a)'],
          0,
          'Arătătorul ciupește Sol, mijlociul Si, inelarul Mi subțire.',
        ),
        tapNote('Atinge pe grif coarda Si (liberă, fără deget)', 'B3', { string: 4, fret: 0 }),
      ],
      micExercise: pickChords(
        'Ciupește acordul Am cu p-i-m-a, de 4 ori',
        ['Am', 'Am', 'Am', 'Am'],
        60,
      ),
    },
    {
      id: 'C14',
      titleRo: 'Note pe corzile Mi subțire și Si',
      summaryRo: 'Cum găsești notele pe două corzi subțiri',
      introduces: NOTES_LEARNED,
      reviewFrom: ['C2', 'C13'],
      steps: [
        explain('Pe coarda **Mi subțire** cânți: Mi (liberă), Fa (căsuța 1), Sol (căsuța 3).', {
          visual: {
            kind: 'fretboard',
            markers: onString(5, [0, 1, 3]),
            fretRange: [0, 4],
            showStaff: true,
          },
          animate: { positions: onString(5, [0, 1, 3]), bpm: 60 },
        }),
        explain(
          'Pe coarda **Si** cânți: Si (liberă), Do (căsuța 1), Re (căsuța 3). O notă poate ține 1 număr (**pătrime**) sau 2 (**doime**).',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(4, [0, 1, 3]),
              fretRange: [0, 4],
              showStaff: true,
            },
            animate: { positions: onString(4, [0, 1, 3]), bpm: 60 },
          },
        ),
        tapNote('Atinge nota Sol pe coarda Mi subțire', 'G4', { string: 5, fret: 3 }),
        tapNote('Atinge nota Do pe coarda Si', 'C4', { string: 4, fret: 1 }),
        readNotes('Citește notele de pe portativ și arată-le pe grif', NOTES_LEARNED, 8),
      ],
      micExercise: playNotes(
        'Cântă melodia scurtă de pe portativ (refrenul din „Sus în înălțime”)',
        melodyOf(2, 5, 6, -1),
        60,
      ),
    },
    {
      id: 'C15',
      titleRo: 'Același cântec, două feluri',
      summaryRo: 'Un imn cântat cu lovituri și apoi ciupit',
      kind: 'recap',
      reviewFrom: ['C11', 'C12', 'C13', 'C14'],
      steps: [
        explain(
          'Același cântec se cântă în două feluri: cu **lovituri** peste toate corzile sau **ciupit**, coardă cu coardă. Acordurile rămân aceleași.',
          {
            visual: songStaff(3, 1, 4, -1),
          },
        ),
        diagramQuestion('C', ['G', 'Am'], undefined, 'Ce acord este?'),
        choice(
          'Treci de la lovituri la ciupit. Ce rămâne la fel?',
          ['Acordurile', 'Loviturile', 'Degetele mâinii drepte'],
          0,
          'Acordurile sunt aceleași. Se schimbă doar felul de a le cânta.',
        ),
        tapRhythm(
          'Bate ritmul principal pe G – C – D – G',
          strumRhythm(chordsOf(3, 1, 4), 4),
          70,
          '4/4',
          { picking: true },
        ),
        // First version: strummed.
        playChords(
          'Prima variantă: cântă imnul „Mulțumim noi, Doamne” cu lovituri',
          chordsOf(3, 1, 8),
          70,
          {
            value: '8',
            pattern: BASIC,
          },
        ),
      ],
      micExercise: pickChords('A doua variantă: cântă același imn ciupit', chordsOf(3, 1, 8), 60),
    },
  ],
})
