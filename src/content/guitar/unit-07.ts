/**
 * E9-07 — Guitar unit 7: Treptele muzicale (C31–C35). Tone, semitone, sharp and
 * flat on the guitar; the major scale and degrees I–VII; the chords on each degree;
 * degrees in G and D major; a recap labelling the degrees of a hymn. Scales and
 * chord/degree data come from E3-03 and E3-04, never typed by hand.
 */
import { diatonicChords } from '@/core/chords'
import { format, nameRo, parse } from '@/core/pitch'
import { parseKey } from '@/core/scales'
import { defineUnit } from '@/features/lessons/schema'
import {
  choice,
  explain,
  keyScale,
  onString,
  playChords,
  playNotes,
  readNotes,
  tapNote,
  upDown,
} from '../build'
import { chordsOf, songStaff } from './songs'

const BASIC = ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'] as const

/** Chord symbols of the triads on degrees `degrees` (1-based) of a key. */
const onDegrees = (key: string, degrees: readonly number[]): string[] => {
  const all = diatonicChords(parseKey(key))
  return degrees.map((d) => {
    const found = all[d - 1]
    if (!found) throw new RangeError(`no degree ${d} in ${key}`)
    return found.symbol
  })
}
const romanOn = (key: string, degree: number): string =>
  diatonicChords(parseKey(key))[degree - 1]?.roman ?? '?'
/** 'I = C, ii = Dm, …' for the degrees given. */
const legend = (key: string, degrees: readonly number[]): string =>
  degrees.map((d) => `**${romanOn(key, d)}** = ${onDegrees(key, [d])[0]}`).join(', ')
/** Romanian name of the scale degree `n` (1-based) of a key. */
const degreeName = (key: string, n: number): string =>
  nameRo(parse(keyScale(key, 3)[n - 1] ?? 'C3'))
/** Chord symbol list without repeats, in order. */
const unique = (chords: readonly string[]): string[] => [...new Set(chords)]

const G_SCALE = keyScale('G', 3)
const G_NOTES = G_SCALE.map((n) => format(parse(n)))
const IVV = (key: string) => onDegrees(key, [1, 4, 5, 1])

