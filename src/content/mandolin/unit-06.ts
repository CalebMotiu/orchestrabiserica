/**
 * E8-06 — Mandolin unit 6: Diez, bemol și game (M24–M28). Every scale comes
 * from src/core/scales.ts (E3-03) through the helpers: none is typed by hand.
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
  upDown,
} from '../build'

const C_MAJOR = scaleNotes('C4')
const F_MAJOR = scaleNotes('F4')
const G_MAJOR = scaleNotes('G4')
const D_MAJOR = scaleNotes('D4')
const asQuarters = (notes: string[]) => line(notes, 'q')

export default defineUnit({
  id: 'unit-06',
  titleRo: 'Diez, bemol și game',
  lessons: [
    {
      id: 'M24',
      titleRo: 'Tonul și semitonul',
      summaryRo: 'O căsuță = semiton, două = ton, văzut pe grif',
      introduces: ['A#4'],
      reviewFrom: ['M10', 'M11'],
      steps: [
        explain('**Semitonul** e cea mai mică distanță: o căsuță. **Tonul** are două căsuțe.', {
          visual: {
            kind: 'fretboard',
            markers: onString(2, [0, 1, 2]),
            fretRange: [0, 4],
            showStaff: true,
          },
          animate: { positions: onString(2, [0, 1, 2]), bpm: 60 },
        }),
        explain('De la La la La{#} e un semiton (căsuța 1). De la La la Si e un ton (căsuța 2).'),
        choice('Câte căsuțe are un ton?', ['2', '1', '3'], 0, 'Un ton = două căsuțe.'),
        choice('Câte căsuțe are un semiton?', ['1', '2', '4'], 0, 'Un semiton = o căsuță.'),
        tapNote('Atinge nota un semiton mai sus de La, pe coarda La', 'A#4', {
          string: 2,
          fret: 1,
        }),
      ],
      micExercise: playNotes('Cântă un semiton, apoi un ton, de la La', 'A4:h A#4:h A4:h B4:h', 60),
    },
    {
      id: 'M25',
      titleRo: 'Diezul, bemolul, becarul',
      summaryRo: 'Ce fac alterațiile, Fa♯ și Si♭ pe grif, note enarmonice',
      introduces: ['F#4', 'Bb4'],
      reviewFrom: ['M24', 'M12'],
      steps: [
        explain(
          '**Diezul** ({#}) urcă nota cu un semiton, **bemolul** ({b}) o coboară cu un semiton. **Becarul** ({n}) anulează diezul sau bemolul.',
        ),
        explain(
          'La{#} și Si{b} sunt **aceeași notă**, cu două nume. Se numesc note **enarmonice**.',
          {
            visual: {
              kind: 'fretboard',
              markers: [{ string: 2, fret: 1, label: 'La♯ = Si♭' }],
              fretRange: [0, 4],
              showStaff: false,
            },
            listen: { kind: 'note', note: 'A#4' },
          },
        ),
        tapNote('Atinge Fa♯ pe coarda Re', 'F#4', { string: 1, fret: 4 }, { fretRange: [0, 6] }),
        tapNote('Atinge Si♭ pe coarda La', 'Bb4', { string: 2, fret: 1 }),
        readNotes('Citește notele cu alterații', ['F4', 'F#4', 'G4', 'A4', 'Bb4', 'B4'], 8, {
          accidentals: true,
        }),
        choice(
          'Care nume înseamnă aceeași notă cu La♯?',
          ['Si♭', 'Si♮', 'La♭'],
          0,
          'La♯ și Si♭ sunt enarmonice.',
        ),
      ],
      micExercise: playNotes(
        'Citește și cântă notele cu alterații',
        'F4:q F#4:q G4:q F#4:q A4:q Bb4:q B4:q Bb4:q',
        60,
      ),
    },
    {
      id: 'M26',
      titleRo: 'Construcția gamei majore',
      summaryRo: 'Formula ton-ton-semiton-ton-ton-ton-semiton',
      reviewFrom: ['M18', 'M24', 'M25'],
      steps: [
        explain(
          'Gama majoră are formula **ton–ton–semiton–ton–ton–ton–semiton**. Cu ea construiești o gamă de pe orice notă.',
          {
            visual: {
              kind: 'staff',
              events: asQuarters(C_MAJOR),
              timeSig: '4/4',
              showNoteLabels: true,
            },
            listen: { kind: 'sequence', events: asQuarters(C_MAJOR), bpm: 80 },
          },
        ),
        explain(
          'În Do major semitonurile sunt între **Mi–Fa** și **Si–Do**. Toate celelalte sunt tonuri.',
        ),
        choice(
          'Unde sunt semitonurile în gama Do major?',
          ['Mi–Fa și Si–Do', 'Do–Re și Re–Mi', 'Sol–La și La–Si'],
          0,
          'Semitonurile sunt între gradele 3–4 și 7–8.',
        ),
        {
          type: 'build',
          promptRo: 'Construiește gama Do major pe grif',
          task: { mode: 'scale', tonic: 'C4', scale: 'major', input: 'fretboard' },
        },
        {
          type: 'build',
          promptRo: 'Construiește gama Fa major pe grif (are Si♭)',
          task: { mode: 'scale', tonic: 'F4', scale: 'major', input: 'fretboard' },
        },
      ],
      micExercise: playNotes(
        'Cântă gama Do major pe care ai construit-o',
        `${asQuarters(C_MAJOR)} ${asQuarters(C_MAJOR.slice(1, -1).reverse())} C4:h`,
        70,
      ),
    },
    {
      id: 'M27',
      titleRo: 'Gamele Sol major și Re major',
      summaryRo: 'Fa♯ în Sol major; Fa♯ și Do♯ în Re major',
      introduces: ['F#5', 'C#5'],
      reviewFrom: ['M25', 'M26'],
      steps: [
        explain(
          '**Sol major** are un singur diez: **Fa{#}**. Formula e aceeași, deci Fa trebuie ridicat cu un semiton.',
          {
            visual: {
              kind: 'staff',
              events: asQuarters(G_MAJOR),
              key: 'G',
              timeSig: '4/4',
              showNoteLabels: true,
            },
            listen: { kind: 'sequence', events: asQuarters(G_MAJOR), bpm: 80 },
          },
        ),
        explain('**Re major** are doi dieze: **Fa{#}** și **Do{#}**.', {
          visual: {
            kind: 'staff',
            events: asQuarters(D_MAJOR),
            key: 'D',
            timeSig: '4/4',
            showNoteLabels: true,
          },
          listen: { kind: 'sequence', events: asQuarters(D_MAJOR), bpm: 80 },
        }),
        tapNote('Atinge Fa♯ pe coarda Mi (Sol major)', 'F#5', { string: 3, fret: 2 }),
        tapNote(
          'Atinge Do♯ pe coarda La (Re major)',
          'C#5',
          { string: 2, fret: 4 },
          { fretRange: [0, 6] },
        ),
        {
          type: 'build',
          promptRo: 'Construiește gama Sol major pe grif',
          task: { mode: 'scale', tonic: 'G4', scale: 'major', input: 'fretboard' },
        },
        choice('Câte dieze are Re major?', ['2', '1', '3'], 0, 'Fa♯ și Do♯.'),
        // Re major is played in a mic step of its own, Sol major is the final exercise.
        playNotes('Cântă gama Re major urcând și coborând', upDown(D_MAJOR), 60, '4/4', {
          key: 'D',
        }),
      ],
      micExercise: playNotes(
        'Cântă gama Sol major urcând și coborând',
        upDown(G_MAJOR),
        60,
        '4/4',
        { key: 'G' },
      ),
    },
    {
      id: 'M28',
      titleRo: 'Armura și gama Fa major',
      summaryRo: 'Alterațiile de la cheie, Si♭ în Fa major',
      reviewFrom: ['M26', 'M27'],
      steps: [
        explain(
          '**Armura** sunt alterațiile scrise după cheie. Ele se aplică **tuturor** notelor cu același nume, în toată piesa.',
          {
            visual: {
              kind: 'staff',
              events: asQuarters(F_MAJOR),
              key: 'F',
              timeSig: '4/4',
              showNoteLabels: true,
            },
            listen: { kind: 'sequence', events: asQuarters(F_MAJOR), bpm: 80 },
          },
        ),
        explain(
          '**Fa major** are un singur bemol: **Si{b}**. De aceea după cheie apare un singur bemol.',
        ),
        choice(
          'Ce alterație are armura lui Fa major?',
          ['Si♭', 'Fa♯', 'Do♯'],
          0,
          'Fa major are Si♭.',
        ),
        choice(
          'Armura are Si♭. Ce cânți când vezi nota Si pe portativ?',
          ['Si♭', 'Si', 'Nu cânți'],
          0,
          'Armura se aplică tuturor notelor Si, fără semn lângă notă.',
        ),
        readNotes('Citește notele în Fa major', F_MAJOR, 8, { key: 'F', accidentals: true }),
      ],
      // TODO(melody): replace with the short melody with key signature (Caleb sends it).
      micExercise: playNotes('Cântă gama Fa major, citită cu armura', upDown(F_MAJOR), 60, '4/4', {
        key: 'F',
      }),
    },
  ],
})
