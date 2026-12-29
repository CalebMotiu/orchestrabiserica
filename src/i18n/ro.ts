/**
 * All user-facing text lives here (Romanian only). Components must not hard-code
 * Romanian strings; src/i18n/no-hardcoded-strings.test.ts enforces this.
 */

/** Narrow no-break space, used as the thousands separator ("1 240 XP"). */
const THIN_SPACE = ' '

/** Formats an integer with thin-space thousands groups, e.g. 1240 -> "1 240". */
export function formatNumber(n: number): string {
  const sign = n < 0 ? '-' : ''
  const digits = String(Math.abs(Math.trunc(n)))
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE)
}

/**
 * Romanian plural: 1 -> one, 0 and 2–19 (and x01–x19) -> few, otherwise "de" + many.
 * Example: plural(1,'zi','zile') = "1 zi", plural(5,...) = "5 zile", plural(20,...) = "20 de zile".
 */
export function plural(n: number, one: string, few: string): string {
  const abs = Math.abs(n)
  const rest = abs % 100
  const num = formatNumber(n)
  if (abs === 1) return `${num} ${one}`
  if (abs === 0 || (rest >= 1 && rest <= 19)) return `${num} ${few}`
  return `${num} de ${few}`
}

/** How many times: "o dată", "de 2 ori", "de 20 de ori". */
function times(n: number): string {
  return n === 1 ? 'o dată' : `de ${plural(n, 'dată', 'ori')}`
}

const MONTHS = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
] as const

const SHORT_MONTHS = [
  'ian.',
  'feb.',
  'mar.',
  'apr.',
  'mai',
  'iun.',
  'iul.',
  'aug.',
  'sept.',
  'oct.',
  'nov.',
  'dec.',
] as const

const WEEKDAYS = ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'] as const

/** Day of month and month index (0–11). */
interface DayMonth {
  day: number
  month: number
}