export default defineUnit({
  id: 'unit-07',
  titleRo: 'Treptele muzicale',
  lessons: [
    {
      id: 'C31',
      titleRo: 'Ton, semiton, diez, bemol',
      summaryRo: 'Cât de departe sunt două note pe grif',
      introduces: ['F#4', 'Bb3'],
      reviewFrom: ['C14', 'C19', 'C22'],
      steps: [
        explain(
          '**Semiton** = cea mai mică distanță dintre două note: o căsuță. **Ton** = două căsuțe.',
          {
            visual: {
              kind: 'fretboard',
              markers: onString(5, [0, 1, 2, 3]),
              fretRange: [0, 4],
              showStaff: true,
            },
          },
        ),
        explain(
          '**Diezul** ({#}) urcă nota o căsuță, **bemolul** ({b}) o coboară o căsuță. Fa{#} e în căsuța 2 pe coarda Mi subțire.',
        ),
        explain(
          'Fa{#} și Sol{b} sunt **aceeași căsuță**, cu două nume. Spunem că sunt „note enarmonice”.',
        ),
        choice(
          'Între Mi și Fa e…',
          ['un semiton', 'un ton', 'două tonuri'],
          0,
          'Mi și Fa sunt la o căsuță distanță: un semiton.',
        ),
        choice(
          'Între Fa și Sol e…',
          ['un ton', 'un semiton', 'trei semitonuri'],
          0,
          'Fa și Sol sunt la două căsuțe distanță: un ton.',
        ),
        tapNote('Atinge Fa♯ pe coarda Mi subțire', 'F#4', { string: 5, fret: 2 }),
        tapNote('Atinge Si♭ pe coarda Sol', 'Bb3', { string: 3, fret: 3 }),
        choice(
          'Fa♯ și Sol♭ sunt…',
          ['aceeași notă, cu două nume', 'două note diferite', 'aceeași notă în alte octave'],
          0,
          'Da, e aceeași căsuță pe grif, doar cu alt nume.',
        ),
      ],
      micExercise: playNotes(
        'Cântă pe chitară notele: Fa♯, Si♭, Si♭, Fa♯',
        'F#4:h Bb3:h Bb3:h F#4:h',
        60,
      ),
    },
    {
      id: 'C32',
      titleRo: 'Gama majoră și treptele I–VII',
      summaryRo: 'Cum se construiește o gamă și cum numărăm notele ei',
      reviewFrom: ['C23', 'C31'],
      steps: [
        explain(
          'Gama majoră se cântă după **T-T-S-T-T-T-S** (T = ton, S = semiton). Cu formula asta, orice gamă sună „majoră”.',
          {
            visual: {
              kind: 'staff',
              events: G_SCALE.map((n) => `${n}:q`).join(' '),
              key: 'G',
              timeSig: '4/4',
              showNoteLabels: true,
            },
          },
        ),
        explain(
          '**Treapta** = numărul notei în gamă: I, II, III… VII. În Sol major, treapta I e Sol, iar treapta VII e Fa{#}.',
        ),
        {
          type: 'build',
          promptRo: 'Atinge pe grif notele gamei Sol major, una câte una, în sus',
          task: {
            mode: 'scale',
            tonic: 'G3',
            scale: 'major',
            input: 'fretboard',
            fretRange: [0, 4],
          },
        },
        choice(
          'Care e formula gamei majore?',
          ['T-T-S-T-T-T-S', 'T-S-T-T-S-T-T', 'S-S-T-T-T-S-T'],
          0,
          'Formula e T-T-S-T-T-T-S.',
        ),
        choice(
          'Care e nota de pe treapta a V-a în Sol major?',
          [degreeName('G', 5), degreeName('G', 4), degreeName('G', 6)],
          0,
          `A cincea notă din gama Sol major este ${degreeName('G', 5)}.`,
        ),
        readNotes('Citește notele gamei Sol major de pe portativ', G_NOTES, 8, { key: 'G' }),
      ],
      micExercise: playNotes('Cântă gama Sol major, o notă după alta', upDown(G_SCALE), 60, '4/4', {
        key: 'G',
      }),
    },
    {
      id: 'C33',
      titleRo: 'Acordurile pe trepte',
      summaryRo: 'Pe fiecare notă din gamă poți construi un acord',
      reviewFrom: ['C16', 'C17', 'C32'],
      steps: [
        explain(
          `Pe **fiecare treaptă** (număr din gamă) poți construi un acord. În Do major: ${legend('C', [1, 2, 3, 4, 5, 6])}.`,
        ),
        explain(
          'Treptele **I, IV, V** dau acorduri **majore** (sunet luminos). Treptele **ii, iii, vi** dau acorduri **minore** (sunet mai trist).',
        ),
        {
          type: 'build',
          promptRo: 'Scrie numărul treptei pentru fiecare acord din Do major',
          task: { mode: 'degrees', key: 'C', chords: onDegrees('C', [1, 2, 3, 5, 6]) },
        },
        choice(
          'Ce acord e pe treapta V în Do major?',
          [
            onDegrees('C', [5])[0] ?? 'G',
            onDegrees('C', [2])[0] ?? 'Dm',
            onDegrees('C', [6])[0] ?? 'Am',
          ],
          0,
          `Pe treapta V în Do major e acordul ${onDegrees('C', [5])[0]}.`,
        ),
        choice(
          'Acordul de pe treapta vi este…',
          ['minor', 'major', 'micșorat'],
          0,
          `Acordul de pe treapta vi (${onDegrees('C', [6])[0]}) este minor.`,
        ),
      ],
      // F (IV) needs a barre, taught in unit 8: this exercise plays the other degrees.
      micExercise: playChords(
        'Cântă acordurile de pe treptele I, ii, iii, V și vi din Do major (treapta IV, adică F, o înveți în unitatea 8)',
        onDegrees('C', [1, 2, 3, 5, 6]),
        60,
      ),
    },
    {
      id: 'C34',
      titleRo: 'Treptele în Sol și Re major',
      summaryRo: 'Aceleași trepte, în alte game',
      reviewFrom: ['C27', 'C32', 'C33'],
      steps: [
        explain(`În **Sol major**: ${legend('G', [1, 2, 3, 4, 5, 6])}.`),
        explain(`În **Re major**: ${legend('D', [1, 2, 3, 4, 5, 6])}.`),
        {
          type: 'build',
          promptRo: 'Scrie numărul treptei pentru fiecare acord din Sol major',
          task: { mode: 'degrees', key: 'G', chords: onDegrees('G', [1, 2, 4, 5, 6]) },
        },
        {
          type: 'build',
          promptRo: 'Scrie numărul treptei pentru fiecare acord din Re major',
          task: { mode: 'degrees', key: 'D', chords: onDegrees('D', [1, 2, 4, 5]) },
        },
        choice(
          'Ce acord e pe treapta V în Re major?',
          [
            onDegrees('D', [5])[0] ?? 'A',
            onDegrees('D', [4])[0] ?? 'G',
            onDegrees('D', [1])[0] ?? 'D',
          ],
          0,
          `Pe treapta V în Re major e acordul ${onDegrees('D', [5])[0]}.`,
        ),
        choice(
          'Care sunt acordurile de pe treptele I, IV și V în Sol major?',
          [IVV('G').slice(0, 3).join(', '), IVV('D').slice(0, 3).join(', '), 'Em, Am, C'],
          0,
          `Pe treptele I, IV și V din Sol major sunt: ${IVV('G').slice(0, 3).join(', ')}.`,
        ),
      ],
      micExercise: playChords(
        'Cântă acordurile de pe treptele I–IV–V–I în Sol major, apoi în Re major',
        [...IVV('G'), ...IVV('D')],
        60,
      ),
    },
    {
      id: 'C35',
      titleRo: 'Treptele într-un colind',
      summaryRo: 'Pui numărul treptei sub acordurile unui colind',
      kind: 'recap',
      reviewFrom: ['C31', 'C32', 'C33', 'C34'],
      steps: [
        explain(
          `Fiecare acord din colindul „Pentru soare” are un număr de treaptă, în Sol major: ${legend('G', [1, 4, 5])}.`,
          { visual: songStaff(18, 2, 5, -1) },
        ),
        {
          type: 'build',
          promptRo: 'Scrie numărul treptei pentru fiecare acord din colind',
          task: { mode: 'degrees', key: 'G', chords: unique(chordsOf(18, 2, 9)) },
        },
        choice(
          'Pe ce treaptă e acordul D în Sol major?',
          [romanOn('G', 5), romanOn('G', 4), romanOn('G', 1)],
          0,
          `În Sol major, D e pe treapta ${romanOn('G', 5)}.`,
        ),
        choice(
          'Ce rămâne la fel când cânți în altă gamă?',
          ['Numerele treptelor', 'Numele acordurilor', 'Degetele'],
          0,
          'Numerele treptelor rămân la fel. Se schimbă doar numele acordurilor.',
        ),
      ],
      micExercise: playChords(
        'Cântă acordurile colindului „Pentru soare”: G – C – D',
        chordsOf(18, 2, 9),
        60,
        {
          value: '8',
          pattern: BASIC,
        },
      ),
    },
  ],
})
