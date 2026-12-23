# Reguli pentru conținutul lecțiilor

Regulile se aplică tuturor lecțiilor (mandolină, chitară, și cele de mai târziu). Fișierele de conținut stau în `src/content/<instrument>/unit-NN.ts`; `npm run validate-content` le verifică în CI.

## Textul pentru copii (12–16 ani)

- Română simplă, propoziții scurte, adresare cu „tu”. Ton încurajator, fără ironie și fără „copilărești”.
- **Cel mult 2 propoziții** pe ecran de explicație. Ideea principală în **bold**.
- Note: Do-Re-Mi-Fa-Sol-La-Si în lecții; simbolurile acordurilor cu litere (C, D, Em, Am). Corzile: Sol, Re, La, Mi.
- Simboluri în text: `{#}` ♯, `{b}` ♭, `{n}` ♮, `{q}` ♩, `{8}` ♪ (vezi `richText.ts`).
- Tot textul vizibil e în română. Codul și comentariile sunt în engleză.

## Structura unei lecții (8–12 minute)

1. **1–3 pași de explicație** (`explain`), cu instrumentul vizual: grif, portativ sau diagramă, plus „Ascultă” unde ajută.
2. **2–4 exerciții interactive**: `multipleChoice`, `fretboardTap`, `staffRead`, `rhythmTap`, `build`.
3. **1–2 pași de recapitulare** (E6-10): alese automat din lecțiile anterioare; `reviewFrom` numește lecțiile de unde vin.
4. **1 exercițiu cu microfonul** (`micExercise`). Unde curriculumul spune „Fără microfon”, în locul lui vine un exercițiu interactiv cronometrat.

Ultima lecție dintr-o unitate e o recapitulare (`kind: 'recap'`), cu o melodie scurtă. Examenul final (`kind: 'exam'`) e ultima lecție a ultimei unități.

## Muzica

- **Melodiile nu se scriu din memorie și nu se inventează**: colinde, imnuri, melodiile de recapitulare și de examen vin de la Caleb (note sau fișier MusicXML). Înainte de o lecție care are nevoie de melodie, se cere melodia.
- Exercițiile tehnice scurte (game, corzi libere, tipare de ritm) pot fi generate.
- Gamele se construiesc din `src/core/scales.ts` (`buildScale`, `scaleOfKey`), nu se scriu de mână.
- Tempo: lecțiile începătorilor la 60–70 BPM; copilul îl poate scădea.
- Un exercițiu folosește doar notele introduse până la lecția respectivă: lecția scrie `introduces: [...]`, iar validatorul verifică restul (de la prima lecție care are `introduces`).
- Măsurile sunt complete; notele nu trec peste bara de măsură (legătura se scrie cu `~`).
- Pozițiile de pe grif: `string` 0 = coarda cea mai joasă (mandolină: 0 Sol, 1 Re, 2 La, 3 Mi).

## Pași speciali pentru primele lecții

- `micSound` (M1): ciupește orice coardă; aplicația confirmă că aude.
- `micTune` (M2): acordorul din aplicație, coardă cu coardă, până devine verde.
- `picking: true` pe portativ, `micNotes` și `rhythmTap` arată săgețile ↓↑ sub note (optimi, șaisprezecimi).

## Verificare

`npm run validate-content` trebuie să treacă. Raportul numește fișierul, lecția și pasul.
