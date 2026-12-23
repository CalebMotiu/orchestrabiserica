/**
 * E8-02 — Mandolin unit 2: Ritmul de bază (M5–M9). Open strings only; every
 * lesson taps a rhythm before the mic exercise; tempos 60–70 BPM.
 */
import { defineUnit } from '@/features/lessons/schema'
import { choice, explain, line, playNotes, tapRhythm } from '../build'

const quarters = (note: string, n: number) => line(Array<string>(n).fill(note), 'q')

export default defineUnit({
  id: 'unit-02',
  titleRo: 'Ritmul de bază',
  lessons: [
    {
      id: 'M5',
      titleRo: 'Pulsul și metronomul',
      summaryRo: 'Ce e bătaia, măsura de 4/4, bara de măsură',
      reviewFrom: ['M4'],
      steps: [
        explain(
          '**Pulsul** e bătaia regulată a muzicii, ca bătăile inimii. Metronomul îl arată cu clicuri.',
        ),
        explain(
          'În măsura de **4/4** numărăm 1-2-3-4, apoi luăm de la capăt. **Bara de măsură** desparte măsurile.',
          {
            visual: { kind: 'staff', events: quarters('A4', 8), timeSig: '4/4' },
            listen: { kind: 'sequence', events: quarters('A4', 8), bpm: 60 },
          },
        ),
        choice('Câți timpi are o măsură de 4/4?', ['2', '3', '4'], 2, 'În 4/4 numărăm 1-2-3-4.'),
        choice(
          'Ce desparte două măsuri?',
          ['Bara de măsură', 'Cheia Sol', 'Pauza'],
          0,
          'Bara de măsură e linia verticală dintre măsuri.',
        ),
        tapRhythm('Bate pulsul pe pătrimi, 2 măsuri', quarters('A4', 8), 60),
      ],
      micExercise: playNotes('Cântă coarda La pe fiecare bătaie, 2 măsuri', quarters('A4', 8), 60),
    },
    {
      id: 'M6',
      titleRo: 'Nota întreagă, doimea, pătrimea',
      summaryRo: 'Durate de 4, 2 și 1 timp, cum se numără',
      reviewFrom: ['M5'],
      steps: [
        explain('**Întreaga** ține 4 timpi, **doimea** 2 timpi, **pătrimea** 1 timp.', {
          visual: { kind: 'staff', events: 'A4:w A4:h A4:h A4:q A4:q A4:q A4:q', timeSig: '4/4' },
          listen: { kind: 'sequence', events: 'A4:w A4:h A4:h A4:q A4:q A4:q A4:q', bpm: 60 },
        }),
        explain('Numărăm în gând: întreaga „1-2-3-4”, doimea „1-2”, pătrimea „1”.'),
        choice('Câți timpi ține o doime?', ['1', '2', '4'], 1, 'Doimea ține 2 timpi.'),
        choice(
          'Ce durată vezi?',
          ['Întreagă', 'Doime', 'Pătrime'],
          0,
          'Întreaga ține o măsură întreagă de 4/4.',
          {
            prompt: { kind: 'staff', events: 'A4:w', timeSig: '4/4' },
          },
        ),
        tapRhythm(
          'Bate ritmul: întreagă, doime și pătrimi',
          'A4:w A4:h A4:q A4:q A4:q A4:q A4:h',
          60,
        ),
      ],
      micExercise: playNotes(
        'Cântă durățile amestecate pe corzile libere',
        'D4:w A4:h E5:h G3:q D4:q A4:h E5:w',
        60,
      ),
    },
    {
      id: 'M7',
      titleRo: 'Pauzele',
      summaryRo: 'Pauza de întreagă, doime, pătrime',
      reviewFrom: ['M5', 'M6'],
      steps: [
        explain(
          'Pauza e **liniște** de aceeași durată ca nota. Există pauză de întreagă, de doime și de pătrime.',
          {
            visual: { kind: 'staff', events: 'A4:q r:q A4:h r:w', timeSig: '4/4' },
            listen: { kind: 'sequence', events: 'A4:q r:q A4:h r:w', bpm: 60 },
          },
        ),
        explain('În pauză nu atingi coarda: doar numeri în gând.'),
        choice(
          'Cât durează pauza?',
          ['2 timpi', '1 timp', '4 timpi'],
          0,
          'Pauza de doime durează 2 timpi.',
          {
            prompt: { kind: 'staff', events: 'r:h A4:h', timeSig: '4/4' },
          },
        ),
        choice(
          'Ce faci când vezi o pauză?',
          ['Nu cânți și numeri mai departe', 'Cânți mai încet', 'Oprești metronomul'],
          0,
          'Pauza e liniște, dar pulsul merge mai departe.',
        ),
        tapRhythm('Bate ritmul și nu bate în pauze', 'A4:q r:q A4:h A4:h r:h', 60),
      ],
      micExercise: playNotes(
        'Cântă ritmul cu pauze. Aplicația verifică și liniștea.',
        'A4:q r:q A4:h E5:h r:q A4:q D4:q r:h r:q',
        60,
      ),
    },
    {
      id: 'M8',
      titleRo: 'Pana în jos',
      summaryRo: 'Lovitura în jos, mâna dreaptă relaxată',
      reviewFrom: ['M6', 'M7'],
      steps: [
        explain(
          '**Pana în jos** (↓) lovește coarda dinspre tine spre podea. Încheietura e relaxată, nu strângi pana.',
        ),
        explain('Pe fiecare timp dai o lovitură în jos. Pătrimile se cântă numai cu pana în jos.', {
          visual: { kind: 'staff', events: quarters('A4', 4), timeSig: '4/4', picking: true },
        }),
        choice(
          'Încotro se mișcă pana la o lovitură în jos?',
          ['Spre podea', 'Spre tavan'],
          0,
          'În jos înseamnă spre podea.',
        ),
        choice(
          'Cum ține mâna dreaptă pana?',
          ['Relaxat', 'Cât mai strâns'],
          0,
          'O mână relaxată sună mai frumos și obosește mai puțin.',
        ),
        tapRhythm('Bate pătrimi cu pana în jos, 2 măsuri', quarters('A4', 8), 70, '4/4', {
          picking: true,
        }),
      ],
      micExercise: playNotes(
        'Cântă pătrimi cu pana în jos la 70 BPM',
        quarters('A4', 8),
        70,
        '4/4',
        { picking: true },
      ),
    },
    {
      id: 'M9',
      titleRo: 'Recapitulare: ritm',
      summaryRo: 'Durate, pauze, puls',
      kind: 'recap',
      reviewFrom: ['M5', 'M6', 'M7', 'M8'],
      steps: [
        explain('Recapitulăm: **durate** (întreagă, doime, pătrime), **pauze** și **puls**.'),
        choice(
          'Care durată ține 2 timpi?',
          ['Doimea', 'Pătrimea', 'Întreaga'],
          0,
          'Doimea ține 2 timpi.',
        ),
        choice('Câți timpi are măsura?', ['4', '3', '2'], 0, '1 + 1 + 2 = 4 timpi.', {
          prompt: { kind: 'staff', events: 'A4:q A4:q A4:h', timeSig: '4/4' },
        }),
        tapRhythm('Bate ritmul cu durate și pauze', 'A4:h A4:q r:q A4:q A4:q A4:h A4:w', 60),
      ],
      micExercise: playNotes(
        'Cântă ritmul de 4 măsuri pe corzile libere',
        'A4:q A4:q A4:h D4:h r:h E5:q E5:q r:q E5:q G3:w',
        65,
      ),
    },
  ],
})