export const ro = {
  app: {
    name: 'OrchestraBiserica',
    tagline: 'Învață să cânți acasă, pas cu pas.',
  },
  nav: {
    label: 'Navigare principală',
    lessons: 'Lecții',
    scores: 'Partituri',
    tuner: 'Acordor',
    settings: 'Setări',
  },
  common: {
    continue: 'Continuă',
    check: 'Verifică',
    retry: 'Încearcă din nou',
    close: 'Închide',
    back: 'Înapoi',
    start: 'Începe',
    gotIt: 'Am înțeles',
    comingSoon: 'în curând',
    loading: 'Se încarcă…',
  },
  instruments: {
    mandolin: 'Mandolină',
    guitar: 'Chitară',
    piano: 'Pian',
    mandola: 'Mandolă',
    bass: 'Chitară bas',
  },
  home: {
    title: 'Ce vrei să înveți?',
    subtitle: 'Alege un instrument și continuă de unde ai rămas.',
    comingSoonHeading: 'În curând',
    lessonsProgress: (done: number, total: number) =>
      `${formatNumber(done)} din ${plural(total, 'lecție', 'lecții')}`,
    starsLabel: (n: number) => plural(n, 'stea', 'stele'),
  },
  rewards: {
    xp: (n: number) => `${formatNumber(n)} XP`,
    xpGained: (n: number) => `+${formatNumber(n)} XP`,
    streakDays: (n: number) => plural(n, 'zi', 'zile'),
    streakLabel: (n: number) => `Seria: ${plural(n, 'zi', 'zile')} la rând`,
    starsOf: (n: number) => `${n} din 3 stele`,
  },
  pages: {
    lessonMap: 'Harta lecțiilor',
    lesson: 'Lecție',
    scores: 'Partituri',
    score: 'Partitură',
    projection: 'Mod proiecție',
    tuner: 'Acordor',
    settings: 'Setări',
    badges: 'Insigne',
    placeholder: 'Ecranul acesta se construiește în curând.',
  },
  notFound: {
    title: 'Pagina nu există',
    body: 'Se pare că te-ai rătăcit. Hai înapoi la lecții.',
    home: 'Mergi la început',
  },
  error: {
    title: 'Ceva n-a mers bine',
    body: 'Reîncarcă pagina. Progresul tău e salvat pe acest dispozitiv.',
    reload: 'Reîncarcă',
  },
  pwa: {
    updateAvailable: 'Actualizare disponibilă — reîncarcă',
    reload: 'Reîncarcă',
    offlineReady: 'Aplicația merge acum și fără internet.',
  },
  install: {
    title: 'Instalează aplicația',
    bannerTitle: 'Pune aplicația pe telefon',
    bannerText: 'Se deschide ca o aplicație, și fără internet.',
    install: 'Instalează',
    showHow: 'Arată-mi cum',
    later: 'Mai târziu',
    installed: 'Aplicația e instalată. O găsești printre aplicațiile telefonului.',
    intro:
      'Cu aplicația pe ecranul principal o deschizi dintr-o atingere și merge și fără internet.',
    iosSteps: [
      { title: 'Atinge butonul Partajează', text: 'E pătrățelul cu săgeată, jos în Safari.' },
      {
        title: 'Alege „Adaugă pe ecranul principal”',
        text: 'Derulează în jos în meniu până îl vezi.',
      },
      { title: 'Atinge „Adaugă”', text: 'Gata! Iconița apare printre aplicațiile tale.' },
    ],
    iosOtherBrowser:
      'Pe iPhone, instalarea merge cel mai sigur din Safari. Deschide această adresă în Safari și urmează pașii.',
    androidSteps: [
      { title: 'Deschide meniul browserului', text: 'Cele trei puncte de sus, din dreapta.' },
      { title: 'Alege „Instalează aplicația”', text: 'Sau „Adaugă pe ecranul principal”.' },
      { title: 'Confirmă', text: 'Iconița apare printre aplicațiile tale.' },
    ],
    desktopText:
      'Pe laptop, în Chrome sau Edge, caută butonul de instalare din dreapta barei de adrese.',
    stepNumber: (n: number) => `Pasul ${n}`,
  },
  privacy: {
    title: 'Despre și confidențialitate',
    open: 'Despre și confidențialitate',
    intro: 'OrchestraBiserica e făcută pentru orchestra bisericii. Nu strângem nimic despre tine.',
    points: [
      { title: 'Fără cont', text: 'Nu te înregistrezi și nu te conectezi nicăieri.' },
      {
        title: 'Fără date personale',
        text: 'Nu cerem nume, e-mail, vârstă sau telefon, și nu știm cine ești.',
      },
      {
        title: 'Progresul rămâne la tine',
        text: 'Stelele, XP-ul, seria și insignele se salvează doar pe acest dispozitiv. Nu pleacă pe niciun server. Dacă ștergi datele browserului sau schimbi telefonul, le poți muta cu „Exportă progresul” din Setări.',
      },
      {
        title: 'Microfonul ascultă doar cât cânți',
        text: 'Sunetul de la microfon e analizat pe loc, în telefon, ca să vedem ce notă cânți. Nu se înregistrează, nu se salvează și nu se trimite nicăieri.',
      },
      {
        title: 'Fără statistici și urmăritoare',
        text: 'Nu folosim analytics, reclame, cookie-uri de urmărire sau scripturi de la alții. Fonturile, sunetele și partiturile vin toate de la aplicația însăși.',
      },
    ],
    footer: 'Întrebări? Întreabă-l pe dirijor. El poate vedea tot ce face aplicația.',
    back: 'Înapoi la setări',
  },
  result: {
    lessonLabel: (lessonId: string) => `Lecția ${lessonId}`,
    title: {
      3: 'Bravo! Ai terminat lecția',
      2: 'Foarte bine! Ai terminat lecția',
      1: 'Ai terminat lecția',
    },
    message: {
      3: 'Toate notele la locul lor și în ritm.',
      2: 'Încă puțin și iei toate cele trei stele.',
      1: 'Un început bun. Mai exersează puțin și iei mai multe stele.',
    },
    xpGained: 'XP câștigat',
    accuracy: 'Acuratețe',
    percent: (ratio: number) => `${Math.round(ratio * 100)}%`,
    newBest: 'Record nou pentru lecția asta!',
    streakMilestone: (n: number) => `Seria ta: ${plural(n, 'zi', 'zile')} la rând!`,
    keptBest: (stars: number) => `Cel mai bun rezultat rămâne ${plural(stars, 'stea', 'stele')}.`,
    firstThreeStarsBonus: (xp: number) => `+${formatNumber(xp)} XP bonus: prima dată cu 3 stele`,
    tip: (text: string) => `Sfat: ${text}`,
    repeat: 'Repetă',
    continue: 'Continuă',
  },
  streak: {
    title: 'Seria ta',
    /** The words after the big number: "zi la rând", "zile la rând", "de zile la rând". */
    daysInARow: (n: number) => `${plural(n, 'zi', 'zile').replace(/^\S+ /, '')} la rând`,
    message: {
      activeToday: 'Ai exersat și azi. Flacăra arde până mâine seară.',
      atRisk: 'Cântă azi ca să păstrezi seria!',
      none: 'Termină o lecție azi ca să aprinzi flacăra.',
    },
    current: 'Seria de acum',
    best: 'Cea mai lungă',
    thisWeek: 'Săptămâna asta',
    weekdaysShort: ['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'],
    months: MONTHS,
    /** "7–13 decembrie", or "29 decembrie – 4 ianuarie" across months. */
    weekRange: (from: DayMonth, to: DayMonth) =>
      from.month === to.month
        ? `${from.day}–${to.day} ${MONTHS[to.month]}`
        : `${from.day} ${MONTHS[from.month]} – ${to.day} ${MONTHS[to.month]}`,
    dayLabel: (weekday: number, d: DayMonth, state: string) =>
      `${WEEKDAYS[weekday]} ${d.day} ${MONTHS[d.month]}: ${state}`,
    dayState: {
      practised: 'ai exersat',
      missed: 'fără exercițiu',
      today: 'azi, încă nu ai exersat',
      future: 'urmează',
    },
    celebrate: {
      title: (n: number) => `Felicitări! ${plural(n, 'zi', 'zile')} la rând!`,
      /** One line per milestone (STREAK_MILESTONES). */
      message: {
        3: 'Trei zile la rând. Ai prins ritmul!',
        7: 'O săptămână întreagă. Ești pe drumul cel bun!',
        14: 'Două săptămâni fără pauză. Mâinile tale învață!',
        30: 'O lună întreagă! Ești un adevărat muzician.',
      } as Partial<Record<number, string>>,
    },
    badgesLink: 'Vezi insignele',
  },
  badges: {
    title: 'Insigne',
    summaryCount: (earned: number, total: number) => `${earned} din ${total}`,
    summaryText: 'insigne câștigate.',
    next: (name: string) => `Următoarea: ${name}.`,
    allEarned: 'Le ai pe toate. Bravo!',
    allHeading: 'Toate insignele',
    earnedOn: (date: string) => `Câștigată ${date}`,
    today: 'azi',
    yesterday: 'ieri',
    shortDate: (day: number, month: number) => `${day} ${SHORT_MONTHS[month]}`,
    locked: 'încă necâștigată',
    toast: (name: string) => `Insignă nouă: ${name}!`,
    toastAction: 'Vezi',
    names: {
      'prima-lectie': 'Prima lecție',
      'primul-acord': 'Primul acord',
      'prima-melodie': 'Prima melodie',
      'serie-3': '3 zile la rând',
      'serie-7': '7 zile la rând',
      'serie-30': '30 de zile la rând',
      'unitate-3-stele': 'Unitate cu 3 stele',
      'cititor-de-note': 'Cititor de note',
      'maestrul-tremolo': 'Maestrul tremolo-ului',
      mandolinist: 'Mandolinist',
      chitarist: 'Chitarist',
    },
    hints: {
      'prima-lectie': 'Termină prima lecție',
      'primul-acord': 'Cântă acordul Em la chitară',
      'prima-melodie': 'Cântă prima melodie',
      'serie-3': 'Exersează 3 zile la rând',
      'serie-7': 'Exersează 7 zile la rând',
      'serie-30': 'Exersează 30 de zile la rând',
      'unitate-3-stele': 'Trei stele la toate lecțiile unei unități',
      'cititor-de-note': 'Cel puțin 2 stele la toate lecțiile de citit note',
      'maestrul-tremolo': 'Trei stele la lecția de tremolo liber',
      mandolinist: 'Treci examenul de mandolină',
      chitarist: 'Treci examenul de chitară',
    },
  },
  settings: {
    title: 'Setări',
    sound: 'Sunet',
    volume: 'Volum',
    volumeMarks: ['Încet', 'Tare'],
    percent: (ratio: number) => `${Math.round(ratio * 100)}%`,
    metronomeSound: 'Sunetul metronomului',
    metronomeSounds: { click: 'Clic', wood: 'Lemn', bell: 'Clopoțel' },
    mic: 'Microfon',
    micSensitivity: 'Sensibilitate',
    micLevels: ['Scăzută', 'Medie', 'Ridicată'],
    feedback: 'Răspunsuri',
    feedbackSounds: 'Sunete la răspuns',
    feedbackSoundsHint: 'Un sunet scurt de pian când răspunzi bine sau greșit.',
    haptics: 'Vibrații ușoare',
    hapticsHint: 'Telefonul vibrează scurt după fiecare răspuns.',
    micHint: 'Mai sus, dacă aplicația nu te aude când cânți încet.',
    progress: 'Progres',
    progressText:
      'Progresul se salvează doar pe acest dispozitiv. Exportă un fișier ca să-l muți pe alt telefon sau să-l păstrezi.',
    export: 'Exportă progresul',
    exported: 'Fișierul cu progresul a fost salvat.',
    exportFailed: 'Nu am putut salva fișierul. Mai încearcă o dată.',
    import: 'Importă progresul',
    importConfirmTitle: 'Înlocuiești progresul?',
    importConfirmText: (lessons: number, xp: number, badges: number) =>
      `Progresul de pe acest dispozitiv va fi înlocuit cu cel din fișier: ${plural(lessons, 'lecție terminată', 'lecții terminate')}, ${formatNumber(xp)} XP, ${plural(badges, 'insignă', 'insigne')}.`,
    importConfirm: 'Da, importă',
    imported: 'Progresul a fost importat.',
    importErrors: {
      tooLarge: 'Fișierul e prea mare ca să fie un progres OrchestraBiserica.',
      notJson: 'Fișierul nu poate fi citit. Alege fișierul .json exportat din aplicație.',
      notOurs: 'Fișierul acesta nu e un progres exportat din OrchestraBiserica.',
      newer:
        'Fișierul e dintr-o versiune mai nouă a aplicației. Actualizează aplicația și încearcă din nou.',
      invalid:
        'Fișierul e stricat sau incomplet, așa că nu l-am importat. Progresul tău a rămas neschimbat.',
      failed: 'Importul nu a reușit. Progresul tău a rămas neschimbat.',
    },
    reset: 'Resetează progresul',
    resetTitle: 'Ștergi tot progresul?',
    resetText:
      'Stelele, XP-ul, seria și insignele de pe acest dispozitiv se șterg și nu se pot recupera. Exportă progresul înainte, dacă vrei să-l păstrezi.',
    resetConfirm: 'Da, șterge progresul',
    resetFinalTitle: 'Ești sigur?',
    resetFinalText: 'Ultimul pas. După asta, progresul dispare definitiv.',
    resetFinalConfirm: 'Șterge definitiv',
    resetDone: 'Progresul a fost șters.',
    cancel: 'Renunță',
    about: 'Despre',
    version: (v: string) => `Versiunea ${v} · fără cont, fără date personale`,
  },
  mascot: {
    name: 'Figaro',
    neutral: 'Figaro',
    happy: 'Figaro e fericit',
    encouraging: 'Figaro te încurajează',
    celebrating: 'Figaro sărbătorește',
  },
  /** Solfège note names, keyed by letter step (used by src/core/pitch.ts). */
  notes: {
    C: 'Do',
    D: 'Re',
    E: 'Mi',
    F: 'Fa',
    G: 'Sol',
    A: 'La',
    B: 'Si',
  },
  /** Note value names, keyed by duration code (used by src/core/rhythm.ts). */
  durations: {
    w: 'întreagă',
    h: 'doime',
    q: 'pătrime',
    '8': 'optime',
    '16': 'șaisprezecime',
    dotted: 'cu punct',
    doubleDotted: 'cu două puncte',
    rest: (name: string) => `pauză de ${name}`,
  },
  /** Interval names, keyed by interval code (used by src/core/scales.ts). */
  intervals: {
    P1: 'prima perfectă',
    m2: 'secundă mică',
    M2: 'secundă mare',
    m3: 'terță mică',
    M3: 'terță mare',
    P4: 'cvartă perfectă',
    A4: 'cvartă mărită',
    d5: 'cvintă micșorată',
    P5: 'cvintă perfectă',
    m6: 'sextă mică',
    M6: 'sextă mare',
    m7: 'septimă mică',
    M7: 'septimă mare',
    P8: 'octavă perfectă',
    semitone: 'semiton',
    tone: 'ton',
  },
  /** Scale / key modes, e.g. "Do major", "La minor". */
  modes: {
    major: 'major',
    minor: 'minor',
  },
  /** Chord quality names, e.g. "Sol cu septimă" (used by src/core/chords.ts). */
  chordQualities: {
    maj: 'major',
    min: 'minor',
    '7': 'cu septimă',
    maj7: 'cu septimă mare',
    m7: 'minor cu septimă',
    dim: 'micșorat',
  },
  fretboard: {
    /** Added to a string name shared by two strings: "Mi grav", "Mi acut". */
    low: 'grav',
    high: 'acut',
    label: (instrument: string, from: number, to: number) =>
      `Grif de ${instrument.toLowerCase()}, tastele ${from}–${to}`,
    /** Accessible name of one tappable position. */
    position: (string: string, fret: number) =>
      fret === 0 ? `Coarda ${string} liberă` : `Coarda ${string}, tasta ${fret}`,
  },
  staff: {
    label: (measures: number) => `Portativ, ${plural(measures, 'măsură', 'măsuri')}`,
    /** Accessible name of one tappable note: "Do, pătrime", "Acord Sol, doime". */
    note: (name: string, duration: string, chord?: string) =>
      chord ? `${name}, ${duration}, acord ${chord}` : `${name}, ${duration}`,
  },
  chordDiagram: {
    label: (symbol: string, baseFret: number) =>
      baseFret > 1 ? `Acordul ${symbol}, de la tasta ${baseFret}` : `Acordul ${symbol}`,
  },
  lessonMap: {
    unit: (n: number) => `Unitatea ${n}`,
    lastUnit: 'Ultima',
    unitStats: (lessons: number, stars: number, maxStars: number) =>
      `${plural(lessons, 'lecție', 'lecții')} · ${formatNumber(stars)} din ${plural(maxStars, 'stea', 'stele')}`,
    next: 'Urmează',
    lessonEyebrow: (n: number, instrument: string) => `Lecția ${n} · ${instrument}`,
    node: (n: number, title: string, stars: number) =>
      `Lecția ${n}: ${title}, ${stars} din 3 stele`,
    kind: { normal: '', recap: 'Recapitulare', exam: 'Examen' },
    whatYouLearn: 'Ce înveți',
    micAtTheEnd: 'La final, la microfon',
    bestResult: 'Cel mai bun rezultat',
    noStarsYet: 'Încă nicio stea',
    emptyTitle: 'Lecțiile vin în curând',
    emptyBody: 'Pregătim lecțiile pentru acest instrument. Până atunci, explorează grif-ul.',
  },
  player: {
    progress: 'Progresul lecției',
    eyebrow: {
      explain: 'Explicație',
      multipleChoice: 'Alege răspunsul',
      fretboardTap: 'Atinge pe grif',
      staffRead: 'Citește notele',
      rhythmTap: 'Bate ritmul',
      build: 'Construiește',
      micNotes: 'Cântă la microfon',
      micTremolo: 'Tremolo la microfon',
      micChords: 'Acorduri la microfon',
      micSound: 'Ciupește o coardă',
      micTune: 'Acordează',
    },
    retry: 'Încă o dată',
    /** Eyebrow of an exercise from an earlier lesson (E6-10). */
    review: 'Recapitulare',
    correctTitle: 'Bravo! Corect.',
    wrongTitle: 'Aproape!',
    wrongWillRepeat: 'Nu-i nimic: îl mai încerci o dată la finalul lecției.',
    wrongLastTry: 'Nu-i nimic, mergem mai departe.',
    gotIt: 'Am înțeles',
    stepInProgress:
      'Exercițiul acesta e încă în pregătire. Apasă „Verifică” ca să treci mai departe.',
    saving: 'Se salvează rezultatul…',
    leaveTitle: 'Ieși din lecție?',
    leaveBody: 'Ce ai făcut în lecția asta nu se salvează.',
    stay: 'Rămân',
    leave: 'Ies din lecție',
    keyboardHint: 'Enter: Verifică / Continuă · Esc: ieși',
  },
  explain: {
    listenNote: 'Ascultă nota',
    listenChord: 'Ascultă acordul',
    listen: 'Ascultă',
    listenNotes: 'Ascultă notele',
    stop: 'Oprește',
  },
  fretboardTap: {
    noteInstruction: (note: string) => `Atinge căsuța în care apeși ca să cânți ${note}.`,
    chordInstruction: (chord: string) =>
      `Atinge căsuțele în care pui degetele pentru ${chord}. Atinge din nou un punct ca să-l scoți.`,
    fretNumbers: 'Numărul de sub grif e numărul căsuței.',
    /** Where a note is played, after "e": "la căsuța 3 pe coarda Mi". */
    where: (string: string, fret: number) =>
      fret === 0 ? `pe coarda ${string} liberă` : `la căsuța ${fret} pe coarda ${string}`,
    wrongNote: (note: string, where: string | undefined, tapped: string, tappedWhere: string) =>
      `${where ? `${note} e ${where}. ` : ''}Ai atins ${tapped}, ${tappedWhere}.`,
    wrongPlace: (note: string, where: string) =>
      `Ai atins tot ${note}, dar aici îl cânți ${where}.`,
    chordWrong: (chord: string, hits: number, total: number, extra: number) =>
      `La ${chord} pui ${total === 1 ? 'un deget' : `${total} degete`}: ai nimerit ${hits}.` +
      (extra > 0 ? ' Punctele roșii nu fac parte din acord.' : ''),
  },
  staffRead: {
    names: 'Numele notei',
    sharp: 'Diez',
    flat: 'Bemol',
    chosen: (note: string) => `Ai ales ${note}. Apasă Verifică.`,
    right: (note: string) => `Corect: ${note}.`,
    wrong: (right: string, chosen: string) => `Era ${right}, nu ${chosen}.`,
    progress: (n: number, total: number) => `Nota ${n} din ${total}`,
    timedIntro: (count: number, seconds: number) =>
      `${count} note în ${seconds}${seconds >= 20 ? ' de' : ''} secunde. Gata?`,
    start: 'Pornește',
    secondsLeft: (s: number) => `${s} s`,
    timeUp: 'Timpul a expirat.',
    summary: (right: number, total: number) =>
      right === total
        ? `Ai citit corect toate cele ${total} note.`
        : `Ai citit corect ${right} din ${total} note.`,
    rate: (perMinute: number) =>
      `Viteză: ${perMinute}${perMinute >= 20 ? ' de' : ''} ${perMinute === 1 ? 'notă' : 'note'} pe minut.`,
  },
  rhythmTap: {
    tempo: (bpm: number, timeSig: string) => `${bpm} BPM · ${timeSig}`,
    pad: 'Atinge',
    start: 'Pornește',
    padHint: 'Atinge pad-ul (sau Space) pe fiecare notă. Nu atinge în pauze.',
    listen: 'Ascultă ritmul',
    live: (onTime: number, total: number) => `${onTime} din ${total} note la timp`,
    summary: (onTime: number, total: number) =>
      onTime === total
        ? `Toate cele ${total} note la timp.`
        : `${onTime} din ${total} note la timp.`,
    restTaps: (n: number) => `Ai atins în pauză ${times(n)}.`,
    extraTaps: (n: number) => `Ai atins ${times(n)} în plus.`,
    mostlyEarly: 'Ai grăbit: ascultă metronomul și așteaptă bătaia.',
    mostlyLate: 'Ai întârziat: atinge exact pe bătaie.',
    timing: { ok: 'la timp', early: 'devreme', late: 'târziu', missed: 'ratată' },
    noteTiming: (n: number, timing: string) => `Nota ${n}: ${timing}`,
    feedback: 'Cum ai bătut fiecare notă',
  },
  build: {
    tone: 'ton',
    semitone: 'semiton',
    scaleInstruction: (from: string) => `Atinge notele în ordine, de la ${from} la ${from}.`,
    scaleOnBoard: (from: string) => `Atinge pe grif notele gamei, în ordine, de la ${from} în sus.`,
    slot: (n: number) => `Nota ${n}`,
    slotFilled: (n: number, note: string) => `Nota ${n}: ${note}. Atinge ca s-o scoți.`,
    notes: 'Note de ales',
    undo: 'Șterge ultima',
    listenScale: 'Ascultă gama',
    scaleAnswer: (scale: string, notes: string, formula: string) =>
      `Gama ${scale}: ${notes}. Formula: ${formula}.`,
    chordInstruction: (symbol: string) => `Alege notele acordului ${symbol}.`,
    chordAnswer: (symbol: string, name: string, notes: string) =>
      `${symbol} (${name}) are notele ${notes}.`,
    listenChord: 'Ascultă acordul',
    degreesInstruction: (key: string) =>
      `Scrie treapta sub fiecare acord, în ${key}. Atinge un acord, apoi cifra.`,
    degreesAnswer: (key: string, pairs: string) => `În ${key}: ${pairs}.`,
    transposeInstruction: (from: string, to: string) =>
      `Acordurile sunt în ${from}. Alege-le pe cele din ${to}, pe aceleași trepte.`,
    transposeAnswer: (key: string, chords: string) => `În ${key}: ${chords}.`,
    chordSlot: (n: number, chord: string) => `Acordul ${n}, ${chord}`,
    degrees: 'Trepte',
    chords: 'Acorduri de ales',
    listen: 'Ascultă',
  },
  choice: {
    play: 'Ascultă',
    playSlow: 'Ascultă rar',
    answers: 'Variante de răspuns',
  },
  explore: {
    title: {
      mandolin: 'Explorează mandolina',
      guitar: 'Explorează chitara',
      piano: 'Explorează pianul',
      mandola: 'Explorează mandola',
      bass: 'Explorează basul',
    },
    link: {
      mandolin: 'Explorează mandolina liber',
      guitar: 'Explorează chitara liber',
      piano: 'Explorează pianul liber',
      mandola: 'Explorează mandola liber',
      bass: 'Explorează basul liber',
    },
    hint: 'Atinge orice loc de pe grif ca să auzi nota.',
    back: 'Înapoi la harta lecțiilor',
    noteHeading: 'Nota atinsă',
    pickNote: 'Atinge griful și vezi aici numele notei și unde se scrie pe portativ.',
    letterName: (letter: string) => `În litere: ${letter}`,
    chordsHeading: 'Acorduri',
    chordsHint: 'Alege un acord ca să-l vezi și să-l auzi.',
    chordGroups: { maj: 'Majore', min: 'Minore', '7': 'Cu septimă' },
    chordChip: (symbol: string, variant: string) => (variant ? `${symbol} · ${variant}` : symbol),
    variants: { open: '', easy: 'ușor', mini: 'mic', barre: 'barré' },
    strumAgain: 'Cântă din nou',
  },
  metronome: {
    open: 'Metronom',
    openRunning: (bpm: number) => `Metronom, pornit la ${bpm} BPM`,
    title: 'Tempo și metronom',
    tempo: 'Tempo',
    bpm: (bpm: number) => `${bpm} BPM`,
    marks: ['Încet', 'Normal', 'Repede'],
    slower: 'Mai încet',
    faster: 'Mai repede',
    start: 'Pornește metronomul',
    stop: 'Oprește metronomul',
    clicks: 'Metronom',
    countIn: (beats: number) => `Numărătoare înainte (${plural(beats, 'timp', 'timpi')})`,
    accent: 'Accent pe primul timp',
    beatsPerMeasure: 'Timpi în măsură',
    meter: (beats: number) => `${beats}/4`,
    done: 'Gata',
    beat: (n: number, total: number) => `Timpul ${n} din ${total}`,
    stopped: 'Metronom oprit',
    getReady: 'Pregătește-te…',
    summary: (bpm: number, beats: number) => `${bpm} BPM · ${beats}/4`,
  },
  /** E7-01, E7-08 — Microphone: permission, help when blocked, level, noise. */
  mic: {
    permissionTitle: 'Pornim microfonul?',
    permissionText: 'Avem nevoie de microfon ca să te auzim cântând. Nu înregistrăm nimic.',
    permissionPoints: [
      'Sunetul rămâne pe telefonul tău.',
      'Telefonul te întreabă imediat: apasă „Permite”.',
      'Microfonul se oprește singur când ieși din exercițiu.',
    ],
    start: 'Pornește microfonul',
    asking: 'Apasă „Permite” când te întreabă telefonul.',
    notNow: 'Nu acum',
    technicalDetail: 'Detaliu tehnic',
    deniedTitle: 'Nu te auzim încă',
    deniedText: 'Microfonul e blocat pentru aplicație. Îl pornești în câțiva pași.',
    platforms: { android: 'Android', ios: 'iPhone' },
    /** How to allow the mic again, in the browser and in the installed app. */
    deniedSteps: {
      android: [
        'Apasă pe lacătul de lângă adresa paginii, sus.',
        'Alege Permisiuni, apoi Microfon.',
        'Alege Permite și revino aici.',
      ],
      androidInstalled: [
        'Deschide Chrome și apasă ⋮ (sus, în dreapta), apoi Setări.',
        'Alege Setări pentru site-uri, apoi Microfon.',
        'Găsește OrchestraBiserica, alege Permite și revino aici.',
      ],
      ios: [
        'Apasă pe „aA” din bara cu adresa paginii.',
        'Alege Setări site web, apoi Microfon.',
        'Alege Permite și revino aici.',
      ],
      iosInstalled: [
        'Deschide Setări pe iPhone, apoi Safari.',
        'Coboară la Microfon și alege Întreabă sau Permite.',
        'Închide aplicația de tot și deschide-o din nou.',
      ],
    },
    busyTitle: 'Microfonul e ocupat',
    busyText:
      'Altă aplicație folosește acum microfonul (un apel, o înregistrare). Închide-o și încearcă din nou.',
    askHelp: 'Nu reușești? Roagă un părinte sau dirijorul să te ajute.',
    retry: 'Încearcă din nou',
    skip: 'Continuă fără verificare',
    unsupportedTitle: 'Microfonul nu merge aici',
    unsupported: {
      insecure: 'Pagina trebuie deschisă cu https ca microfonul să meargă.',
      noApi:
        'Browserul acesta nu poate folosi microfonul. Încearcă în Chrome (Android) sau Safari (iPhone).',
      noDevice: 'Nu am găsit niciun microfon pe acest dispozitiv.',
      blocked: 'Microfonul e blocat.',
      busy: 'Microfonul e ocupat.',
      failed: 'Microfonul nu a pornit. Încearcă din nou.',
    },
    hearing: 'Te aud',
    notHearing: 'Nu te aud încă',
    hears: (note: string) => `Aud: ${note}`,
    playLouder: 'Cântă mai tare sau apropie telefonul.',
    tooNoisy: 'Prea mult zgomot în jur. Caută un loc mai liniștit.',
    level: 'Nivelul sunetului',
    measuring: 'Ascult liniștea din cameră…',
  },
  /** E7-03, E7-05, E7-07 — Mic exercises, shared parts. */
  micExercise: {
    tempo: (bpm: number, timeSig: string) => `${bpm} BPM · ${timeSig}`,
    start: 'Pornește',
    pause: 'Pauză',
    slower: 'Mai încet',
    faster: 'Mai repede',
    tempoLabel: (bpm: number, lesson: number) =>
      bpm === lesson ? `Tempo: ${bpm} BPM` : `Tempo: ${bpm} BPM (în lecție: ${lesson})`,
    percent: (ratio: number) => `${Math.round(ratio * 100)}%`,
    beat: (n: number, total: number) => `timpul ${n} din ${total}`,
    listen: 'Ascultă',
  },
  /** E7-03 — Play the notes. */
  micNotes: {
    practice: 'Exersează fără metronom',
    practiceHint: 'Te aștept la fiecare notă. Fără metronom primești cel mult o stea.',
    firstNote: (note: string, where: string) => `Prima notă: ${note}, ${where}`,
    heardInstead: (heard: string, expected: string) => `Ai cântat ${heard}, nu ${expected}.`,
    summary: (notes: number, timing: number) =>
      `Note corecte: ${Math.round(notes * 100)}% · La timp: ${Math.round(timing * 100)}%`,
    practiceSummary: (notes: number) =>
      `Note corecte din prima: ${Math.round(notes * 100)}%. Cu metronomul poți lua mai multe stele.`,
    restErrors: (n: number) => `Ai cântat în pauză ${times(n)}.`,
    marks: { correct: 'corect', wrong: 'greșit', missed: 'ratat' },
    noteStatus: (n: number, note: string, mark: string) => `Nota ${n}, ${note}: ${mark}`,
  },
  /** E8-01 — M1: pluck any string. */
  micSound: {
    heard: (n: number, total: number) => `Am auzit ${n} din ${total}`,
    waiting: 'Ciupește o coardă…',
    done: 'Te aud! Instrumentul tău sună.',
    pluck: (n: number) => `Ciupitura ${n}`,
  },
  /** E8-01 — M2: tune the strings. */
  micTune: {
    tuneString: (name: string) => `Acordează coarda ${name}`,
    holdHint: 'Ține coarda să sune până rămâne verde.',
    tuned: 'Acordată!',
    done: 'Toate corzile sunt acordate.',
    progress: (n: number, total: number) => `${n} din ${total} corzi acordate`,
  },
  /** E7-05 — Tremolo. */
  micTremolo: {
    speed: 'Viteză',
    regularity: 'Regularitate',
    levels: { good: 'Bună', close: 'Aproape', low: 'Mai exersează' },
    speedValue: (strokes: number) => `${strokes.toFixed(1).replace('.', ',')} lovituri/s`,
    regularityValue: (level: string, percent: number) => `${level} · ${percent}%`,
    holdNote: (note: string) => `Ține nota ${note} în tremolo`,
    tips: {
      slow: 'Mai repede: lovituri scurte, din încheietură.',
      uneven: 'Încheietura mai moale: loviturile să fie la fel de dese.',
      wrongNote: 'Verifică nota: apasă coarda și căsuța din portativ.',
      good: 'Foarte bine! Ține-o tot așa.',
    },
    summary: (speed: number, regularity: number) =>
      `Viteză: ${speed.toFixed(1).replace('.', ',')} lovituri/s · Regularitate: ${Math.round(regularity * 100)}%`,
    noteHeld: 'Nota a fost cea bună.',
    noteNotHeld: 'Nota nu a fost cea din portativ.',
    open: (string: string) => `Coarda ${string} liberă`,
    fretted: (string: string, fret: number) => `Coarda ${string}, căsuța ${fret}`,
  },
  /** E7-07 — Chord changes. */
  micChords: {
    now: 'Acum',
    next: 'Urmează',
    measure: (n: number, total: number) => `Măsura ${n} din ${total}`,
    capo: (fret: number) => `Capodastru la căsuța ${fret}`,
    heard: (chord: string) => `Aud: ${chord}`,
    summary: (chords: number, changes: number, rhythm: number) =>
      `Acorduri: ${Math.round(chords * 100)}% · Schimbări la timp: ${Math.round(changes * 100)}% · Ritm: ${Math.round(rhythm * 100)}%`,
    fingerpickingSummary: (chords: number) => `Acorduri recunoscute: ${Math.round(chords * 100)}%`,
    marks: { correct: 'acord bun', wrong: 'alt acord', missed: 'nu s-a auzit' },
    measureStatus: (n: number, chord: string, mark: string) => `Măsura ${n}, ${chord}: ${mark}`,
  },
  /** E7-04 — Latency calibration (Settings). */
  calibration: {
    title: 'Sincronizare',
    label: 'Întârzierea dispozitivului',
    value: (ms: number) => (ms === 0 ? 'nemăsurată' : `${ms > 0 ? '+' : '−'}${Math.abs(ms)} ms`),
    hint: 'Ca aplicația să știe exact când cânți pe bătaie. Fă-o o dată pe fiecare telefon.',
    open: 'Calibrează',
    intro: (clicks: number) =>
      `Vei auzi ${plural(clicks, 'clic', 'clicuri')} după numărătoare. Ciupește o coardă (sau bate din palme) exact pe fiecare clic.`,
    start: 'Pornește',
    listening: (n: number, total: number) => `Clicul ${n} din ${total}`,
    result: (ms: number) => `Am măsurat ${ms} ms.`,
    save: 'Salvează',
    again: 'Încă o dată',
    reset: 'Pune la zero',
    failed: {
      tooFew: 'Nu te-am auzit destul. Cântă mai tare, pe fiecare clic, și încearcă din nou.',
      scattered: 'Loviturile n-au fost la fel față de clicuri. Mai încearcă o dată, cât mai exact.',
    },
    close: 'Închide',
  },
  /** E7-02 — Tuner screen. */
  tuner: {
    auto: 'Auto',
    autoHint: 'Găsește singur coarda pe care o ciupești',
    tooLow: 'Prea jos',
    tooHigh: 'Prea sus',
    inTune: 'Acordat',
    lowHint: 'Prea jos: strânge puțin cheia.',
    highHint: 'Prea sus: slăbește puțin cheia.',
    strings: 'Coarda',
    waiting: 'Ciupește o coardă…',
    reading: (hz: number, cents: number) =>
      `${formatNumber(Math.round(hz))} Hz · ${cents > 0 ? '+' : cents < 0 ? '−' : ''}${plural(Math.abs(cents), 'cent', 'cenți')}`,
    stringButton: (name: string) => `Coarda ${name}: ascult-o și acord-o`,
    needle: (cents: number) =>
      cents === 0
        ? 'Exact pe notă'
        : `${plural(Math.abs(cents), 'cent', 'cenți')} ${cents < 0 ? 'prea jos' : 'prea sus'}`,
    instrument: 'Instrumentul',
  },
  library: {
    searchLabel: 'Caută o piesă',
    searchPlaceholder: 'Caută o piesă',
    filterLabel: 'Instrument',
    filterAll: 'Toate',
    count: (n: number) => (n === 1 ? '1 PIESĂ' : `${n} PIESE`),
    empty: 'Nicio piesă nu se potrivește cu căutarea.',
    clearFilters: 'Arată toate piesele',
    loading: 'Se încarcă piesele…',
    error: 'Nu am putut încărca lista de piese.',
    lastOpened: 'Deschisă ultima dată',
    open: (title: string) => `Deschide ${title}`,
    preview: 'Previzualizează un fișier',
    previewHint: 'Vezi un fișier MusicXML înainte să-l publici. Rămâne doar pe acest dispozitiv.',
  },
  scorePlayer: {
    loading: 'Se încarcă partitura…',
    error: 'Nu am putut deschide partitura.',
    notFound: 'Nu găsim piesa asta.',
    back: 'Înapoi la partituri',
    partTabs: 'Partea',
    measureOf: (n: number, total: number) => `măsura ${n} din ${total}`,
    measureProgress: (n: number, total: number) => `Măsura ${n} din ${total}`,
    play: 'Pornește',
    pause: 'Pauză',
    restart: 'De la început',
    tempo: 'Tempo',
    tempoValue: (percent: number, bpm: number) => `${percent}% · ${bpm} BPM`,
    metronome: 'Metronom',
    metronomeOn: 'Metronom pornit',
    metronomeOff: 'Metronom oprit',
    countIn: 'Numărătoare înainte',
    jumpTo: 'Sari la măsura',
    section: 'Cântă doar o parte',
    fromMeasure: 'De la măsura',
    toMeasure: 'Până la măsura',
    repeats: 'Cu repetări',
    chordsView: 'Acorduri',
    notesView: 'Note',
    viewLabel: 'Ce arată sub partitură',
    noteNames: 'Numele notelor',
    now: 'Acum',
    next: 'Urmează',
    changeSoon: 'Schimbă acordul!',
    noInstrument: 'Partea asta nu are note pentru un instrument.',
    pickInstrument: 'Alege instrumentul pentru această parte',
    unknownChord: (symbol: string) => `Acord necunoscut: ${symbol}`,
    projection: 'Mod proiecție',
    sound: 'Sunet',
    mute: (name: string) => `Oprește sunetul: ${name}`,
    unmute: (name: string) => `Pornește sunetul: ${name}`,
    solo: (name: string) => `Doar ${name}`,
    parts: 'Părți',
  },
  projection: {
    fullscreen: 'Ecran complet',
    exitFullscreen: 'Ieși din ecran complet',
    slower: 'Mai încet',
    faster: 'Mai repede',
    shortcuts: 'Spațiu: pornește/oprește · ↑↓ tempo · ←→ măsuri · R: de la început',
    rhythm: 'Ritm',
    strum: 'Lovitură în jos',
    wakeLock: 'Ecranul rămâne aprins cât rulează piesa.',
    parts: 'Părțile afișate',
  },
  preview: {
    title: 'Previzualizare',
    banner: 'Previzualizare — nu e publicată',
    pick: 'Alege un fișier .musicxml sau .mxl',
    drop: 'Fișierul rămâne doar pe acest dispozitiv.',
    warnings: 'Atenție la fișier',
    noWarnings: 'Fișierul se citește fără probleme.',
    again: 'Alt fișier',
    unreadable: 'Fișierul nu poate fi citit',
  },
  ui: {
    progress: 'Progres',
    toastClose: 'Închide mesajul',
  },
} as const

export type Strings = typeof ro
export type InstrumentId = keyof Strings['instruments']
