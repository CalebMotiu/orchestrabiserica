/**
 * Development-only demo course for the lesson map (E6-02), generated once from the
 * curriculum tables in docs/curriculum.md: unit titles, lesson titles, "Ce învață",
 * the mic exercise and the lesson kind. It has no real steps: the real lessons are
 * written in E8/E9; each lesson gets stub steps for the player. Open /instrument/mandolin?demo or /instrument/guitar?demo in
 * `npm run dev`. The mic exercises are the real ones (E7); with ?demo=stub
 * they are replaced by buttons that pick the stars.
 */
import type { InstrumentId } from '@/i18n/ro'
import type { LessonInput, UnitInput } from '@/features/lessons/schema'

type Kind = LessonInput['kind']
/** [id, title, what is learned, final mic exercise, kind] */
type Row = readonly [string, string, string, string, Kind]

const OUTLINE: Partial<Record<InstrumentId, readonly (readonly [string, readonly Row[]])[]>> = {
  mandolin: [
    [
      'Primii pași',
      [
        [
          'M1',
          'Cunoaște mandolina',
          'Părțile mandolinei, cele 4 perechi de corzi, cum se ține instrumentul și pana',
          'Ciupește orice coardă: aplicația confirmă că aude sunetul',
          'normal',
        ],
        [
          'M2',
          'Acordajul Sol-Re-La-Mi',
          'Numele corzilor de jos în sus, cum se folosește acordorul din aplicație',
          'Acordează fiecare coardă până devine verde',
          'normal',
        ],
        [
          'M3',
          'Portativul și cheia Sol',
          'Liniile și spațiile, unde stau Do, Re, Mi, Fa, Sol, La, Si',
          'Fără microfon: citește 10 note de pe portativ pe timp',
          'normal',
        ],
        [
          'M4',
          'Corzile libere pe portativ',
          'Unde stau Sol, Re, La, Mi pe portativ și pe grif',
          'Cântă coarda liberă cerută de portativ, 8 note la rând',
          'normal',
        ],
      ],
    ],
    [
      'Ritmul de bază',
      [
        [
          'M5',
          'Pulsul și metronomul',
          'Ce e bătaia, măsura de 4/4, bara de măsură',
          'Cântă coarda La pe fiecare bătaie, 2 măsuri',
          'normal',
        ],
        [
          'M6',
          'Nota întreagă, doimea, pătrimea',
          'Durate de 4, 2 și 1 timp, cum se numără',
          'Cântă un rând de durate amestecate pe corzi libere',
          'normal',
        ],
        [
          'M7',
          'Pauzele',
          'Pauza de întreagă, doime, pătrime',
          'Ritm cu note și pauze; aplicația verifică și liniștea',
          'normal',
        ],
        [
          'M8',
          'Pana în jos',
          'Lovitura în jos, mâna dreaptă relaxată',
          'Pătrimi cu pana în jos la 70 BPM',
          'normal',
        ],
        [
          'M9',
          'Recapitulare: ritm',
          'Durate, pauze, puls',
          'Exercițiu de ritm de 4 măsuri pe corzile libere',
          'recap',
        ],
      ],
    ],
    [
      'Primele note cu mâna stângă',
      [
        [
          'M10',
          'Mâna stângă și căsuțele',
          'Degetele 1–4, ce e o căsuță, unde se apasă',
          'Apasă căsuța 2 pe coarda La și ține nota 4 timpi',
          'normal',
        ],
        [
          'M11',
          'Coarda La',
          'La (0), Si (2), Do (3), Re (5)',
          'Cântă notele de pe portativ pe coarda La',
          'normal',
        ],
        [
          'M12',
          'Coarda Mi',
          'Mi (0), Fa (1), Sol (3), La (5)',
          'Cântă notele de pe portativ pe coarda Mi',
          'normal',
        ],
        [
          'M13',
          'Prima melodie',
          'Trecerea de pe o coardă pe alta, citit fluent',
          'Fragment de colind pe corzile La și Mi',
          'normal',
        ],
        [
          'M14',
          'Recapitulare: corzile La și Mi',
          'Toate notele de pe cele două corzi',
          'Melodie de 8 măsuri, cu stele pentru notă și ritm',
          'recap',
        ],
      ],
    ],
    [
      'Toate corzile și gama Do major',
      [
        [
          'M15',
          'Coarda Re',
          'Re (0), Mi (2), Fa (3), Sol (5)',
          'Cântă notele de pe portativ pe coarda Re',
          'normal',
        ],
        [
          'M16',
          'Coarda Sol',
          'Sol (0), La (2), Si (4), Do (5)',
          'Cântă notele de pe portativ pe coarda Sol',
          'normal',
        ],
        [
          'M17',
          'Aceeași notă în două locuri',
          'De ce Re e și coarda Sol la căsuța 7, și coarda Re liberă',
          'Cântă aceeași notă în ambele poziții',
          'normal',
        ],
        [
          'M18',
          'Gama Do major',
          'Do-Re-Mi-Fa-Sol-La-Si-Do în prima poziție',
          'Gama Do major urcând și coborând',
          'normal',
        ],
        [
          'M19',
          'Recapitulare: citit pe tot grif-ul',
          'Note pe toate cele 4 corzi',
          'Melodie care folosește toate corzile',
          'recap',
        ],
      ],
    ],
    [
      'Ritmuri mai rapide',
      [
        [
          'M20',
          'Optimea și pana jos-sus',
          'Două note pe timp, alternanța jos-sus',
          'Optimi pe o notă la 70 BPM, uniform',
          'normal',
        ],
        [
          'M21',
          'Nota cu punct',
          'Doimea cu punct, pătrimea cu punct',
          'Ritm cu note cu punct într-o melodie scurtă',
          'normal',
        ],
        [
          'M22',
          'Măsurile de 3/4 și 2/4',
          'Cum se numără, unde e accentul',
          'Colind în 3/4',
          'normal',
        ],
        [
          'M23',
          'Recapitulare: ritm și citit',
          'Optimi, note cu punct, măsuri diferite',
          'Melodie de 8 măsuri cu tempo ales de copil',
          'recap',
        ],
      ],
    ],
    [
      'Diez, bemol și game',
      [
        [
          'M24',
          'Tonul și semitonul',
          'O căsuță = semiton, două = ton, văzut pe grif',
          'Cântă semitonul și tonul cerut de la o notă dată',
          'normal',
        ],
        [
          'M25',
          'Diezul, bemolul, becarul',
          'Ce fac alterațiile, Fa♯ și Si♭ pe grif, note enarmonice',
          'Citește și cântă note cu alterații',
          'normal',
        ],
        [
          'M26',
          'Construcția gamei majore',
          'Formula ton-ton-semiton-ton-ton-ton-semiton',
          'Construiește gama pe grif, apoi cânt-o',
          'normal',
        ],
        [
          'M27',
          'Gamele Sol major și Re major',
          'Fa♯ în Sol major; Fa♯ și Do♯ în Re major',
          'Ambele game, urcând și coborând',
          'normal',
        ],
        [
          'M28',
          'Armura și gama Fa major',
          'Alterațiile de la cheie, Si♭ în Fa major',
          'Melodie scurtă cu armură, citită corect',
          'normal',
        ],
      ],
    ],
    [
      'Tremolo',
      [
        [
          'M29',
          'Pregătirea pentru tremolo',
          'Șaisprezecimi cu pana jos-sus, încheietura relaxată',
          'Șaisprezecimi uniforme la 60 BPM pe o coardă',
          'normal',
        ],
        [
          'M30',
          'Tremolo măsurat',
          'Tremolo pe o notă lungă, numărat cu metronomul',
          'Notă de 4 timpi în tremolo măsurat',
          'normal',
        ],
        [
          'M31',
          'Tremolo liber',
          'Tremolo rapid și uniform, fără numărat',
          'Tremolo liber 4 timpi: viteză și regularitate',
          'normal',
        ],
        [
          'M32',
          'Examen: colind cu tremolo',
          'Schimbarea notelor și a corzilor fără să se oprească tremolo-ul',
          'Colind întreg cu tremolo; insigna „Mandolinist”',
          'exam',
        ],
      ],
    ],
  ],
  guitar: [
    [
      'Primii pași',
      [
        [
          'C1',
          'Cunoaște chitara',
          'Părțile chitarei, cum se ține, mâna stângă și dreaptă',
          'Ciupește corzile libere de jos în sus',
          'normal',
        ],
        [
          'C2',
          'Acordajul Mi-La-Re-Sol-Si-Mi',
          'Numele corzilor, acordorul din aplicație',
          'Acordează toate cele 6 corzi',
          'normal',
        ],
        [
          'C3',
          'Cum citești un acord',
          'Diagrama pe grif, degetele 1–4, corzi care nu se cântă (×), numele C-D-E-F-G-A-B = Do-Re-Mi-Fa-Sol-La-Si',
          'Fără microfon: potrivește 8 diagrame cu numele lor',
          'normal',
        ],
        [
          'C4',
          'Primul acord: Em',
          'Două degete, toate corzile sună curat',
          'Acordul Em, verificat aproximativ',
          'normal',
        ],
        [
          'C5',
          'Am și schimbarea Em ↔ Am',
          'Degetele care rămân pe loc, schimbare fără pauză',
          '4 schimbări Em → Am pe metronom',
          'normal',
        ],
      ],
    ],
    [
      'Primul ritm',
      [
        [
          'C6',
          'Pulsul și lovitura în jos',
          'Măsura de 4/4, pătrimi ↓, metronomul',
          'Em cu pătrimi ↓ la 70 BPM',
          'normal',
        ],
        [
          'C7',
          'Acordul D',
          'Forma lui D, corzile Mi și La nu se cântă',
          'Am → D cu pătrimi ↓',
          'normal',
        ],
        ['C8', 'Acordul G', 'G complet și varianta ușoară', 'G → D cu pătrimi ↓', 'normal'],
        [
          'C9',
          'Acordul C',
          'Forma lui C, coarda Mi groasă nu se cântă',
          'C → G cu pătrimi ↓',
          'normal',
        ],
        [
          'C10',
          'Progresia G – C – D',
          'Trei acorduri, schimbări pe timp',
          'Colind simplu cu G, C, D, ritm ↓',
          'recap',
        ],
      ],
    ],
    [
      'Jos-sus și primul ciupit',
      [
        [
          'C11',
          'Optimi jos-sus',
          'Mâna care nu se oprește: ↓ pe timp, ↑ între timpi',
          'G cu optimi ↓↑ la 70 BPM',
          'normal',
        ],
        [
          'C12',
          'Ritmul de bază ↓ ↓↑ ↑↓↑',
          'Lovituri „cântate” și lovituri în gol',
          'G – C – D cu ritmul de bază',
          'normal',
        ],
        [
          'C13',
          'Primul ciupit p-i-m-a',
          'Degetul mare pe bas, arătătorul, mijlociul, inelarul pe Sol-Si-Mi',
          'Am ciupit p-i-m-a, 4 măsuri',
          'normal',
        ],
        [
          'C14',
          'Note pe corzile Mi și Si',
          'Mi, Fa, Sol pe coarda Mi subțire; Si, Do, Re pe coarda Si; pătrime și doime',
          'Melodie scurtă citită de pe portativ',
          'normal',
        ],
        [
          'C15',
          'Aceeași piesă, două feluri',
          'Colind cu G, C, D: o dată cu ritm, o dată ciupit',
          'Colindul în ambele variante',
          'recap',
        ],
      ],
    ],
    [
      'Acorduri noi și ciupit în 3/4',
      [
        [
          'C16',
          'E și A',
          'Formele majore pornind de la Em și Am',
          'E → A → E cu ritmul de bază',
          'normal',
        ],
        ['C17', 'Dm', 'Forma lui Dm, diferența față de D', 'Dm → Am → E', 'normal'],
        [
          'C18',
          'Arpegiu în 3/4',
          'Modelul p-i-m-a-m-i pentru colinde în 3/4',
          'C – G – Am ciupit în 3/4',
          'normal',
        ],
        [
          'C19',
          'Coarda Sol, întreaga și pauzele',
          'Sol, La pe coarda Sol; nota întreagă, pauzele',
          'Melodie pe corzile Sol, Si, Mi',
          'normal',
        ],
        [
          'C20',
          'Ritm și ciupit în aceeași piesă',
          'Strofa cu ciupit, refrenul cu ritm',
          'Imn scurt în ambele moduri',
          'recap',
        ],
      ],
    ],
    [
      'Partida de orchestră',
      [
        [
          'C21',
          'Optimi, note cu punct, legato de prelungire',
          'Număratul „1 și 2 și”, pătrimea cu punct',
          'Ritm citit de pe portativ, pe o notă',
          'normal',
        ],
        [
          'C22',
          'Corzile Re și La',
          'Re, Mi, Fa pe coarda Re; La, Si, Do pe coarda La',
          'Melodie în registrul grav',
          'normal',
        ],
        [
          'C23',
          'Gama Do major pe chitară',
          'Do-Re-Mi-Fa-Sol-La-Si-Do în prima poziție',
          'Gama urcând și coborând',
          'normal',
        ],
        [
          'C24',
          'Melodie și bas împreună',
          'Degetul mare pe bas, melodia deasupra, după acordul scris',
          'Colind ciupit cu melodia sus',
          'normal',
        ],
        [
          'C25',
          'Partida mea din orchestră',
          'Când cânți notele scrise și când acordurile de deasupra',
          'Fragment de partidă de orchestră cu note',
          'recap',
        ],
      ],
    ],
    [
      'Ritmuri pentru imnuri și acorduri cu septimă',
      [
        [
          'C26',
          'Ritmul de 3/4',
          '↓ ↓↑ ↓↑ și accentul pe timpul 1',
          'Imn în 3/4 cu G, C, D',
          'normal',
        ],
        [
          'C27',
          'Acorduri cu septimă',
          'G7, A7, D7, E7, C7: ce adaugă septima',
          'D → D7 → G',
          'normal',
        ],
        [
          'C28',
          'Bas alternant',
          'Degetul mare alternează între două corzi de bas',
          'C și G cu bas alternant',
          'normal',
        ],
        [
          'C29',
          'Accente și oprirea sunetului',
          'Accent pe timpii 2 și 4, oprirea corzilor cu palma',
          'Ritm cu accente pe progresia de colind',
          'normal',
        ],
        [
          'C30',
          'Imn complet',
          'Ritm 3/4, septime, strofe ciupite',
          'Imn întreg, cu stele pe acord și ritm',
          'recap',
        ],
      ],
    ],
    [
      'Treptele muzicale',
      [
        [
          'C31',
          'Ton, semiton, diez, bemol',
          'Pe grif: o căsuță = semiton; F♯, B♭, note enarmonice',
          'Cântă nota cerută, cu alterație',
          'normal',
        ],
        [
          'C32',
          'Gama majoră și treptele I–VII',
          'Formula T-T-S-T-T-T-S, numerotarea treptelor',
          'Gama Sol major, nota cu nota',
          'normal',
        ],
        [
          'C33',
          'Acordurile pe trepte',
          'I, IV, V majore; ii, iii, vi minore; vii° micșorat',
          'Acordurile treptelor I–vi în Do major',
          'normal',
        ],
        [
          'C34',
          'Treptele în Sol și Re major',
          'G-Am-Bm-C-D-Em; D-Em-F♯m-G-A-Bm',
          'Progresia I–IV–V în Sol și în Re',
          'normal',
        ],
        [
          'C35',
          'Treptele într-un colind',
          'Scrii cifrele treptelor sub acordurile unui colind cunoscut',
          'Colindul cântat, cu treptele afișate',
          'recap',
        ],
      ],
    ],
    [
      'Bare-uri',
      [
        ['C36', 'Acordul F', 'Mini-bare pe două corzi, apoi bare complet', 'C → F → G', 'normal'],
        ['C37', 'Bm și bare pe coarda La', 'Forma de bare din Am, mutată', 'G → Bm → Em', 'normal'],
        [
          'C38',
          'Formele mobile E și A',
          'Orice acord major sau minor, după nota de pe coarda Mi sau La',
          '3 acorduri bare alese de aplicație',
          'normal',
        ],
        [
          'C39',
          'Arpegii pe bare-uri',
          'Modelele de ciupit învățate, pe forme mobile',
          'Progresie cu bare-uri, ciupită',
          'normal',
        ],
        ['C40', 'Imn cu bare-uri', 'Ritm și ciupit pe acorduri bare', 'Imn în Fa major', 'recap'],
      ],
    ],
    [
      'Cântă în orice gamă',
      [
        [
          'C41',
          'I–IV–V–I în cinci game',
          'Do, Sol, Re, La, Mi major, gândite pe trepte',
          'I–IV–V–I în gama cerută',
          'normal',
        ],
        [
          'C42',
          'I–vi–IV–V și ii–V–I',
          'Progresiile cele mai des întâlnite în imnuri',
          'Progresia cerută, în gama cerută',
          'normal',
        ],
        [
          'C43',
          'Transpunerea',
          'Aceeași cântare în altă gamă, cu ajutorul treptelor',
          'Colind transpus din Do în Sol',
          'normal',
        ],
        [
          'C44',
          'Capodastrul',
          'Cum mută gama, când e mai ușor decât bare-ul',
          'Aceeași progresie cu capodastru la căsuța 2',
          'normal',
        ],
        [
          'C45',
          'Examen final',
          'Imn cântat în două game, cu ritm și cu ciupit',
          'Imn în două game; insigna „Chitarist”',
          'exam',
        ],
      ],
    ],
  ],
}

