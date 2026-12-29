/**
 * E9-08 — Guitar unit 8: Bare-uri (C36–C40). F (mini then full barre), Bm and the
 * A-string barre, the movable E and A shapes for any chord, picking on barre chords,
 * and the recap hymn in F major (a known hymn moved from G with E3-04).
 */
import { transposeProgression } from '@/core/chords'
import { parseKey } from '@/core/scales'
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  pickChords,
  playChords,
  tapChord,
  tapRhythm,
} from '../build'
import { chordsOf, songStaff } from './songs'

const BASIC = ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'] as const
/** Arpeggio notes p-i-m-a on a barre F (E-shape) and a barre Bm (A-shape), sounding pitch. */
const ARPEGGIO_F = 'F2:q A3:q C4:q F4:q'
const ARPEGGIO_BM = 'B2:q B3:q D4:q F#4:q'

/** The hymn of C10 and C30 ("Aleluia", bars 2–9) moved from G major to F major. */
const ALELUIA_IN_F = transposeProgression(chordsOf(5, 2, 9), parseKey('G'), parseKey('F'))

/**
 * C38: the app picks one of these at random. Each names three barre chords, a
 * question about the first one's diagram, and the mic exercise on all three.
 */
const RANDOM_ROOTS: { chords: [string, string, string]; wrong: [string, string]; names: string }[] =
  [
    { chords: ['Bb', 'Cm', 'D'], wrong: ['B', 'Bm'], names: 'B♭, Cm, D' },
    { chords: ['F#m', 'G', 'A'], wrong: ['F#', 'Fm'], names: 'F♯m, G, A' },
    { chords: ['B', 'C#m', 'E'], wrong: ['Bm', 'A'], names: 'B, C♯m, E' },
    { chords: ['Gm', 'A', 'Bb'], wrong: ['G', 'Am'], names: 'Gm, A, B♭' },
  ]

