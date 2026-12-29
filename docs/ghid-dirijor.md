# Ghid pentru dirijor: cum adaugi o partitură

Adăugarea unei piese durează cam două minute. Ai nevoie de un fișier **MusicXML** (`.musicxml` sau `.mxl`) și de un cont GitHub cu drept de scriere în proiect.

## 1. Pregătește partitura în MuseScore

1. Deschide piesa în MuseScore (sau scrie-o nouă).
2. **Numele părților decide instrumentul.** Aplicația recunoaște o parte după nume:
   - un nume care conține **Mandolin** sau **Mandolină** → mandolină;
   - un nume care conține **Guitar** sau **Chitară** → chitară.

   Exemple bune: `Mandolin 1`, `Mandolină 2`, `Chitară`, `Guitar`. Dacă sunt două mandoline, aplicația le arată cu numele întreg (`Mandolin 1`, `Mandolin 2`); dacă e una singură, arată doar „Mandolină”.
   Cum redenumești: în panoul **Instrumente** (tasta `I`) → alege partea → numele din dreapta.
3. **Acordurile pentru chitară** trebuie să fie _simboluri de acord adevărate_, nu text liber: selectează prima notă a măsurii și apasă **Ctrl+K** (Cmd+K pe Mac), apoi scrie `C`, `G7`, `Am`, `D/F#` și apasă Spațiu pentru a trece la următorul. Acordurile apar în aplicație ca litere (C, D, Em) și cu diagrama de chitară. Un acord pe care aplicația nu-l cunoaște apare ca avertisment la previzualizare.
4. Pune **titlul** în primul tact (Adaugă → Text → Titlu) și, dacă vrei, compozitorul. Tempoul, tonalitatea și măsura se citesc din partitură.
5. Verifică în MuseScore că măsurile sunt complete și că repetițiile sunt corecte (aplicația le desfășoară la redare).

## 2. Exportă MusicXML

**MuseScore:** _Fișier → Export_ → alege **MusicXML necomprimat** (`.musicxml`) sau **MusicXML comprimat** (`.mxl`). Ambele merg; `.mxl` e mai mic.

**Sibelius:** _Fișier → Export → MusicXML_ → salvează `.musicxml` (sau `.mxl`).

> Nu merge formatul „timewise”. Dacă programul îți oferă mai multe variante, alege „partwise”, adică cel obișnuit.

## 3. Dacă ai doar PDF

MuseScore 4 poate importa un PDF printr-un serviciu online (_Fișier → Import PDF_, cere internet și cont MuseScore; meniul poate arăta diferit în versiunea ta). Rezultatul **trebuie verificat nota cu nota**: recunoașterea greșește des ritmurile, alterațiile și pauzele. Corectează în MuseScore, apoi exportă ca la pasul 2. Dacă nu iese, rescrie piesa manual: 15 minute pentru o melodie simplă.

## 4. Verifică fișierul cu „Previzualizează”

Înainte să-l publici, vezi cum arată în aplicație:

1. Deschide aplicația → **Partituri** → jos, butonul **Previzualizează un fișier**.
2. Alege fișierul. El **rămâne doar pe telefonul tău**, nu se trimite nicăieri.
3. Citește **Atenție la fișier**: dacă scrie „Fișierul se citește fără probleme.”, ești bine. Avertismentele uzuale:
   - _Partea „…” nu se potrivește cu mandolina sau chitara_: redenumește partea (pasul 1.2);
   - _Acord necunoscut „…”_: rescrie acordul ca simbol de acord (pasul 1.3).
4. Apasă Pornește și ascultă: notele, tempoul și repetițiile trebuie să fie cele așteptate. Verifică și **Mod proiecție**.

## 5. Pune fișierul în `public/scores/`

De pe site-ul GitHub, fără să instalezi nimic:

1. Deschide depozitul `CalebMotiu/orchestrabiserica` pe github.com, ramura **main**.
2. Intră în folderul `public` → `scores`.
3. **Add file → Upload files**, trage fișierul acolo.
4. **Numele fișierului** devine adresa piesei. Folosește un nume scurt, cu numărul și titlul, de exemplu `16-doamne-te-iubesc.mxl`. Diacriticele și spațiile sunt acceptate (se transformă singure), dar numele simplu e mai sigur. Nu folosi numele `preview`.
5. Jos, la **Commit changes**, scrie o descriere (de exemplu „Adaug: Doamne, te iubesc”) și alege **Commit directly to the main branch**.
6. Așteaptă 1–2 minute: GitHub verifică fișierul (semnul verde ✓ lângă commit). **Dacă apare un X roșu**, deschide detaliile: mesajul spune care fișier e stricat și de ce. Corectează-l și încarcă-l din nou (același nume înlocuiește versiunea veche).

Lista de piese (`manifest.json`) se face singură la fiecare construire a aplicației, **nu o edita**.

## 6. Când ajunge la copii?

Nu pe loc. Copiii primesc piesa **după următoarea actualizare a aplicației**:

- după commit, aplicația se publică singură în câteva minute;
- data viitoare când copilul deschide aplicația cu internet, apare mesajul **„Actualizare disponibilă — reîncarcă”**; după **Reîncarcă** piesa e în listă și merge și fără internet;
- ca să te asiguri că a ajuns: deschide aplicația pe telefonul tău, apasă Reîncarcă la mesaj și caută piesa în **Partituri**.

Spune-le copiilor să deschidă aplicația o dată cu internet înainte de repetiție.

## Probleme frecvente

| Ce vezi                                          | Cauza și soluția                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Piesa nu apare în listă                          | Actualizarea n-a ajuns încă: reîncarcă aplicația; verifică dacă build-ul de pe GitHub e verde |
| Nu se aude/arată chitara                         | Partea nu are „Guitar”/„Chitară” în nume                                                      |
| Chitara arată notele, dar nu diagramele de acord | Acordurile sunt text liber, nu simboluri de acord (Ctrl+K)                                    |
| „XML stricat” la build                           | Exportă din nou fișierul; nu-l edita cu un editor de text                                     |

## Lista de verificare (de la început la sfârșit)

- [ ] Părțile se numesc Mandolin/Mandolină și Guitar/Chitară
- [ ] Acordurile sunt simboluri de acord (Ctrl+K)
- [ ] Exportat MusicXML (`.mxl` sau `.musicxml`)
- [ ] Previzualizat: „Fișierul se citește fără probleme.”
- [ ] Încărcat în `public/scores/` pe ramura `main`
- [ ] Build verde pe GitHub
- [ ] După „Actualizare disponibilă”, piesa e în Partituri și cântă

> Notă pentru cine pregătește ghidul: acceptarea „un colind real, de la un capăt la altul” din cardul E11-06 se bifează după ce îl parcurgi o dată cu un colind adevărat.