const NO_MIC = 'Fără microfon'

const LA_STRING = 2 // mandolin strings, low to high: Sol 0, Re 1, La 2, Mi 3

/**
 * Hand-written steps for the acceptance demos: M6 and M7, rhythm tapping (E6-08); M11, La-Si-Do-Re on the La string
 * animated with sound (E6-04), questions with every kind of prompt (E6-05) and
 * notes and a chord to tap (E6-06), staff reading (E6-07);
 * C17, chords to tap (E6-06) and chord questions with diagrams (E6-05);
 * M26, C33, C35 and C43, the four build modes (E6-09).
 */
const DEMO_STEPS: Partial<Record<string, LessonInput['steps']>> = {
  // E6-08: rhythm tapping in 4/4 (the design's example), with a rest, in 3/4 and in 2/4.
  M6: [
    {
      type: 'rhythmTap',
      promptRo: 'Bate ritmul pe pad',
      events: 'A4:q A4:h A4:q',
      timeSig: '4/4',
      bpm: 70,
    },
  ],
  M7: [
    {
      type: 'rhythmTap',
      promptRo: 'Bate ritmul, dar taci în pauză',
      events: 'A4:q r:q A4:h A4:q A4:q r:h',
      timeSig: '4/4',
      bpm: 70,
    },
    {
      type: 'rhythmTap',
      promptRo: 'Vals în trei timpi',
      events: 'A4:h A4:q A4:q A4:q A4:q',
      timeSig: '3/4',
      bpm: 80,
    },
    {
      type: 'rhythmTap',
      promptRo: 'Marș în doi timpi',
      events: 'A4:8 A4:8 A4:q r:q A4:q',
      timeSig: '2/4',
      bpm: 70,
    },
  ],
  M11: [
    {
      type: 'explain',
      titleRo: 'Patru note pe coarda La',
      textRo:
        'Liberă, coarda **La** sună La. Apeși căsuța 2 pentru **Si**, căsuța 3 pentru **Do** și căsuța 5 pentru **Re**.',
      visual: { kind: 'fretboard', markers: [], showStaff: true },
      animate: {
        positions: [0, 2, 3, 5].map((fret) => ({ string: LA_STRING, fret })),
        bpm: 60,
      },
    },
    {
      type: 'explain',
      titleRo: 'Acordul Sol, auzit',
      textRo: 'Notele Sol, Si și Re cântate împreună fac acordul **Sol major**. Fa{#} nu e în el.',
      visual: { kind: 'chordDiagram', chord: 'G' },
      listen: { kind: 'chord', chord: 'G' },
    },
    {
      type: 'explain',
      titleRo: 'Pe portativ',
      textRo: 'Așa se scriu cele patru note. Fiecare {q} e o pătrime: un timp.',
      visual: { kind: 'staff', events: 'A4 B4 C5 D5', showNoteLabels: true },
      listen: { kind: 'sequence', events: 'A4 B4 C5 D5', bpm: 70 },
    },
    {
      type: 'multipleChoice',
      promptRo: 'Ce notă auzi?',
      prompt: { kind: 'sound', sound: { kind: 'note', note: 'C5' } },
      hintRo: 'Nota e cântată pe coarda La.',
      answers: [{ note: 'A4' }, { note: 'B4' }, { note: 'C5' }, { note: 'D5' }],
      correct: 2,
      explanationRo: 'Ai auzit Do, căsuța 3 pe coarda La.',
    },
    {
      type: 'multipleChoice',
      promptRo: 'Cum merg notele?',
      prompt: { kind: 'sound', sound: { kind: 'sequence', events: 'A4 B4 C5 D5', bpm: 80 } },
      hintRo: 'Apasă pe țestoasă ca să le auzi mai rar.',
      answers: [{ textRo: 'Urcă' }, { textRo: 'Coboară' }, { textRo: 'Stau pe loc' }],
      correct: 0,
      explanationRo: 'La, Si, Do, Re: fiecare notă e mai sus decât cea dinainte.',
    },
    {
      type: 'multipleChoice',
      promptRo: 'Ce notă e pe portativ?',
      prompt: { kind: 'staff', events: 'B4:w' },
      answers: [{ note: 'A4' }, { note: 'B4' }, { note: 'C5' }, { note: 'D5' }],
      correct: 1,
      explanationRo: 'Si stă pe linia a treia, în mijlocul portativului.',
    },
    {
      type: 'multipleChoice',
      promptRo: 'Cum se scrie nota de pe grif?',
      prompt: { kind: 'fretboard', markers: [{ string: LA_STRING, fret: 5 }] },
      answers: [
        { note: 'D5', show: 'staff' },
        { note: 'C5', show: 'staff' },
        { note: 'A4', show: 'staff' },
        { note: 'B4', show: 'staff' },
      ],
      correct: 0,
      explanationRo: 'Căsuța 5 pe coarda La e **Re**, pe a patra linie.',
    },
    {
      type: 'staffRead',
      promptRo: 'Cum se numește nota?',
      notePool: ['A4', 'B4', 'C5', 'D5'],
      count: 1,
    },
    {
      type: 'staffRead',
      promptRo: 'Citește notele una după alta.',
      notePool: ['A4', 'B4', 'C5', 'D5'],
      count: 8,
    },
    {
      type: 'staffRead',
      promptRo: '10 note pe timp',
      notePool: ['A4', 'B4', 'C5', 'D5'],
      count: 10,
      timed: { seconds: 30 },
    },
    {
      type: 'staffRead',
      promptRo: 'În Re major: atenție la Fa{#}!',
      notePool: ['D5', 'E5', 'F#5', 'G5'],
      count: 6,
      key: 'D',
    },
    {
      type: 'fretboardTap',
      promptRo: 'Unde e Re pe coarda La?',
      target: { kind: 'note', note: 'D5', position: { string: LA_STRING, fret: 5 } },
      showStaff: false,
    },
    {
      type: 'fretboardTap',
      promptRo: 'Unde cânți Re-ul de jos?',
      // Both places count: the open Re string and Sol string fret 7.
      target: { kind: 'note', note: 'D4' },
      fretRange: [0, 7],
    },
    {
      type: 'fretboardTap',
      promptRo: 'Pune degetele pentru Sol.',
      // Mandolin has no chord shapes yet, so the dots are given.
      target: {
        kind: 'chord',
        chord: 'G',
        positions: [
          { string: LA_STRING, fret: 2 },
          { string: 3, fret: 3 },
        ],
      },
    },
  ],
  // E6-09: build a scale (buttons, as in the design, and on the fretboard).
  M26: [
    {
      type: 'build',
      promptRo: 'Gama Do major',
      task: { mode: 'scale', tonic: 'C4', scale: 'major' },
    },
    {
      type: 'build',
      promptRo: 'Gama Sol major pe grif',
      task: { mode: 'scale', tonic: 'G3', scale: 'major', input: 'fretboard' },
    },
  ],
  // E6-09: the notes of the chords on the degrees.
  C33: [
    {
      type: 'build',
      promptRo: 'Acordul de pe treapta a II-a în Do major',
      task: { mode: 'chord', chord: 'Dm' },
    },
    {
      type: 'build',
      promptRo: 'Acordul de pe treapta a V-a în Sol major',
      task: { mode: 'chord', chord: 'D' },
    },
  ],
  // E6-09: degrees under a progression (a made-up one: the carol comes with the real lesson).
  C35: [
    {
      type: 'build',
      promptRo: 'Treptele unei progresii',
      task: { mode: 'degrees', key: 'C', chords: ['C', 'F', 'G7', 'C'] },
    },
    {
      type: 'build',
      promptRo: 'Treptele în Sol major',
      task: { mode: 'degrees', key: 'G', chords: ['G', 'Em', 'C', 'D7', 'G'] },
    },
  ],
  // E6-09: transpose from Do to Sol.
  C43: [
    {
      type: 'build',
      promptRo: 'Din Do în Sol',
      task: { mode: 'transpose', fromKey: 'C', toKey: 'G', chords: ['C', 'Am', 'F', 'G7', 'C'] },
    },
  ],
  C17: [
    {
      type: 'fretboardTap',
      promptRo: 'Pune degetele pentru Sol.',
      target: { kind: 'chord', chord: 'G' },
    },
    {
      type: 'fretboardTap',
      promptRo: 'Pune degetele pentru Re minor.',
      target: { kind: 'chord', chord: 'Dm' },
    },
    {
      type: 'multipleChoice',
      promptRo: 'Ce acord e acesta?',
      prompt: { kind: 'chordDiagram', chord: 'Dm' },
      answers: [{ chord: 'D' }, { chord: 'Dm' }, { chord: 'Am' }, { chord: 'E' }],
      correct: 1,
      explanationRo: 'La **Dm** coarda Mi subțire e apăsată în căsuța 1, nu în 2.',
    },
    {
      type: 'multipleChoice',
      promptRo: 'Care e acordul Dm?',
      prompt: { kind: 'sound', sound: { kind: 'chord', chord: 'Dm' } },
      answers: [
        { chord: 'D', show: 'diagram' },
        { chord: 'Dm', show: 'diagram' },
        { chord: 'Am', show: 'diagram' },
      ],
      correct: 1,
    },
  ],
}