export default defineUnit({
  id: 'unit-08',
  titleRo: 'Acorduri cu bare',
  lessons: [
    {
      id: 'C36',
      titleRo: 'Acordul F',
      summaryRo: 'Un deget apasă mai multe corzi deodată',
      reviewFrom: ['C9', 'C16', 'C27'],
      steps: [
        explain(
          'La **F** un deget apasă **mai multe corzi deodată**. Asta se numește „bare”. Începem ușor: **mini-bare**, doar pe două corzi subțiri.',
          {
            visual: { kind: 'chordDiagram', chord: 'F', variant: 'mini' },
            listen: { kind: 'chord', chord: 'F', strum: 'down' },
          },
        ),
        explain(
          'La **bare-ul complet**, degetul 1 apasă toate cele 6 corzi în căsuța 1. Ține mâna relaxată, iar degetul mare stă în spatele gâtului.',
          { visual: { kind: 'chordDiagram', chord: 'F', variant: 'barre' } },
        ),
        diagramQuestion('F', ['C', 'Am'], 'mini'),
        diagramQuestion('F', ['E', 'G'], 'barre'),
        choice(
          'Pe câte corzi apasă degetul la mini-bare?',
          ['2', '6', '4'],
          0,
          'La mini-bare apeși doar cele două corzi subțiri.',
        ),
        tapChord('Atinge pe grif căsuțele pe care pui degetele pentru F (mini-bare)', 'F'),
      ],
      micExercise: playChords('Cântă C – F – G – G', ['C', 'F', 'G', 'G'], 60),
    },
    {
      id: 'C37',
      titleRo: 'Bm și bare pe coarda La',
      summaryRo: 'Forma lui Am, mutată două căsuțe mai sus',
      reviewFrom: ['C17', 'C34', 'C36'],
      steps: [
        explain(
          '**Bm** are forma lui **Am**, dar mutată două căsuțe mai sus. Degetul 1 apasă în căsuța 2 toate corzile, de la coarda La în jos.',
          {
            visual: { kind: 'chordDiagram', chord: 'Bm', variant: 'barre' },
            listen: { kind: 'chord', chord: 'Bm', strum: 'down' },
          },
        ),
        explain('Coarda Mi grosă **nu se cântă**. Începi să lovești de la coarda La.'),
        diagramQuestion('Bm', ['Am', 'Em'], 'barre'),
        choice(
          'De la ce coardă începi să lovești la Bm?',
          ['De la coarda La', 'De la coarda Mi grosă', 'De la coarda Si'],
          0,
          'Coarda Mi grosă nu se cântă la Bm.',
        ),
        tapChord('Atinge pe grif căsuțele pe care pui degetele pentru Bm', 'Bm'),
      ],
      micExercise: playChords('Cântă G – Bm – Em – G', ['G', 'Bm', 'Em', 'G'], 60),
    },
    {
      id: 'C38',
      titleRo: 'Formele mobile E și A',
      summaryRo: 'Aceeași formă, mutată în sus, dă alt acord',
      reviewFrom: ['C36', 'C37'],
      steps: [
        explain(
          'Poți **muta forma de bare** în sus pe grif și primești alt acord. Pentru forma E, numele vine de la **coarda Mi grosă**: căsuța 1 = F, căsuța 3 = G.',
          { visual: { kind: 'chordDiagram', chord: 'G', variant: 'barre' } },
        ),
        explain(
          '**Forma A** (ca Am) merge la fel, dar numele vine de la **coarda La**: căsuța 2 = B.',
          { visual: { kind: 'chordDiagram', chord: 'Bm', variant: 'barre' } },
        ),
        choice(
          'Forma E, cu bare în căsuța 5, este acordul…',
          ['A', 'B', 'D'],
          0,
          'Pe coarda Mi grosă, căsuța 5 este nota La: acordul A.',
        ),
        choice(
          'Forma A, cu bare în căsuța 3, este acordul…',
          ['C', 'D', 'Cm'],
          0,
          'Pe coarda La, căsuța 3 este nota Do: acordul C.',
        ),
      ],
      micExercise: playChords(
        `Cântă cele trei acorduri cu bare, fiecare de două ori: ${RANDOM_ROOTS[0]?.names}`,
        RANDOM_ROOTS[0]?.chords.flatMap((c) => [c, c]) ?? [],
        60,
      ),
      // The app picks the roots: one set of three barre chords at random each time.
      variants: RANDOM_ROOTS.map(({ chords, wrong, names }) => ({
        steps: [
          choice(
            'Ce acord arată desenul?',
            [chords[0], ...wrong],
            0,
            `Desenul arată acordul ${chords[0]}, cu bare.`,
            { prompt: { kind: 'chordDiagram', chord: chords[0], variant: 'barre' } },
          ),
        ],
        micExercise: playChords(
          `Cântă cele trei acorduri cu bare, fiecare de două ori: ${names}`,
          chords.flatMap((c) => [c, c]),
          60,
        ),
      })),
    },
    {
      id: 'C39',
      titleRo: 'Ciupit pe acorduri cu bare',
      summaryRo: 'Ciupești corzile la fel ca înainte',
      reviewFrom: ['C13', 'C24', 'C28', 'C38'],
      steps: [
        explain(
          'Mâna dreaptă ciupește **la fel** ca înainte: p-i-m-a. Se schimbă doar mâna stângă, care apasă bare-ul.',
          {
            visual: {
              kind: 'staff',
              events: ARPEGGIO_F,
              timeSig: '4/4',
              chords: ['F', null, null, null],
            },
            listen: { kind: 'sequence', events: ARPEGGIO_F, bpm: 60 },
          },
        ),
        explain('Și la **Bm** ciupești la fel: întâi coarda La, apoi coardele Sol, Si și Mi.', {
          visual: {
            kind: 'staff',
            events: ARPEGGIO_BM,
            timeSig: '4/4',
            chords: ['Bm', null, null, null],
          },
          listen: { kind: 'sequence', events: ARPEGGIO_BM, bpm: 60 },
        }),
        choice(
          'Ce se schimbă când ciupești un acord cu bare?',
          ['Doar mâna stângă', 'Degetele mâinii drepte', 'Totul'],
          0,
          'Mâna dreaptă rămâne la fel. Doar mâna stângă apasă alt acord.',
        ),
        tapRhythm('Bate ritmul ciupitului pe F, 2 măsuri', `${ARPEGGIO_F} ${ARPEGGIO_F}`, 60),
        tapChord('Atinge pe grif căsuțele pe care pui degetele pentru Bm', 'Bm'),
      ],
      micExercise: pickChords(
        'Ciupește acordurile una după alta: F – C – Bm – G, de două ori',
        ['F', 'C', 'Bm', 'G', 'F', 'C', 'Bm', 'G'],
        60,
      ),
    },
    {
      id: 'C40',
      titleRo: 'Imn cu acorduri cu bare',
      summaryRo: 'Cânți un imn cu ritm, apoi ciupit',
      kind: 'recap',
      reviewFrom: ['C36', 'C37', 'C38', 'C39'],
      steps: [
        explain(
          'Imnul „Aleluia” îl știi deja. Acum îl cânți **mai jos**, în Fa major, cu acordurile **F, B♭ și C**.',
          { visual: songStaff(5, 2, 5, -1) },
        ),
        choice(
          'Ce acord arată desenul?',
          ['B♭', 'B', 'Bm'],
          0,
          'B♭ se cântă cu bare în căsuța 1, cu forma A.',
          {
            prompt: { kind: 'chordDiagram', chord: 'Bb', variant: 'barre' },
          },
        ),
        choice(
          'Ce acorduri are imnul acum?',
          ['F, B♭, C', 'G, C, D', 'C, F, G'],
          0,
          'Același imn, cântat mai jos: F, B♭, C.',
        ),
        // First version: strummed.
        playChords('Prima variantă: cântă imnul cu ritm (lovituri)', ALELUIA_IN_F, 60, {
          value: '8',
          pattern: BASIC,
        }),
      ],
      micExercise: pickChords(
        'A doua variantă: ciupește același imn, corzile pe rând',
        ALELUIA_IN_F,
        60,
      ),
    },
  ],
})
