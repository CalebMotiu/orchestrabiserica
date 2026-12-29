/**
 * E9-06 — Guitar unit 6: Ritmuri pentru imnuri și acorduri cu septimă (C26–C30).
 * The 3/4 strum ↓ ↓↑ ↓↑ with the accent on 1, the seventh chords G7 A7 D7 E7 C7,
 * the alternating bass, accents on 2 and 4 with palm stops, and a full hymn.
 * Strings: 0 Mi grosă (G2).
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  mixChords,
  patternStaff,
  pickChords,
  playChords,
  tapChord,
  tapNote,
  tapRhythm,
  WALTZ,
} from '../build'
import { chordsOf, NOAPTE, songStaff } from './songs'

const QUARTERS = { value: 'q', pattern: ['down', 'down', 'down', 'down'] } as const
/** C28: bass – chord – other bass – chord, quarters (sounding pitch). */
const ALTERNATING_C = 'C3:q G3:q G2:q G3:q'
const ALTERNATING_G = 'G2:q D4:q D3:q D4:q'
/** The hymn rhythm ↓ ↓↑ ↓↑ as note events: a quarter, then four eighths. */
const WALTZ_BARS = (bass: string, n: number) =>
  Array.from({ length: n }, () => `${bass}:q ${bass}:8 ${bass}:8 ${bass}:8 ${bass}:8`).join(' ')