/**
 * E7 — Mic exercises to try the real mic steps (/lesson/...?demo): a few
 * lessons get one that fits; the others hold one note.
 */
const DEMO_MIC: Record<string, LessonInput['micExercise']> = {
  // Mandolin: open strings on the staff, 8 notes.
  M4: {
    type: 'micNotes',
    promptRo: 'Cântă coarda liberă cerută de portativ, 8 note la rând',
    events: 'G3:q D4:q A4:q E5:q E5:q A4:q D4:q G3:q',
    timeSig: '4/4',
    bpm: 70,
    showFretboard: true,
  },
  M30: {
    type: 'micTremolo',
    promptRo: 'Notă de 4 timpi în tremolo măsurat',
    mode: 'measured',
    events: 'A4:w',
    timeSig: '4/4',
    bpm: 80,
  },
  M31: {
    type: 'micTremolo',
    promptRo: 'Tremolo liber 4 timpi: viteză și regularitate',
    mode: 'free',
    events: 'E5:w',
    timeSig: '4/4',
    bpm: 60,
  },
  M32: {
    type: 'micTremolo',
    promptRo: 'Tremolo cu schimbare de coardă',
    mode: 'free',
    events: 'E5:h A4:h D5:h A4:h',
    timeSig: '4/4',
    bpm: 60,
  },
  // Guitar.
  C5: {
    type: 'micChords',
    promptRo: 'Schimbă Em ↔ Am la fiecare măsură',
    measures: ['Em', 'Am', 'Em', 'Am'],
    timeSig: '4/4',
    bpm: 60,
    strum: { value: 'h', pattern: ['down', 'down'] },
  },
  C10: {
    type: 'micChords',
    promptRo: 'Colind simplu cu G, C, D, ritm ↓',
    measures: ['G', 'C', 'G', 'D', 'G', 'C', 'D', 'G'],
    timeSig: '4/4',
    bpm: 70,
    strum: { value: 'q', pattern: ['down', 'down', 'down', 'down'] },
  },
  C11: {
    type: 'micChords',
    promptRo: 'Ciupește acordurile Am și E',
    measures: ['Am', 'E', 'Am', 'E'],
    timeSig: '4/4',
    bpm: 60,
    technique: 'fingerpicking',
  },
  C14: {
    type: 'micNotes',
    promptRo: 'Melodie scurtă citită de pe portativ',
    events: 'E4:q F4:q G4:h B3:q C4:q D4:h',
    timeSig: '4/4',
    bpm: 70,
    showFretboard: true,
  },
}

