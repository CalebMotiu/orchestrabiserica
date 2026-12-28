/**
 * E9-04 — Guitar unit 4: Acorduri noi și ciupit în 3/4 (C16–C20). E and A from
 * Em/Am, Dm, the 3/4 arpeggio p-i-m-a-m-i, the G string with whole notes and
 * rests, and a recap with the verse picked and the chorus strummed in one exercise.
 * Strings: 3 Sol (G3).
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
  playNotes,
  readNotes,
  tapChord,
  tapNote,
  tapRhythm,
  WALTZ_QUARTERS,
} from '../build'
import { chordsOf, melodyOf, NOAPTE, songStaff } from './songs'

const BASIC = ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'] as const
/** p-i-m-a-m-i on C: bass, Sol, Do, Mi, Do, Sol (sounding pitch). */
const ARPEGGIO_C = 'C3:8 G3:8 C4:8 E4:8 C4:8 G3:8'
/** The notes known by C19: the Mi and Si strings, plus Sol and La on the Sol string. */
const NOTES_LEARNED = ['G3', 'A3']

export default defineUnit({
  id: 'unit-04',
  titleRo: 'Acorduri noi și ciupit în 3/4',
  lessons: [
    {
      id: 'C16',
      titleRo: 'Acordurile E și A',
      summaryRo: 'E seamănă cu Em, A seamănă cu Am',
      reviewFrom: ['C4', 'C5', 'C12'],
      steps: [
        explain('**E** e ca Em, dar mai pui **încă un deget** pe coarda Sol, în căsuța 1.', {
          visual: { kind: 'chordDiagram', chord: 'E' },
          listen: { kind: 'chord', chord: 'E', strum: 'down' },
        }),
        explain(
          '**A** e ca Am, dar degetul de pe coarda Si **se mută în căsuța 2**, lângă celelalte două.',
          {
            visual: { kind: 'chordDiagram', chord: 'A' },
            listen: { kind: 'chord', chord: 'A', strum: 'down' },
          },
        ),
        diagramQuestion('E', ['Em', 'A']),
        diagramQuestion('A', ['Am', 'E']),
        choice(
          'Ce adaugi la Em ca să obții E?',
          ['Un deget pe coarda Sol, căsuța 1', 'Un deget pe coarda Mi subțire', 'Nimic'],
          0,
          'E este Em plus un deget pe coarda Sol, în căsuța 1.',
        ),
        tapChord('Atinge pe grif locurile unde pui degetele pentru A', 'A'),
      ],
      micExercise: playChords(
        'Cântă E – A – E – A cu ritmul pe care îl știi',
        ['E', 'A', 'E', 'A'],
        70,
        {
          value: '8',
          pattern: BASIC,
        },
      ),
    },
    {
      id: 'C17',
      titleRo: 'Acordul Dm',
      summaryRo: 'Cum arată și cum sună Dm',
      reviewFrom: ['C7', 'C16'],
      steps: [
        explain(
          '**Dm** (se citește „Re minor”) e ca D, dar degetul de pe coarda Sol trece pe coarda **Mi subțire**, în căsuța 1.',
          {
            visual: { kind: 'chordDiagram', chord: 'Dm' },
            listen: { kind: 'chord', chord: 'Dm', strum: 'down' },
          },
        ),
        explain(
          'Dm sună mai **trist și liniștit** decât D. Nu lovi cele două corzi groase, Mi și La.',
        ),
        diagramQuestion('Dm', ['D', 'Am']),
        choice('Ce acord auzi?', ['Dm', 'D', 'Am'], 0, 'Dm sună mai liniștit și mai trist.', {
          prompt: { kind: 'sound', sound: { kind: 'chord', chord: 'Dm', strum: 'down' } },
        }),
        tapChord('Atinge pe grif locurile unde pui degetele pentru Dm', 'Dm'),
      ],
      micExercise: playChords(
        'Cântă Dm – Am – E – Am cu ritmul pe care îl știi',
        ['Dm', 'Am', 'E', 'Am'],
        70,
        {
          value: '8',
          pattern: BASIC,
        },
      ),
    },
    {
      id: 'C18',
      titleRo: 'Notele pe rând, în 3/4',
      summaryRo: 'Cânți notele acordului pe rând, pentru colinde',
      reviewFrom: ['C13', 'C16', 'C17'],
      steps: [
        explain(
          '**3/4** înseamnă 3 timpi în fiecare măsură (grupul de timpi dintre liniile verticale): „1 și 2 și 3 și”. Multe colinde merg așa, legănat.',
          {
            visual: songStaff(10, 19, 22),
            listen: { kind: 'sequence', events: melodyOf(10, 19, 22), bpm: 70 },
          },
        ),
        explain(
          '**Arpegiu** = cânți notele acordului pe rând, nu toate odată. Aici, pe C: basul, apoi corzile Sol, Si, Mi, Si, Sol, cu degetele p-i-m-a-m-i (p = mare, i = arătător, m = mijlociu, a = inelar).',
          {
            visual: {
              kind: 'staff',
              events: ARPEGGIO_C,
              timeSig: '3/4',
              chords: ['C', null, null, null, null, null],
            },
            listen: { kind: 'sequence', events: ARPEGGIO_C, bpm: 70 },
          },
        ),
        choice(
          'Câte note cânți într-o măsură de arpegiu?',
          ['6', '3', '4'],
          0,
          'Șase note: 3 timpi, câte două note pe fiecare timp.',
        ),
        choice(
          'Cu ce deget începi fiecare măsură?',
          ['Cu degetul mare (p), pe bas', 'Cu inelarul (a)', 'Cu arătătorul (i)'],
          0,
          'Începi mereu cu degetul mare, pe coarda groasă (basul).',
        ),
        tapRhythm(
          'Bate ritmul arpegiului în 3/4, 2 măsuri',
          `${ARPEGGIO_C} ${ARPEGGIO_C}`,
          70,
          '3/4',
        ),
      ],
      micExercise: pickChords(
        'Cântă arpegiul pe C – G – Am în 3/4, câte o măsură',
        ['C', 'G', 'Am', 'C', 'G', 'Am'],
        70,
        '3/4',
      ),
    },
    {
      id: 'C19',
      titleRo: 'Coarda Sol, nota întreagă și pauzele',
      summaryRo: 'Notele Sol și La; nota de 4 timpi; pauzele',
      introduces: NOTES_LEARNED,
      reviewFrom: ['C14', 'C18'],
      steps: [
        explain(
          'Pe coarda **Sol** cânți două note: Sol (coarda liberă, fără deget) și La (căsuța 2).',
          {
            visual: {
              kind: 'fretboard',
              markers: [
                { string: 3, fret: 0 },
                { string: 3, fret: 2 },
              ],
              fretRange: [0, 4],
              showStaff: true,
            },
            animate: {
              positions: [
                { string: 3, fret: 0 },
                { string: 3, fret: 2 },
              ],
              bpm: 60,
            },
          },
        ),
        explain(
          '**Nota întreagă** ține 4 timpi. O **pauză** înseamnă liniște: nu cânți cât timp arată ea.',
          {
            visual: { kind: 'staff', events: 'A3:w r:h r:q r:q', timeSig: '4/4' },
          },
        ),
        explain('Uite începutul imnului „Sus în înălțime”. Se cântă pe corzile Sol, Si și Mi.', {
          visual: songStaff(2, 1, 4, -1),
          listen: { kind: 'sequence', events: melodyOf(2, 1, 4, -1), bpm: 60 },
        }),
        tapNote('Atinge nota La pe coarda Sol', 'A3', { string: 3, fret: 2 }),
        tapNote('Atinge nota Sol pe coarda Sol', 'G3', { string: 3, fret: 0 }),
        choice('Câți timpi ține nota întreagă?', ['4', '2', '1'], 0, 'Nota întreagă ține 4 timpi.'),
        readNotes('Citește notele de pe corzile Sol, Si și Mi', ['G3', 'A3', 'B3', 'E4'], 8),
      ],
      micExercise: playNotes(
        'Cântă începutul imnului, după notele scrise',
        melodyOf(2, 1, 4, -1),
        60,
      ),
    },
    {
      id: 'C20',
      titleRo: 'Ciupit și lovit în aceeași piesă',
      summaryRo: 'Strofa ciupită, refrenul cu lovituri',
      kind: 'recap',
      reviewFrom: ['C16', 'C17', 'C18', 'C19'],
      steps: [
        explain(
          'Multe imnuri se cântă în **două feluri**: la strofă **ciupești** corzile pe rând, la refren le **lovești** pe toate odată. Acordurile rămân aceleași.',
          { visual: patternStaff(['G', 'G', 'C', 'C'], 'q', WALTZ_QUARTERS, '3/4') },
        ),
        explain(
          'Azi cânți colindul „O noapte preasfințită”: 4 măsuri ciupite, apoi 4 cu o lovitură în jos pe fiecare timp.',
        ),
        diagramQuestion('Dm', ['D', 'E']),
        choice(
          'Câte lovituri în jos cânți într-o măsură de 3/4, una pe fiecare timp?',
          ['3', '4', '6'],
          0,
          'Trei: câte una pe fiecare timp.',
        ),
        tapRhythm(
          'Bate câte o lovitură în jos pe fiecare timp, 4 măsuri',
          'G2:q G2:q G2:q G2:q G2:q G2:q C3:q C3:q C3:q C3:q C3:q C3:q',
          70,
          '3/4',
          {
            picking: true,
          },
        ),
      ],
      micExercise: mixChords(
        'Strofa ciupită, refrenul lovit: G – G – C – C – G – G – C – C',
        chordsOf(NOAPTE, 7, 14),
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
        { value: 'q', pattern: WALTZ_QUARTERS },
        '3/4',
      ),
    },
  ],
})
