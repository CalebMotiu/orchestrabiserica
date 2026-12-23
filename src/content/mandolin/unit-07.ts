/**
 * E8-07 — Mandolin unit 7: Tremolo (M29–M32). Thresholds are not set here:
 * they are read from src/features/mic/tremoloConfig.ts. Finishing M32 gives
 * the "Mandolinist" badge (progress/badges.ts).
 */
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, line, playNotes, tapNote, tapRhythm } from '../build'

const sixteenths = (note: string, n: number) => line(Array<string>(n).fill(note), '16')

export default defineUnit({
  id: 'unit-07',
  titleRo: 'Tremolo',
  lessons: [
    {
      id: 'M29',
      titleRo: 'Pregătirea pentru tremolo',
      summaryRo: 'Șaisprezecimi cu pana jos-sus, încheietura relaxată',
      reviewFrom: ['M20', 'M8'],
      steps: [
        explain(
          '**Șaisprezecimea** e de 4 ori mai scurtă decât pătrimea: 4 pe un timp. Pana merge **jos-sus-jos-sus**.',
          {
            visual: {
              kind: 'staff',
              events: `${sixteenths('A4', 4)} A4:q A4:q A4:q`,
              timeSig: '4/4',
              picking: true,
            },
            listen: { kind: 'sequence', events: `${sixteenths('A4', 4)} A4:q A4:q A4:q`, bpm: 60 },
          },
        ),
        explain('Încheietura e **relaxată**: pana se mișcă mic și regulat, ca o scuturare ușoară.'),
        choice(
          'Câte șaisprezecimi încap într-un timp?',
          ['4', '2', '8'],
          0,
          'Patru șaisprezecimi fac un timp.',
        ),
        choice(
          'Cum e încheietura la șaisprezecimi?',
          ['Relaxată', 'Încordată'],
          0,
          'Doar o încheietură relaxată poate merge repede și uniform.',
        ),
        tapRhythm(
          'Bate 4 șaisprezecimi pe primul timp',
          `${sixteenths('A4', 4)} A4:q A4:q A4:q`,
          60,
          '4/4',
          { picking: true },
        ),
      ],
      micExercise: playNotes(
        'Cântă șaisprezecimi uniforme la 60 BPM pe o coardă',
        sixteenths('A4', 32),
        60,
        '4/4',
        { picking: true },
      ),
    },
    {
      id: 'M30',
      titleRo: 'Tremolo măsurat',
      summaryRo: 'Tremolo pe o notă lungă, numărat cu metronomul',
      reviewFrom: ['M29', 'M20'],
      steps: [
        explain(
          '**Tremolo** înseamnă să lovești coarda foarte repede, ca să ții o notă lungă. Mandolina nu poate ține sunetul altfel.',
        ),
        explain(
          'În tremolo **măsurat** loviturile sunt șaisprezecimi: 4 pe timp, numărate cu metronomul.',
        ),
        choice(
          'La ce folosește tremolo?',
          ['Ține o notă lungă', 'Face nota mai joasă', 'Oprește sunetul'],
          0,
          'Loviturile repezi țin nota lungă să sune.',
        ),
        choice(
          'Câte lovituri pe timp are tremolo măsurat?',
          ['4', '2', '8'],
          0,
          'Șaisprezecimi: 4 lovituri pe timp.',
        ),
      ],
      micExercise: {
        type: 'micTremolo',
        promptRo: 'Cântă nota La 4 timpi în tremolo măsurat',
        mode: 'measured',
        events: 'A4:w',
        timeSig: '4/4',
        bpm: 90,
      },
    },
    {
      id: 'M31',
      titleRo: 'Tremolo liber',
      summaryRo: 'Tremolo rapid și uniform, fără numărat',
      reviewFrom: ['M29', 'M30'],
      steps: [
        explain(
          'În tremolo **liber** nu mai numeri loviturile. Contează să fie **rapide** și **egale**.',
        ),
        explain('Începe încet, apoi accelerează până la o viteză pe care o poți ține uniform.'),
        choice(
          'Ce contează cel mai mult în tremolo liber?',
          ['Viteza și regularitatea', 'Cât de tare lovești', 'Ce notă cânți'],
          0,
          'Loviturile trebuie să fie rapide și la fel de dese.',
        ),
        choice(
          'Loviturile ies neregulate. Ce faci?',
          ['Relaxezi încheietura', 'Strângi pana mai tare', 'Cânți mai încet'],
          0,
          'Încheietura relaxată dă lovituri egale.',
        ),
      ],
      micExercise: {
        type: 'micTremolo',
        promptRo: 'Cântă nota Mi 4 timpi în tremolo liber: rapid și uniform',
        mode: 'free',
        events: 'E5:w',
        timeSig: '4/4',
        bpm: 60,
      },
    },
    {
      id: 'M32',
      titleRo: 'Examen: colind cu tremolo',
      summaryRo: 'Schimbarea notelor și a corzilor fără să se oprească tremolo-ul',
      kind: 'exam',
      reviewFrom: ['M29', 'M30', 'M31', 'M28', 'M27'],
      steps: [
        explain('Examenul final! Ții tremolo-ul **fără pauze** când schimbi nota și coarda.'),
        explain(
          'Pregătește degetele de la mâna stângă pentru nota următoare, în timp ce tremolo-ul continuă.',
        ),
        choice(
          'Ce faci cu pana când schimbi coarda?',
          ['Continui tremolo-ul', 'Te oprești', 'Lovești o singură dată'],
          0,
          'Tremolo-ul nu se oprește între note.',
        ),
        tapNote('Atinge nota Re pe coarda La', 'D5', { string: 2, fret: 5 }),
      ],
      // TODO(melody): replace with the full colind with tremolo (Caleb sends it).
      micExercise: {
        type: 'micTremolo',
        promptRo: 'Tremolo cu schimbarea notei și a corzii',
        mode: 'free',
        events: 'E5:h A4:h D5:h A4:h',
        timeSig: '4/4',
        bpm: 60,
      },
    },
  ],
})