export function demoUnits(instrument: InstrumentId): UnitInput[] {
  return (OUTLINE[instrument] ?? []).map(([titleRo, rows], u) => ({
    id: `unit-${String(u + 1).padStart(2, '0')}`,
    titleRo,
    lessons: rows.map(([id, title, learn, mic, kind]) => ({
      id,
      titleRo: title,
      summaryRo: learn || title,
      kind,
      // Stub steps of a few kinds, so the player (E6-03) can be clicked through.
      steps: [
        ...(DEMO_STEPS[id] ?? []),
        { type: 'explain', textRo: learn || title },
        {
          type: 'multipleChoice',
          promptRo: 'Întrebare de probă',
          answers: [{ textRo: 'Da' }, { textRo: 'Nu' }],
          correct: 0,
          explanationRo: 'Explicația răspunsului apare aici.',
        },
        { type: 'fretboardTap', promptRo: 'Atinge nota La', target: { kind: 'note', note: 'A4' } },
      ],
      ...(DEMO_MIC[id]
        ? { micExercise: DEMO_MIC[id] }
        : mic && !mic.startsWith(NO_MIC)
          ? {
              micExercise: {
                type: 'micNotes',
                promptRo: mic,
                events: 'A4:w',
                timeSig: '4/4',
                bpm: 60,
              },
            }
          : {}),
    })),
  }))
}
