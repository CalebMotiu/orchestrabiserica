/**
 * E9-09 — Guitar unit 9: Cântă în orice gamă (C41–C45). I–IV–V–I in C, G, D, A, E;
 * I–vi–IV–V and ii–V–I; transposition; the capo; the final exam: a hymn strummed
 * and picked, in a key the app picks at random from two (awards "Chitarist").
 * Every chord comes from E3-04 (diatonic chords, transposition), not from memory.
 */
import { diatonicChords, transposeProgression } from '@/core/chords'
import { parseKey } from '@/core/scales'
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, pickChords, playChords } from '../build'
import { chordsOf, songStaff } from './songs'

const BASIC = ['down', 'ghost', 'down', 'up', 'ghost', 'up', 'down', 'up'] as const

/** Chord symbols on the given degrees (1-based) of a major key. */
const onDegrees = (key: string, degrees: readonly number[]): string[] => {
  const all = diatonicChords(parseKey(key))
  return degrees.map((d) => all[d - 1]?.symbol ?? '?')
}
const roman = (key: string, degree: number): string =>
  diatonicChords(parseKey(key))[degree - 1]?.roman ?? '?'
/** Romanian name of a major key: 'G' → 'Sol major'. */
const KEY_NAMES: Record<string, string> = {
  C: 'Do major',
  G: 'Sol major',
  D: 'Re major',
  A: 'La major',
  E: 'Mi major',
}
const KEYS = ['C', 'G', 'D', 'A', 'E'] as const
const IVV = (key: string) => onDegrees(key, [1, 4, 5, 1])
const unique = (chords: readonly string[]): string[] => [...new Set(chords)]

/** C42: progression × key, one picked at random each time. */
const PROGRESSIONS = [
  { name: 'I–vi–IV–V', degrees: [1, 6, 4, 5] },
  { name: 'ii–V–I', degrees: [2, 5, 1, 1] },
] as const
const C42_VARIANTS = PROGRESSIONS.flatMap((p) =>
  (['C', 'G', 'D'] as const).map((key) => ({ ...p, key })),
)

/** C43: "Dumnezeu e dragoste" (bars 2–9, in C) moved to G with E3-04. */
const C_VERSION = chordsOf(23, 2, 9)
const G_VERSION = transposeProgression(C_VERSION, parseKey('C'), parseKey('G'))

/** C45: the exam hymn in each allowed key (two song files). */
const EXAM_KEYS = [
  { key: 'Sol major', title: '„Pentru soare”', chords: chordsOf(18, 2, 9) },
  { key: 'Re major', title: '„Aș vrea să fiu ca înger”', chords: chordsOf(34, 6, 13) },
] as const

