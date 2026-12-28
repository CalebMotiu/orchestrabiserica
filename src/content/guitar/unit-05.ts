/**
 * E9-05 — Guitar unit 5: Partida de orchestră (C21–C25). Eighths, dotted notes and
 * ties; the D and A strings; the C major scale in the first position; melody with
 * bass under a chord symbol; a short orchestra part read as notes. Notes are
 * sounding pitch (written an octave higher on the guitar).
 * Strings: 1 La (A2), 2 Re (D3).
 */
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  diagramQuestion,
  explain,
  onString,
  pickChords,
  playNotes,
  readNotes,
  scaleNotes,
  tapNote,
  tapRhythm,
  upDown,
} from '../build'
import { chordsOf, melodyOf, songStaff } from './songs'

const LOW_NOTES = ['A2', 'B2', 'C3', 'D3', 'E3', 'F3']
/** C21's drill on one note: dotted quarter, eighths, a tie across the bar line. */
const RHYTHM_G = 'G3:q. G3:8 G3:q G3:q G3:8 G3:8 G3:8 G3:8 G3:h G3:q G3:q G3:q G3:q~ G3:h G3:q G3:q'

export default defineUnit({
  id: 'unit-05',
  titleRo: 'Partida de orchestră',
  lessons: [
    {
      id: 'C21',
      titleRo: 'Jumătăți de timp, punct și linie curbă',
      summaryRo: 'Numărăm „1 și 2 și”; nota cu punct',
      reviewFrom: ['C11', 'C19'],
      steps: [
        explain(
          'O **optime** e o notă scurtă: ține **jumătate de timp**. Două optimi încap într-un timp: numeri „1 **și** 2 **și** 3 **și** 4 **și**”.',
          { visual: { kind: 'staff', events: 'G3:8 G3:8 G3:8 G3:8 G3:q G3:q', timeSig: '4/4' } },
        ),
        explain(
          'Un **punct** lângă notă o face mai lungă. **Pătrimea** (1 timp) cu punct ține **1 timp și jumătate**.',
          { visual: { kind: 'staff', events: 'G3:q. G3:8 G3:h', timeSig: '4/4' } },
        ),
        explain(
          'O **linie curbă** între două note la fel le leagă. Cânți **o singură dată** și ții sunetul cât țin amândouă.',
          {
            visual: {
              kind: 'staff',
              events: 'G3:q G3:q G3:q G3:q~ G3:h G3:q G3:q',
              timeSig: '4/4',
            },
          },
        ),
        choice(
          'Cât ține pătrimea cu punct?',
          ['1 timp și jumătate', '2 timpi', '1 timp'],
          0,
          '1 timp plus încă jumătate de timp.',
        ),
        choice(
          'Ce faci când două note la fel sunt legate cu o linie curbă?',
          ['Cânți o singură dată și ții sunetul', 'Cânți de două ori', 'Nu cânți deloc'],
          0,
          'Notele legate se aud ca un singur sunet lung.',
        ),
        tapRhythm(
          'Bate ritmul cu punct, 2 măsuri',
          'G3:q. G3:8 G3:q G3:q G3:q. G3:8 G3:q G3:q',
          70,
        ),
      ],
      micExercise: playNotes('Cântă ritmul scris, toate notele pe Sol', RHYTHM_G, 70),
    },
    {
      id: 'C22',
      titleRo: 'Corzile Re și La',
      summaryRo: 'Re, Mi, Fa pe coarda Re; La, Si, Do pe coarda La',
      introduces: LOW_NOTES,
      reviewFrom: ['C14', 'C19', 'C21'],
      steps: [
        explain('Pe coarda **Re** cânți: Re (liberă, fără deget), Mi (căsuța 2), Fa (căsuța 3).', {
          visual: {
            kind: 'fretboard',
            markers: onString(2, [0, 2, 3]),
            fretRange: [0, 4],
            showStaff: true,
          },
          animate: { positions: onString(2, [0, 2, 3]), bpm: 60 },
        }),
        explain('Pe coarda **La** cânți: La (liberă, fără deget), Si (căsuța 2), Do (căsuța 3).', {
          visual: {
            kind: 'fretboard',
            markers: onString(1, [0, 2, 3]),
            fretRange: [0, 4],
            showStaff: true,
          },
          animate: { positions: onString(1, [0, 2, 3]), bpm: 60 },
        }),
        tapNote('Atinge nota Fa pe coarda Re', 'F3', { string: 2, fret: 3 }),
        tapNote('Atinge nota Si pe coarda La', 'B2', { string: 1, fret: 2 }),
        tapNote('Atinge nota Re pe coarda Re liberă', 'D3', { string: 2, fret: 0 }),
        readNotes('Citește notele corzilor Re și La', LOW_NOTES, 8),
      ],
      micExercise: playNotes('Cântă melodia scrisă, pe corzile groase', melodyOf(1, 2, 7, -2), 60),
    },
    {
      id: 'C23',
      titleRo: 'Gama Do major',
      summaryRo: 'Do-Re-Mi-Fa-Sol-La-Si-Do pe grif',
      reviewFrom: ['C14', 'C19', 'C22'],
      steps: [
        explain(
          '**Gama Do major** e șirul de note Do-Re-Mi-Fa-Sol-La-Si-Do, una după alta. O începi pe coarda La, în căsuța 3.',
          {
            visual: {
              kind: 'staff',
              events: upDown(scaleNotes('C3')).split(' ').slice(0, 8).join(' '),
              timeSig: '4/4',
            },
            listen: { kind: 'sequence', events: upDown(scaleNotes('C3')), bpm: 60 },
          },
        ),
        explain('Urci pe corzile La, Re, Sol și Si. Apoi cobori înapoi, pe același drum.'),
        {
          type: 'build',
          promptRo: 'Atinge pe grif notele gamei Do major, începând cu Do de pe coarda La',
          task: {
            mode: 'scale',
            tonic: 'C3',
            scale: 'major',
            input: 'fretboard',
            fretRange: [0, 4],
          },
        },
        choice(
          'Care e a cincea notă din gama Do major?',
          ['Sol', 'Fa', 'La'],
          0,
          'Do, Re, Mi, Fa, **Sol**: a cincea notă e Sol.',
        ),
        readNotes('Citește note din gama Do major', scaleNotes('C3'), 8),
      ],
      micExercise: playNotes(
        'Cântă gama Do major, urcând și coborând',
        upDown(scaleNotes('C3')),
        60,
      ),
    },
    {
      id: 'C24',
      titleRo: 'Melodie și bas împreună',
      summaryRo: 'Degetul mare cântă basul, celelalte degete melodia',
      reviewFrom: ['C13', 'C18', 'C22'],
      steps: [
        explain(
          'Când ciupești, **degetul mare** cântă **basul** (nota groasă a acordului), iar celelalte degete cântă **melodia**.',
          {
            visual: songStaff(3, 1, 4, -1),
            listen: { kind: 'sequence', events: melodyOf(3, 1, 4, -1), bpm: 70 },
          },
        ),
        explain(
          'Acordul scris deasupra notelor îți arată ce bas cânți: la G coarda Sol, la C coarda La.',
        ),
        choice(
          'Ce cântă degetul mare când ciupești?',
          ['Basul acordului', 'Melodia', 'Nimic'],
          0,
          'Degetul mare cântă basul, celelalte degete cântă melodia.',
        ),
        choice(
          'Unde stă melodia față de bas?',
          ['Deasupra, pe corzile subțiri', 'Dedesubt, pe corzile groase', 'Pe aceeași coardă'],
          0,
          'Melodia se cântă pe corzile subțiri, deasupra basului.',
        ),
        diagramQuestion('Am', ['A', 'Em'], undefined, 'Ce acord cânți în măsura 6 a colindului?'),
      ],
      micExercise: pickChords(
        'Ciupește colindul: basul cu degetul mare, apoi acordurile G – G – C – D – G – Am – C – G',
        chordsOf(3, 1, 8),
        70,
      ),
    },
    {
      id: 'C25',
      titleRo: 'Ce cânt eu în orchestră',
      summaryRo: 'Când cânți note și când cânți acorduri',
      kind: 'recap',
      reviewFrom: ['C21', 'C22', 'C23', 'C24'],
      steps: [
        explain(
          'În orchestră primești o foaie cu ce cânți tu (se numește **partidă**). Când vezi **note**, cânți exact notele scrise.',
          { visual: songStaff(1, 1, 4, -1) },
        ),
        explain(
          'Când vezi **doar un acord** (G, C, Am), cânți acordul în ritmul piesei. Pe aceeași foaie pot fi și note, și acorduri.',
        ),
        choice(
          'Pe foaie vezi doar acordul „Am”, fără note. Ce cânți?',
          ['Acordul Am, în ritmul piesei', 'O notă la alegere', 'Nimic'],
          0,
          'Un acord scris singur se cântă ca acord.',
        ),
        choice(
          'Pe foaie vezi note, cu G deasupra. Ce cânți?',
          ['Notele scrise', 'Doar acordul G', 'Gama Do major'],
          0,
          'Cânți notele scrise. Acordul de deasupra doar te ajută.',
        ),
        readNotes('Citește notele de pe foaia ta', ['G3', 'A3', 'B3', 'C4', 'D4', 'E4'], 8),
      ],
      micExercise: playNotes(
        'Cântă foaia ta: începutul imnului „Domnul e bun”',
        melodyOf(1, 1, 8, -1),
        60,
      ),
    },
  ],
})