export default defineUnit({
  id: 'unit-06',
  titleRo: 'Ritmuri pentru imnuri și septime',
  lessons: [
    {
      id: 'C26',
      titleRo: 'Ritmul de 3/4',
      summaryRo: 'Loviturile ↓ ↓↑ ↓↑, mai tare pe timpul 1',
      reviewFrom: ['C11', 'C12', 'C18'],
      steps: [
        explain(
          'În 3/4 imnurile merg pe ritmul **↓ ↓↑ ↓↑**: o lovitură în jos, apoi de două ori câte una în jos și una în sus.',
          { visual: patternStaff(['G', 'D'], '8', WALTZ, '3/4') },
        ),
        explain(
          'Prima lovitură e **mai tare** (se numește accent): o dai mai apăsat, ca să se audă „1” din „1-2-3”.',
          { visual: songStaff(9, 1, 4, -1) },
        ),
        choice(
          'Pe ce timp lovești mai tare în 3/4?',
          ['Pe timpul 1', 'Pe timpul 2', 'Pe timpul 3'],
          0,
          'Lovești mai tare pe primul timp.',
        ),
        choice(
          'Câte lovituri are o măsură ↓ ↓↑ ↓↑?',
          ['5', '3', '6'],
          0,
          '1 + 2 + 2 = 5 lovituri.',
        ),
        tapRhythm('Bate ritmul ↓ ↓↑ ↓↑ pe acordul G, 2 măsuri', WALTZ_BARS('G2', 2), 70, '3/4'),
      ],
      micExercise: playChords(
        'Cântă începutul imnului „O Mântuitorule” cu ritmul ↓ ↓↑ ↓↑',
        [...chordsOf(9, 1, 7), ...chordsOf(9, 9, 9)],
        70,
        { value: '8', pattern: WALTZ },
        '3/4',
      ),
    },
    {
      id: 'C27',
      titleRo: 'Acorduri cu cifra 7',
      summaryRo: 'G7, A7, D7, E7, C7: cum sună și cum arată',
      reviewFrom: ['C7', 'C8', 'C16'],
      steps: [
        explain(
          'Un acord cu **7** (D7, G7…) are o notă în plus. Sună **neterminat**, ca și cum ar **aștepta** alt acord.',
          {
            visual: { kind: 'chordDiagram', chord: 'D7' },
            listen: { kind: 'chord', chord: 'D7', strum: 'down' },
          },
        ),
        explain(
          'Acordurile **G7, A7, D7, E7, C7** sunt ca G, A, D, E, C, dar cu un deget mutat sau adăugat.',
          { visual: { kind: 'chordDiagram', chord: 'G7' } },
        ),
        diagramQuestion('D7', ['D', 'Dm']),
        diagramQuestion('G7', ['G', 'C7']),
        diagramQuestion('E7', ['E', 'Em']),
        choice('Ce acord auzi?', ['D7', 'D', 'Dm'], 0, 'D7 sună mai neterminat decât D.', {
          prompt: { kind: 'sound', sound: { kind: 'chord', chord: 'D7', strum: 'down' } },
        }),
        tapChord('Atinge pe grif locurile unde pui degetele pentru A7', 'A7'),
      ],
      micExercise: playChords('Cântă D – D7 – G – G', ['D', 'D7', 'G', 'G'], 70, {
        value: '8',
        pattern: ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'],
      }),
    },
    {
      id: 'C28',
      titleRo: 'Basul pe două corzi',
      summaryRo: 'Degetul mare cântă pe rând două corzi groase',
      introduces: ['G2'],
      reviewFrom: ['C13', 'C18', 'C24'],
      steps: [
        explain(
          '**Bas alternant** = degetul mare cântă pe rând două corzi groase. La C: coarda La, apoi Mi groasă; la G: Mi groasă, apoi Re.',
          {
            visual: {
              kind: 'staff',
              events: ALTERNATING_C,
              timeSig: '4/4',
              chords: ['C', null, null, null],
            },
            listen: { kind: 'sequence', events: ALTERNATING_C, bpm: 70 },
          },
        ),
        explain(
          'Între două note de bas, celelalte degete cântă acordul. Repeți aceeași mișcare în fiecare măsură.',
          {
            visual: {
              kind: 'staff',
              events: ALTERNATING_G,
              timeSig: '4/4',
              chords: ['G', null, null, null],
            },
            listen: { kind: 'sequence', events: ALTERNATING_G, bpm: 70 },
          },
        ),
        choice(
          'Ce înseamnă „bas alternant”?',
          [
            'Basul trece de pe o coardă groasă pe alta',
            'Basul rămâne mereu pe aceeași coardă',
            'Nu mai cânți basul',
          ],
          0,
          'Degetul mare trece de pe o coardă groasă pe alta, pe rând.',
        ),
        tapNote('Atinge al doilea bas al lui C: Sol pe coarda Mi grosă', 'G2', {
          string: 0,
          fret: 3,
        }),
        tapNote('Atinge primul bas al lui C: Do pe coarda La', 'C3', { string: 1, fret: 3 }),
        tapRhythm(
          'Bate ritmul de bas alternant pe C, 2 măsuri',
          `${ALTERNATING_C} ${ALTERNATING_C}`,
          70,
        ),
      ],
      micExercise: pickChords('Ciupește C și G cu bas alternant', ['C', 'G', 'C', 'G'], 70),
    },
    {
      id: 'C29',
      titleRo: 'Lovituri mai tari și oprirea sunetului',
      summaryRo: 'Mai tare pe timpii 2 și 4; oprești corzile cu palma',
      reviewFrom: ['C12', 'C26', 'C27'],
      steps: [
        explain(
          'În multe cântări lovești **mai tare** pe timpii **2 și 4**, iar pe 1 și 3 mai încet.',
          { visual: patternStaff(['G', 'C'], 'q', ['down', 'down', 'down', 'down']) },
        ),
        explain(
          'Cu **palma** dreaptă atingi ușor corzile, lângă locul unde se prind de corpul chitării, și le **oprești**. Așa ritmul sună scurt și clar.',
        ),
        choice(
          'Pe ce timpi lovești mai tare?',
          ['2 și 4', '1 și 3', 'Pe toți la fel'],
          0,
          'Lovești mai tare pe timpii 2 și 4.',
        ),
        choice(
          'Cu ce oprești sunetul corzilor?',
          ['Cu palma dreaptă', 'Cu degetul mare stâng', 'Cu bărbia'],
          0,
          'Palma dreaptă stă ușor pe corzi, aproape de corpul chitării.',
        ),
        tapRhythm(
          'Bate câte o lovitură pe timp: G – C – D – G',
          'G2:q G2:q G2:q G2:q C3:q C3:q C3:q C3:q D3:q D3:q D3:q D3:q G2:q G2:q G2:q G2:q',
          70,
        ),
      ],
      micExercise: playChords(
        'Cântă „Aleluia”, mai tare pe timpii 2 și 4',
        chordsOf(5, 2, 9),
        70,
        QUARTERS,
      ),
    },
    {
      id: 'C30',
      titleRo: 'Imn complet',
      summaryRo: 'Tot ce ai învățat, într-un singur imn',
      kind: 'recap',
      reviewFrom: ['C26', 'C27', 'C28', 'C29'],
      steps: [
        explain(
          'Imnul „O noapte preasfințită” are tot ce ai învățat: ritmul în **3/4**, acordul **D7** și strofe ciupite.',
          { visual: patternStaff(['G', 'Am', 'D7', 'G'], '8', WALTZ, '3/4') },
        ),
        explain(
          'Cânți 4 măsuri ciupite, apoi 4 cu ritmul ↓ ↓↑ ↓↑. Stelele le primești pentru ambele părți.',
        ),
        diagramQuestion('D7', ['D', 'Dm']),
        diagramQuestion('Am', ['A', 'Em'], undefined, 'Ce acord vine după cele două măsuri de G?'),
        choice(
          'Ce ritm cânți în 3/4?',
          ['↓ ↓↑ ↓↑', '↓ ↓ ↓ ↓', '↓↑ ↓↑ ↓↑ ↓↑'],
          0,
          'În 3/4: ↓ ↓↑ ↓↑.',
        ),
        tapRhythm('Bate ritmul imnului pe acordul G, 2 măsuri', WALTZ_BARS('G2', 2), 70, '3/4'),
      ],
      micExercise: mixChords(
        'Imnul întreg: 4 măsuri ciupite, 4 cu ritmul ↓ ↓↑ ↓↑',
        chordsOf(NOAPTE, 15, 22),
        [
          'fingerpicking',
          'fingerpicking',
          'fingerpicking',
          'fingerpicking',
          'strum',
          'strum',
          'strum',
          'strum',
        ],
        70,
        { value: '8', pattern: WALTZ },
        '3/4',
      ),
    },
  ],
})