export default defineUnit({
  id: 'unit-09',
  titleRo: 'Cântă în orice gamă',
  lessons: [
    {
      id: 'C41',
      titleRo: 'I–IV–V–I în cinci game',
      summaryRo: 'Aceeași serie de acorduri, în cinci game',
      reviewFrom: ['C33', 'C34'],
      steps: [
        explain(
          `**I–IV–V–I** = o serie de patru acorduri, după numărul treptei. În Do major: ${IVV('C').join(' – ')}.`,
        ),
        explain(
          `În Sol major: ${IVV('G').join(' – ')}. În Re major: ${IVV('D').join(' – ')}. **Numerele rămân**, se schimbă doar acordurile.`,
        ),
        {
          type: 'build',
          promptRo: 'Mută acordurile treptelor I, IV, V din Do major în La major',
          task: {
            mode: 'transpose',
            fromKey: 'C',
            toKey: 'A',
            chords: onDegrees('C', [1, 4, 5]),
          },
        },
        choice(
          'Care sunt acordurile treptelor I, IV, V în La major?',
          [onDegrees('A', [1, 4, 5]).join(', '), IVV('G').slice(0, 3).join(', '), 'A, B, C'],
          0,
          `În La major, treptele I, IV, V sunt: ${onDegrees('A', [1, 4, 5]).join(', ')}.`,
        ),
      ],
      micExercise: playChords(`Cântă seria I–IV–V–I în ${KEY_NAMES.C}`, IVV('C'), 60),
      // The app asks for one of the five keys at random.
      variants: KEYS.map((key) => ({
        steps: [
          choice(
            `În ${KEY_NAMES[key]}, ce acord e pe treapta V?`,
            [
              onDegrees(key, [5])[0] ?? '',
              onDegrees(key, [4])[0] ?? '',
              onDegrees(key, [2])[0] ?? '',
            ],
            0,
            `Pe treapta V în ${KEY_NAMES[key]} e acordul ${onDegrees(key, [5])[0]}.`,
          ),
        ],
        micExercise: playChords(`Cântă seria I–IV–V–I în ${KEY_NAMES[key]}`, IVV(key), 60),
      })),
    },
    {
      id: 'C42',
      titleRo: 'I–vi–IV–V și ii–V–I',
      summaryRo: 'Două serii de acorduri foarte des folosite în imnuri',
      reviewFrom: ['C33', 'C34', 'C41'],
      steps: [
        explain(
          `**I–vi–IV–V** apare în multe imnuri. În Do major: ${onDegrees('C', [1, 6, 4, 5]).join(' – ')}.`,
        ),
        explain(
          `**ii–V–I** se termină „acasă”, pe acordul I. În Do major: ${onDegrees('C', [2, 5, 1]).join(' – ')}.`,
        ),
        choice(
          'Care serie are treptele ii, V, I?',
          ['ii–V–I', 'I–vi–IV–V', 'I–IV–V–I'],
          0,
          'ii–V–I: treapta a doua, a cincea, apoi acasă.',
        ),
      ],
      micExercise: playChords(
        `Cântă seria ${C42_VARIANTS[0]?.name} în ${KEY_NAMES[C42_VARIANTS[0]?.key ?? 'C']}, de două ori`,
        [
          ...onDegrees('C', [...(C42_VARIANTS[0]?.degrees ?? [])]),
          ...onDegrees('C', [...(C42_VARIANTS[0]?.degrees ?? [])]),
        ],
        60,
      ),
      variants: C42_VARIANTS.map(({ name, degrees, key }) => ({
        steps: [
          choice(
            `În ${KEY_NAMES[key]}, ce acord e pe treapta ${roman(key, degrees[1] ?? 1)}?`,
            [
              onDegrees(key, [degrees[1] ?? 1])[0] ?? '',
              onDegrees(key, [4])[0] ?? '',
              onDegrees(key, [3])[0] ?? '',
            ],
            0,
            `Pe treapta ${roman(key, degrees[1] ?? 1)} în ${KEY_NAMES[key]} e acordul ${onDegrees(key, [degrees[1] ?? 1])[0]}.`,
          ),
        ],
        micExercise: playChords(
          `Cântă seria ${name} în ${KEY_NAMES[key]}, de două ori`,
          [...onDegrees(key, degrees), ...onDegrees(key, degrees)],
          60,
        ),
      })),
    },
    {
      id: 'C43',
      titleRo: 'Cântă mai sus sau mai jos',
      summaryRo: 'Aceeași cântare, în altă gamă',
      reviewFrom: ['C41', 'C42'],
      steps: [
        explain(
          '**Transpui** = cânți aceeași melodie mai sus sau mai jos, într-o altă gamă. Faci asta când e prea sus sau prea jos pentru vocea ta.',
          { visual: songStaff(23, 2, 5, -1) },
        ),
        explain(
          `La „Dumnezeu e dragoste”, din Do în Sol, acordurile ${unique(C_VERSION).join(', ')} devin ${unique(G_VERSION).join(', ')}.`,
        ),
        {
          type: 'build',
          promptRo: 'Mută acordurile din Do major în Sol major',
          task: { mode: 'transpose', fromKey: 'C', toKey: 'G', chords: unique(C_VERSION) },
        },
        choice(
          'Ce rămâne la fel când cânți în altă gamă?',
          ['Numerele treptelor (I, IV, V…)', 'Numele acordurilor', 'Degetele'],
          0,
          'Numerele treptelor rămân. Numele acordurilor se schimbă.',
        ),
      ],
      micExercise: playChords('Cântă cântarea mutată din Do în Sol', G_VERSION, 60, {
        value: '8',
        pattern: BASIC,
      }),
    },
    {
      id: 'C44',
      titleRo: 'Capodastrul',
      summaryRo: 'O piesă care mută sunetul mai sus, fără bare',
      reviewFrom: ['C36', 'C38', 'C43'],
      steps: [
        explain(
          '**Capodastrul** e o piesă care apasă toate corzile în aceeași căsuță. Fiecare căsuță urcă sunetul cu **un semiton** (o căsuță).',
        ),
        explain(
          `Cu capodastrul la **căsuța 2** cânți formele G, C, D, dar auzi ${transposeProgression(['G', 'C', 'D'], parseKey('G'), parseKey('A')).join(', ')}.`,
        ),
        choice(
          'Cu capodastrul la căsuța 2, forma G sună ca…',
          ['A', 'F', 'G'],
          0,
          'Două căsuțe mai sus: G sună ca A.',
        ),
        choice(
          'Când ajută capodastrul?',
          ['Când gama cere acorduri grele, cu bare', 'Când cânți note', 'Niciodată'],
          0,
          'Cu capodastrul cânți formele ușoare, dar sunetul urcă.',
        ),
      ],
      micExercise: {
        ...playChords(
          'Pune capodastrul la căsuța 2 și cântă formele G, C, D, G. Vei auzi A, D, E, A',
          transposeProgression(['G', 'C', 'D', 'G'], parseKey('G'), parseKey('A')),
          60,
          { value: '8', pattern: BASIC },
        ),
        capo: 2,
      },
    },
    {
      id: 'C45',
      titleRo: 'Examen final',
      summaryRo: 'Cânți un imn cu ritm, apoi ciupit',
      kind: 'exam',
      reviewFrom: ['C20', 'C30', 'C35', 'C40', 'C42', 'C44'],
      steps: [
        explain(
          'Ultimul pas: cânți un imn **cu ritm**, apoi **ciupit**. Aplicația alege gama, dintre două posibile.',
        ),
        explain('Acordul I e „acasă”, unde se termină cântarea. Succes!'),
        choice(
          'Ce acord e „acasă” în Sol major?',
          [
            onDegrees('G', [1])[0] ?? '',
            onDegrees('G', [4])[0] ?? '',
            onDegrees('G', [5])[0] ?? '',
          ],
          0,
          'Acasă e acordul de pe treapta I.',
        ),
      ],
      micExercise: pickChords(
        `Partea a doua: ciupește corzile imnului ${EXAM_KEYS[0].title} în ${EXAM_KEYS[0].key}`,
        EXAM_KEYS[0].chords,
        60,
      ),
      // Two keys, two song files: the app picks one for both parts of the exam.
      variants: EXAM_KEYS.map(({ key, title, chords }) => ({
        steps: [
          playChords(
            `Partea întâi: cântă imnul ${title} în ${key}, cu ritm (lovituri)`,
            chords,
            60,
            {
              value: '8',
              pattern: BASIC,
            },
          ),
        ],
        micExercise: pickChords(
          `Partea a doua: ciupește corzile imnului ${title} în ${key}`,
          chords,
          60,
        ),
      })),
    },
  ],
})
