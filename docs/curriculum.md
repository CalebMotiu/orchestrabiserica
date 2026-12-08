OrchestraBiserica — Curriculum și Backlog
Dec 6, 2026 · @Motiu Caleb
Decizii de produs și stack tehnic
OrchestraBiserica este o aplicație web instalabilă (PWA), în română, pentru copii de 12–16 ani care învață singuri acasă, cu instrumentul real lângă ei. Primele instrumente sunt mandolina și chitara, construite în paralel; pianul, mandola și chitara bas vin într-o fază următoare.
Subiect
Decizie
Utilizatori
Copii 12–16 ani, acasă; dirijorul la repetiții (laptop, tabletă, proiector)
Limbă
Doar română
Conturi și date
Fără login, fără date personale. Progresul se salvează anonim, doar pe dispozitiv (IndexedDB)
Gamificare
Stele 1–3 pe exercițiu, XP, serie zilnică (streak), insigne; orice exercițiu se poate relua
Acces la lecții
Toate lecțiile deschise de la început, fără deblocare pe rând
Notație
Mandolină: portativ + Do-Re-Mi. Chitară: portativ cu note Do-Re-Mi și acorduri deasupra în C-D-E
Chitară, ritm
Portativul arată linia melodică, cu acordul deasupra și săgeți ↓↑ pentru ritm
Chitară, ciupit
Portativul arată notele ciupite efectiv, cu acordul deasupra
Microfon
Mandolină: detecție precisă a notei + tremolo (rapid și uniform). Chitară: verificare aproximativă a acordului. Pian: fără microfon
Partituri
Doar MusicXML adăugat de dirijor în folderul public/scores/ din GitHub; publicate automat la fiecare push
Player partitură
Rând care derulează stânga → dreapta pe tempo fix reglabil, cu instrumentul vizual sincronizat dedesubt
Mod proiecție
Disponibil tuturor: ecran mare, partitura derulată și mai multe instrumente vizuale simultan
Dispozitive
Telefon în principal (majoritatea Android, câteva iPhone); laptop și tabletă pentru dirijor; totul offline
Sunete
Sintetizate
Repertoriu
Colinde și imnuri creștine adăugate de dirijor
Acordaje
Mandolină Sol-Re-La-Mi; chitară standard Mi-La-Re-Sol-Si-Mi; mandolă Do-Sol-Re-La; bas 4 corzi Mi-La-Re-Sol
Stack tehnic
Zonă
Alegere
De ce
Framework
React + TypeScript + Vite
Cel mai bun rezultat cu Claude Code; ecranele din Claude Design se transferă ușor
Stil
Tailwind CSS
Design system din Claude Design transformat în tokeni
Rutare
React Router
Ecrane: acasă, hartă lecții, lecție, partituri, proiecție, setări
Stare + salvare
Zustand + Dexie (IndexedDB)
Progres anonim pe dispozitiv, supraviețuiește offline
PWA
vite-plugin-pwa (Workbox)
Instalare pe telefon, offline complet, actualizare automată
Portativ în lecții
VexFlow
Note, durate, diez/bemol, acorduri deasupra
Partituri MusicXML
OpenSheetMusicDisplay (OSMD)
Citește MusicXML, randează pe VexFlow, are cursor pentru derulare
Grif și pian
Componente SVG proprii, pe configurație de acordaj
Aspectul din PianoRo; mandola și basul devin doar o configurație nouă
Sunet
Tone.js
Sunete sintetizate, metronom precis
Microfon
pitchy (notă), Meyda (cromă pentru acorduri), detecție de atac (tremolo)
Rulează local în browser, fără server
Teste
Vitest + Testing Library; Playwright pentru fluxuri
Nucleul muzical trebuie să fie corect
Hosting
Cloudflare Pages, plan gratuit, legat de GitHub
Static, HTTPS (necesar pentru microfon), deploy la fiecare push
Adresa gratuită va fi de forma orchestrabiserica.pages.dev; un domeniu propriu este opțional și se poate adăuga oricând.
Ordinea de lucru
Lucrul merge în 13 faze, numerotate de la 0 la 12. Regula principală: o primă unitate de mandolină completă, de la ecranul de start până la exercițiul cu microfonul, ajunge la copii înainte de restul conținutului. Așa afli devreme ce le place și ce nu, înainte să scrii 75 de lecții.
1.  Faza 0 — Pregătire (E0). Repo nou pe GitHub orchestrabiserica, board-ul Trello cu etichetele de epic, cont Cloudflare. Pui în repo un fișier CLAUDE.md cu deciziile de mai sus, ca fiecare sesiune de Claude Code să pornească cu același context.
2.  Faza 1 — Curriculum. Citești și corectezi secțiunile de curriculum din acest document. Ele devin fișierele de conținut ale lecțiilor.
3.  Faza 2 — Claude Design (E1). Întâi design system-ul (culori, fonturi, butoane, carduri, stele, mascotă), apoi ecranele-cheie: alegerea instrumentului, harta lecțiilor, pașii unei lecții, exercițiul cu microfonul, rezultatul cu stele, biblioteca de partituri, player-ul, modul proiecție. Pentru grif și portativ îi dai ca referință capturi din PianoRo.
4.  Faza 3 — Fundația codului (E2). Proiect Vite + React + TS, Tailwind cu tokenii din design, rutare, PWA, deploy pe Cloudflare din prima zi. De aici încolo, fiecare card terminat e vizibil pe telefon.
5.  Faza 4 — Nucleul muzical (E3). Cod TypeScript pur, cu teste: note, durate, intervale, game, acorduri, trepte, acordaje, poziții pe grif.
6.  Faza 5 — Instrumente vizuale și sunet (E4). Grif generic (mandolină, chitară, ulterior mandolă și bas), portativ, pian, sunete sintetizate, metronom.
7.  Faza 6 — Progres și gamificare (E5). Salvare locală, stele, XP, streak, insigne.
8.  Faza 7 — Motorul de lecții (E6). Format de conținut, player de lecție, toate tipurile de exerciții.
9.  Faza 8 — Microfon (E7). Permisiune, detecție de notă pentru mandolină, tremolo, acorduri la chitară, acordor.
10.  Faza 9 — Felie verticală. Unitatea 1 de mandolină și unitatea 1 de chitară, complete. Le dai la 2–3 copii, culegi părerile, corectezi.
11.  Faza 10 — Conținut (E8, E9). Restul unităților de mandolină și chitară, alternativ: o unitate de mandolină, apoi una de chitară.
12.  Faza 11 — Partituri și proiecție (E10). Încărcare MusicXML din repo, bibliotecă, player cu derulare, instrument vizual sincronizat, mod proiecție.
13.  Faza 12 — Lansare (E11). Test pe Android și iPhone, performanță, ecran de ajutor pentru instalare, ghid pentru dirijor despre adăugarea partiturilor.
Cum lucrezi un card
1.  Muți cardul din Backlog în In progress.
2.  Deschizi o sesiune nouă de Claude Code în repo și lipești descrierea cardului (titlu + descriere). Descrierile sunt scrise în engleză tocmai pentru asta.
3.  Când criteriile de acceptare sunt îndeplinite și testele trec, faci commit și push. Cloudflare publică automat.
4.  Muți cardul în Testing și îl verifici pe telefon. Dacă e ok, îl muți în Done; dacă nu, îl întorci în In progress cu un comentariu.
Cum folosești Claude Design
1.  Cere întâi un design system: paleta de culori, fonturile, butoanele, cardurile, iconițele de instrumente, stelele, mascota. Stilul: prietenos, colorat, pentru 12–16 ani, nu infantil.
2.  Apoi cere ecranele pe telefon (390 px lățime), câte unul pe rând, folosind design system-ul. Ordinea e cea din cardurile E1.
3.  La final, ecranele pentru tabletă și proiector: biblioteca de partituri, player-ul și modul proiecție.
4.  Exportă design system-ul ca tokeni (culori, spațiere, fonturi) și pune în repo, în docs/design/, capturi ale fiecărui ecran. Cardurile de cod fac referire la ele.
Curriculum Mandolină
Mandolina are 32 de lecții în 7 unități. Copilul pornește de la zero și ajunge să citească note pe portativ, să le găsească pe grif, să cânte în ritm, să înțeleagă gamele, diezii și bemolii și să cânte cu tremolo corect.
Cum arată o lecție (8–12 minute): explicație scurtă cu instrumentul vizual → 2–4 exerciții interactive (quiz, tap pe grif, citit de pe portativ, bătut ritmul) → un exercițiu din lecțiile anterioare → exercițiul final cu microfonul, notat cu 1–3 stele. Ultima lecție din fiecare unitate e o recapitulare cu o melodie scurtă.
Unitatea 1 — Primii pași
#
Lecție
Ce învață
Exercițiu final cu microfonul
M1
Cunoaște mandolina
Părțile mandolinei, cele 4 perechi de corzi, cum se ține instrumentul și pana
Ciupește orice coardă: aplicația confirmă că aude sunetul
M2
Acordajul Sol-Re-La-Mi
Numele corzilor de jos în sus, cum se folosește acordorul din aplicație
Acordează fiecare coardă până devine verde
M3
Portativul și cheia Sol
Liniile și spațiile, unde stau Do, Re, Mi, Fa, Sol, La, Si
Fără microfon: citește 10 note de pe portativ pe timp
M4
Corzile libere pe portativ
Unde stau Sol, Re, La, Mi pe portativ și pe grif
Cântă coarda liberă cerută de portativ, 8 note la rând
Unitatea 2 — Ritmul de bază
#
Lecție
Ce învață
Exercițiu final cu microfonul
M5
Pulsul și metronomul
Ce e bătaia, măsura de 4/4, bara de măsură
Cântă coarda La pe fiecare bătaie, 2 măsuri
M6
Nota întreagă, doimea, pătrimea
Durate de 4, 2 și 1 timp, cum se numără
Cântă un rând de durate amestecate pe corzi libere
M7
Pauzele
Pauza de întreagă, doime, pătrime
Ritm cu note și pauze; aplicația verifică și liniștea
M8
Pana în jos
Lovitura în jos, mâna dreaptă relaxată
Pătrimi cu pana în jos la 70 BPM
M9
Recapitulare: ritm
Durate, pauze, puls
Exercițiu de ritm de 4 măsuri pe corzile libere
Unitatea 3 — Primele note cu mâna stângă
#
Lecție
Ce învață
Exercițiu final cu microfonul
M10
Mâna stângă și căsuțele
Degetele 1–4, ce e o căsuță, unde se apasă
Apasă căsuța 2 pe coarda La și ține nota 4 timpi
M11
Coarda La
La (0), Si (2), Do (3), Re (5)
Cântă notele de pe portativ pe coarda La
M12
Coarda Mi
Mi (0), Fa (1), Sol (3), La (5)
Cântă notele de pe portativ pe coarda Mi
M13
Prima melodie
Trecerea de pe o coardă pe alta, citit fluent
Fragment de colind pe corzile La și Mi
M14
Recapitulare: corzile La și Mi
Toate notele de pe cele două corzi
Melodie de 8 măsuri, cu stele pentru notă și ritm
Unitatea 4 — Toate corzile și gama Do major
#
Lecție
Ce învață
Exercițiu final cu microfonul
M15
Coarda Re
Re (0), Mi (2), Fa (3), Sol (5)
Cântă notele de pe portativ pe coarda Re
M16
Coarda Sol
Sol (0), La (2), Si (4), Do (5)
Cântă notele de pe portativ pe coarda Sol
M17
Aceeași notă în două locuri
De ce Re e și coarda Sol la căsuța 7, și coarda Re liberă
Cântă aceeași notă în ambele poziții
M18
Gama Do major
Do-Re-Mi-Fa-Sol-La-Si-Do în prima poziție
Gama Do major urcând și coborând
M19
Recapitulare: citit pe tot grif-ul
Note pe toate cele 4 corzi
Melodie care folosește toate corzile
Unitatea 5 — Ritmuri mai rapide
#
Lecție
Ce învață
Exercițiu final cu microfonul
M20
Optimea și pana jos-sus
Două note pe timp, alternanța jos-sus
Optimi pe o notă la 70 BPM, uniform
M21
Nota cu punct
Doimea cu punct, pătrimea cu punct
Ritm cu note cu punct într-o melodie scurtă
M22
Măsurile de 3/4 și 2/4
Cum se numără, unde e accentul
Colind în 3/4
M23
Recapitulare: ritm și citit
Optimi, note cu punct, măsuri diferite
Melodie de 8 măsuri cu tempo ales de copil
Unitatea 6 — Diez, bemol și game
#
Lecție
Ce învață
Exercițiu final cu microfonul
M24
Tonul și semitonul
O căsuță = semiton, două = ton, văzut pe grif
Cântă semitonul și tonul cerut de la o notă dată
M25
Diezul, bemolul, becarul
Ce fac alterațiile, Fa♯ și Si♭ pe grif, note enarmonice
Citește și cântă note cu alterații
M26
Construcția gamei majore
Formula ton-ton-semiton-ton-ton-ton-semiton
Construiește gama pe grif, apoi cânt-o
M27
Gamele Sol major și Re major
Fa♯ în Sol major; Fa♯ și Do♯ în Re major
Ambele game, urcând și coborând
M28
Armura și gama Fa major
Alterațiile de la cheie, Si♭ în Fa major
Melodie scurtă cu armură, citită corect
Unitatea 7 — Tremolo
#
Lecție
Ce învață
Exercițiu final cu microfonul
M29
Pregătirea pentru tremolo
Șaisprezecimi cu pana jos-sus, încheietura relaxată
Șaisprezecimi uniforme la 60 BPM pe o coardă
M30
Tremolo măsurat
Tremolo pe o notă lungă, numărat cu metronomul
Notă de 4 timpi în tremolo măsurat
M31
Tremolo liber
Tremolo rapid și uniform, fără numărat
Tremolo liber 4 timpi: viteză și regularitate
M32
Examen: colind cu tremolo
Schimbarea notelor și a corzilor fără să se oprească tremolo-ul
Colind întreg cu tremolo; insigna „Mandolinist”
Cum se dau stelele la microfon: ★ = notele corecte în ordinea bună; ★★ = note corecte + ritm aproape de metronom; ★★★ = note, ritm și (la tremolo) viteză constantă. Pragurile exacte se reglează după testele cu copiii.
Curriculum Chitară
Chitara are 45 de lecții în 9 unități. Copilul ajunge să cunoască peste 20 de acorduri (inclusiv bare-uri mobile), să cânte cu ritm jos-sus și cu ciupit, să citească note și durate pentru partida de orchestră și să cânte în orice gamă, pentru că vede acordurile ca trepte.
Alternanța ritm – ciupit: unitatea 2 e doar ritm. Din unitatea 3, fiecare unitate are cel puțin o lecție de ciupit, iar recapitulările cer aceeași piesă o dată cu ritm și o dată cu ciupit. Coloana Tip arată tipul fiecărei lecții.
Notație: la ritm, portativul arată linia melodică, cu acordul deasupra (C, G, Am) și săgeți ↓↑. La ciupit, portativul arată notele ciupite, tot cu acordul deasupra. Grif-ul de sub portativ arată acordul sau nota curentă.
Unitatea 1 — Primii pași
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C1
Bază
Cunoaște chitara
Părțile chitarei, cum se ține, mâna stângă și dreaptă
Ciupește corzile libere de jos în sus
C2
Bază
Acordajul Mi-La-Re-Sol-Si-Mi
Numele corzilor, acordorul din aplicație
Acordează toate cele 6 corzi
C3
Bază
Cum citești un acord
Diagrama pe grif, degetele 1–4, corzi care nu se cântă (×), numele C-D-E-F-G-A-B = Do-Re-Mi-Fa-Sol-La-Si
Fără microfon: potrivește 8 diagrame cu numele lor
C4
Acorduri
Primul acord: Em
Două degete, toate corzile sună curat
Acordul Em, verificat aproximativ
C5
Acorduri
Am și schimbarea Em ↔ Am
Degetele care rămân pe loc, schimbare fără pauză
4 schimbări Em → Am pe metronom
Unitatea 2 — Primul ritm
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C6
Ritm
Pulsul și lovitura în jos
Măsura de 4/4, pătrimi ↓, metronomul
Em cu pătrimi ↓ la 70 BPM
C7
Ritm
Acordul D
Forma lui D, corzile Mi și La nu se cântă
Am → D cu pătrimi ↓
C8
Ritm
Acordul G
G complet și varianta ușoară
G → D cu pătrimi ↓
C9
Ritm
Acordul C
Forma lui C, coarda Mi groasă nu se cântă
C → G cu pătrimi ↓
C10
Recapitulare
Progresia G – C – D
Trei acorduri, schimbări pe timp
Colind simplu cu G, C, D, ritm ↓
Unitatea 3 — Jos-sus și primul ciupit
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C11
Ritm
Optimi jos-sus
Mâna care nu se oprește: ↓ pe timp, ↑ între timpi
G cu optimi ↓↑ la 70 BPM
C12
Ritm
Ritmul de bază ↓ ↓↑ ↑↓↑
Lovituri „cântate” și lovituri în gol
G – C – D cu ritmul de bază
C13
Ciupit
Primul ciupit p-i-m-a
Degetul mare pe bas, arătătorul, mijlociul, inelarul pe Sol-Si-Mi
Am ciupit p-i-m-a, 4 măsuri
C14
Note
Note pe corzile Mi și Si
Mi, Fa, Sol pe coarda Mi subțire; Si, Do, Re pe coarda Si; pătrime și doime
Melodie scurtă citită de pe portativ
C15
Recapitulare
Aceeași piesă, două feluri
Colind cu G, C, D: o dată cu ritm, o dată ciupit
Colindul în ambele variante
Unitatea 4 — Acorduri noi și ciupit în 3/4
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C16
Acorduri
E și A
Formele majore pornind de la Em și Am
E → A → E cu ritmul de bază
C17
Acorduri
Dm
Forma lui Dm, diferența față de D
Dm → Am → E
C18
Ciupit
Arpegiu în 3/4
Modelul p-i-m-a-m-i pentru colinde în 3/4
C – G – Am ciupit în 3/4
C19
Note
Coarda Sol, întreaga și pauzele
Sol, La pe coarda Sol; nota întreagă, pauzele
Melodie pe corzile Sol, Si, Mi
C20
Recapitulare
Ritm și ciupit în aceeași piesă
Strofa cu ciupit, refrenul cu ritm
Imn scurt în ambele moduri
Unitatea 5 — Partida de orchestră
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C21
Note
Optimi, note cu punct, legato de prelungire
Număratul „1 și 2 și”, pătrimea cu punct
Ritm citit de pe portativ, pe o notă
C22
Note
Corzile Re și La
Re, Mi, Fa pe coarda Re; La, Si, Do pe coarda La
Melodie în registrul grav
C23
Note
Gama Do major pe chitară
Do-Re-Mi-Fa-Sol-La-Si-Do în prima poziție
Gama urcând și coborând
C24
Ciupit
Melodie și bas împreună
Degetul mare pe bas, melodia deasupra, după acordul scris
Colind ciupit cu melodia sus
C25
Recapitulare
Partida mea din orchestră
Când cânți notele scrise și când acordurile de deasupra
Fragment de partidă de orchestră cu note
Unitatea 6 — Ritmuri pentru imnuri și acorduri cu septimă
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C26
Ritm
Ritmul de 3/4
↓ ↓↑ ↓↑ și accentul pe timpul 1
Imn în 3/4 cu G, C, D
C27
Acorduri
Acorduri cu septimă
G7, A7, D7, E7, C7: ce adaugă septima
D → D7 → G
C28
Ciupit
Bas alternant
Degetul mare alternează între două corzi de bas
C și G cu bas alternant
C29
Ritm
Accente și oprirea sunetului
Accent pe timpii 2 și 4, oprirea corzilor cu palma
Ritm cu accente pe progresia de colind
C30
Recapitulare
Imn complet
Ritm 3/4, septime, strofe ciupite
Imn întreg, cu stele pe acord și ritm
Unitatea 7 — Treptele muzicale
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C31
Teorie
Ton, semiton, diez, bemol
Pe grif: o căsuță = semiton; F♯, B♭, note enarmonice
Cântă nota cerută, cu alterație
C32
Teorie
Gama majoră și treptele I–VII
Formula T-T-S-T-T-T-S, numerotarea treptelor
Gama Sol major, nota cu nota
C33
Teorie
Acordurile pe trepte
I, IV, V majore; ii, iii, vi minore; vii° micșorat
Acordurile treptelor I–vi în Do major
C34
Teorie
Treptele în Sol și Re major
G-Am-Bm-C-D-Em; D-Em-F♯m-G-A-Bm
Progresia I–IV–V în Sol și în Re
C35
Recapitulare
Treptele într-un colind
Scrii cifrele treptelor sub acordurile unui colind cunoscut
Colindul cântat, cu treptele afișate
Unitatea 8 — Bare-uri
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C36
Acorduri
Acordul F
Mini-bare pe două corzi, apoi bare complet
C → F → G
C37
Acorduri
Bm și bare pe coarda La
Forma de bare din Am, mutată
G → Bm → Em
C38
Acorduri
Formele mobile E și A
Orice acord major sau minor, după nota de pe coarda Mi sau La
3 acorduri bare alese de aplicație
C39
Ciupit
Arpegii pe bare-uri
Modelele de ciupit învățate, pe forme mobile
Progresie cu bare-uri, ciupită
C40
Recapitulare
Imn cu bare-uri
Ritm și ciupit pe acorduri bare
Imn în Fa major
Unitatea 9 — Cântă în orice gamă
#
Tip
Lecție
Ce învață
Exercițiu final cu microfonul
C41
Teorie
I–IV–V–I în cinci game
Do, Sol, Re, La, Mi major, gândite pe trepte
I–IV–V–I în gama cerută
C42
Teorie
I–vi–IV–V și ii–V–I
Progresiile cele mai des întâlnite în imnuri
Progresia cerută, în gama cerută
C43
Teorie
Transpunerea
Aceeași cântare în altă gamă, cu ajutorul treptelor
Colind transpus din Do în Sol
C44
Acorduri
Capodastrul
Cum mută gama, când e mai ușor decât bare-ul
Aceeași progresie cu capodastru la căsuța 2
C45
Recapitulare
Examen final
Imn cântat în două game, cu ritm și cu ciupit
Imn în două game; insigna „Chitarist”
Stelele la chitară: detecția acordurilor prin microfon e aproximativă, așa că ★ = acordul recunoscut ca familie (major/minor, nota de bază); ★★ = acord recunoscut + schimbare la timp; ★★★ = acord, schimbare și ritm constant. La lecțiile de note, detecția e precisă, ca la mandolină.
Backlog
Backlog-ul are 84 de carduri în 12 epics, fiecare pentru o sesiune de 1–2 ore. Titlurile și descrierile sunt în engleză, ca să le lipești direct în Claude Code (sau în Claude Design, la E1). Toate cardurile intră în lista Backlog.
Etichete Trello: una de epic (E0–E11) și una de instrument (Mandolin, Guitar, Shared). Codul din titlu (de exemplu E3-02) dă ordinea în cadrul epicului.
Ordinea recomandată: E0 → E1 → E2 → E3 → E4 → E5 → E6 → E7-01…E7-07 → E8-01 + E9-01 (felia verticală, test cu copiii) → E7-08 → restul E8 și E9 alternativ → E10 → E11.
Epic
Nume
Carduri
E0
Setup
1
E1
Design (Claude Design)
9
E2
Foundation
5
E3
Music core
6
E4
Visual instruments & audio
6
E5
Progress & gamification
6
E6
Lesson engine
11
E7
Microphone
8
E8
Mandolin content
7
E9
Guitar content
9
E10
Scores & projection
9
E11
Release & QA
7
E0 — Setup
E0-01 — Create the GitHub repo and the CLAUDE.md context file Labels: E0, Shared
• Goal: every Claude Code session starts with the same product context.
• Do (manual + Claude Code): create the public GitHub repo orchestrabiserica. Add CLAUDE.md at the root with this content: app name OrchestraBiserica; Romanian-only UI; audience kids 12–16 learning alone at home with a real instrument, plus a conductor using projection mode; instruments now: mandolin (GDAE) and guitar (EADGBE); later: piano, mandola (CGDA), 4-string bass (EADG); stack React + TypeScript + Vite + Tailwind + Zustand + Dexie + vite-plugin-pwa + VexFlow + OpenSheetMusicDisplay + Tone.js + pitchy + Meyda; no login, no personal data, progress only in IndexedDB on the device; all lessons unlocked; stars 1–3, XP, streak, badges; note names: Do-Re-Mi in lessons, chord symbols in C-D-E letters; scores are MusicXML files in public/scores/; offline-first PWA; mobile-first (390 px), tablet/laptop for projection mode; code and comments in English, UI strings in Romanian in src/i18n/ro.ts; every feature ships with Vitest tests where logic exists.
• Acceptance criteria: repo exists; CLAUDE.md committed; docs/ folder created with this document exported as docs/curriculum.md.
E1 — Design (Claude Design)
Aceste carduri se lucrează în Claude Design, nu în Claude Code. Descrierea e promptul.
E1-01 — Design system for OrchestraBiserica Labels: E1, Shared
• Prompt: Create a design system for a Duolingo-style music learning PWA for Romanian kids aged 12–16. Friendly and colourful but not childish. Define: colour palette (primary, secondary, success, warning, error, one accent colour per instrument: mandolin, guitar, piano, mandola, bass), light theme only for now, typography (a rounded, highly legible sans with full Romanian diacritics ă â î ș ț), spacing scale, radii, shadows, buttons (primary, secondary, ghost, big “Continuă” bottom button), cards, progress bar, 3-star rating, XP chip, streak flame chip, badge style, toggle, slider, modal, toast. Include a simple friendly mascot (an original music-note character) in 4 moods: neutral, happy, encouraging, celebrating.
• Acceptance criteria: tokens exported (colours, fonts, spacing, radii) and saved to docs/design/tokens.json; one overview image saved to docs/design/.
E1-02 — Home screen: choose your instrument Labels: E1, Shared
• Prompt: Mobile screen (390 px) using the design system. Title “Ce vrei să înveți?”. Big cards for Mandolină and Chitară (active) and Pian, Mandolă, Chitară bas (shown as “în curând”). Each active card shows lessons completed out of total and total stars. Top bar: streak flame with day count, XP total. Bottom navigation: Lecții, Partituri, Acordor, Setări. Also a first-launch variant with the mascot welcoming the kid.
• Acceptance criteria: both variants exported to docs/design/02-home.png.
E1-03 — Lesson map (learning path) Labels: E1, Shared
• Prompt: Mobile screen of a vertical, winding learning path like Duolingo, for one instrument. Units are banners (“Unitatea 3 — Primele note cu mâna stângă”); lessons are round nodes with an icon and 0–3 stars below; recap lessons look like a treasure chest; the final exam looks like a trophy. All lessons are open (no locks); the “next suggested” lesson pulses. Tapping a node opens a small sheet with the lesson title, what you learn, best stars, and “Începe”.
• Acceptance criteria: exported to docs/design/03-lesson-map.png.
E1-04 — Lesson player screens Labels: E1, Shared
• Prompt: Mobile screens for one lesson. Common frame: close (X) top-left, progress bar on top, big “Continuă” / “Verifică” bottom button, correct/incorrect feedback sheet sliding from the bottom (green / red, mascot reaction). Step types: (1) explanation with text and a visual (fretboard or staff) and a play-sound button; (2) multiple choice with 4 answers, prompt can be text, a staff image or a sound; (3) tap the right spot on the fretboard; (4) read a note from the staff and pick its name (Do, Re, Mi…); (5) rhythm tap: big pad, metronome dots, notes scrolling; (6) build a scale or chord by tapping notes in order.
• Acceptance criteria: six screens exported to docs/design/04-lesson-*.png.
E1-05 — Microphone exercise and tuner Labels: E1, Shared
• Prompt: Mobile screens: (1) friendly microphone permission explainer before the browser prompt (“Avem nevoie de microfon ca să te auzim cântând. Nu înregistrăm nimic.”); (2) mic exercise: staff on top with the current note highlighted, fretboard below showing where to play it, a live input meter, metronome dots, count-in 3-2-1, each note turning green or red after it is played; (3) tremolo exercise: a long note with a live “viteză” and “regularitate” gauge; (4) tuner: string selector for mandolin/guitar, needle, green when in tune; (5) permission denied state with help.
• Acceptance criteria: five screens exported to docs/design/05-mic-*.png.
E1-06 — Results, streak and badges Labels: E1, Shared
• Prompt: Mobile screens: (1) lesson result: 1–3 stars animation, XP gained, accuracy, “Repetă” and “Continuă” buttons, mascot celebrating (3 stars) or encouraging (1 star); (2) streak screen: flame, current and best streak, week calendar; (3) badges screen: grid of earned and not-yet-earned badges (e.g. Primul acord, 7 zile la rând, Mandolinist, Chitarist, Maestrul tremolo-ului).
• Acceptance criteria: exported to docs/design/06-*.png.
E1-07 — Fretboard and staff visuals Labels: E1, Mandolin, Guitar
• Prompt: Using the attached screenshots of the PianoRo mandolin fretboard as the visual reference (keep that look), design a reusable horizontal fretboard for mandolin (4 double courses, 12 frets) and guitar (6 strings, 12 frets): nut, fret markers, string names at the left (Sol Re La Mi / Mi La Re Sol Si Mi), finger dots with finger numbers, open (○) and muted (×) markers, highlighted target, wrong-tap state, and a compact vertical chord-diagram variant for guitar. Also a staff style: treble clef, notes, chord symbol above the staff (G, Am, D7), strum arrows ↓↑ under the notes, current-note highlight.
• Acceptance criteria: exported to docs/design/07-fretboard-staff.png; PianoRo screenshots saved in docs/design/reference/.
E1-08 — Score library and score player (phone) Labels: E1, Shared
• Prompt: Mobile screens: (1) score library: list of songs (title, key, parts available: mandolin, guitar), search, instrument filter; (2) score player: one staff line scrolling right-to-left past a fixed playhead, the chord symbol above; below, the fretboard of the chosen instrument showing the current note or chord; controls: play/pause, tempo slider (BPM), metronome on/off, count-in, restart, part selector.
• Acceptance criteria: exported to docs/design/08-scores-*.png.
E1-09 — Projection mode and settings Labels: E1, Shared
• Prompt: (1) Landscape tablet/laptop layout (1280×800) for a conductor projecting to a group: the scrolling staff line large at the top, then two stacked instrument panels (mandolin fretboard, guitar chord diagram) synced to the playhead, big play/tempo controls, fullscreen button. (2) Mobile settings screen: volume, metronome sound, mic sensitivity, export/import progress file, reset progress, about.
• Acceptance criteria: exported to docs/design/09-*.png.
E2 — Foundation
E2-01 — Scaffold the Vite + React + TypeScript project Labels: E2, Shared
• Goal: a clean, strict project skeleton every later card builds on.
• Build: Vite React-TS template; TypeScript strict; ESLint + Prettier; Vitest + React Testing Library + jsdom; path alias @/ → src/. Folders: src/app (shell, routes), src/core (pure music logic), src/components (UI + instruments), src/features (lessons, mic, scores, progress), src/content (lesson data), src/i18n (ro.ts), src/audio, src/db. npm scripts: dev, build, preview, test, lint, typecheck.
• Acceptance criteria: npm run build, npm test and npm run lint pass on a fresh clone; a placeholder home page renders “OrchestraBiserica”.
• Depends on: E0-01.
E2-02 — Tailwind, design tokens and base UI components Labels: E2, Shared
• Goal: the design system from Claude Design available as code.
• Build: install Tailwind; map docs/design/tokens.json into tailwind.config (colours incl. per-instrument accents, fonts, spacing, radii, shadows); load the chosen font with Romanian diacritics, self-hosted for offline. Components in src/components/ui: Button (primary, secondary, ghost, bottom CTA), Card, ProgressBar, StarRating (0–3, animated), XpChip, StreakChip, Modal/BottomSheet, Toast, Slider, Toggle, Mascot (4 moods, SVG). A /dev/ui route showing all components.
• Acceptance criteria: components match the E1-01 overview; each has a render test; /dev/ui only in development builds.
• Depends on: E2-01, E1-01.
E2-03 — App shell, routing and Romanian strings Labels: E2, Shared
• Goal: navigable app frame matching E1-02.
• Build: React Router routes: / home, /instrument/:id lesson map, /lesson/:instrument/:lessonId, /scores, /scores/:id, /projection/:id, /tuner, /settings, /badges. Layout with top bar (streak, XP) and bottom navigation (Lecții, Partituri, Acordor, Setări). All UI text from src/i18n/ro.ts (typed keys, no hard-coded strings). Home screen with instrument cards; piano, mandola, bass shown as “în curând”. Code-split each route.
• Acceptance criteria: every route reachable from navigation; no hard-coded Romanian strings in components (lint rule or test); works at 360–430 px width without horizontal scroll.
• Depends on: E2-02, E1-02.
E2-04 — PWA: install and offline Labels: E2, Shared
• Goal: installable on Android and iPhone, fully usable offline.
• Build: vite-plugin-pwa with Workbox generateSW, registerType: 'prompt'; manifest (name OrchestraBiserica, short name, Romanian description, theme colours, display: standalone, portrait for phone), icons 192/512 + maskable + Apple touch icon; precache app shell, fonts and all lesson content; runtime cache for /scores/* (cache-first). An “Actualizare disponibilă — reîncarcă” toast when a new version is waiting.
• Acceptance criteria: Lighthouse PWA installable check passes; app loads with network off after first visit; update toast appears after a new deploy.
• Depends on: E2-03.
E2-05 — Cloudflare Pages deploy and CI Labels: E2, Shared
• Goal: every push to main is live on the phone within minutes.
• Build: connect the repo to Cloudflare Pages (build npm run build, output dist, Node version pinned); SPA fallback via public/_redirects (/* /index.html 200); _headers with correct cache headers (no long cache on index.html and sw.js) and Permissions-Policy: microphone=(self). GitHub Actions workflow running lint, typecheck, test on every push and PR.
• Acceptance criteria: site live at orchestrabiserica.pages.dev over HTTPS; deep links work on refresh; CI badge green; README explains the deploy.
• Depends on: E2-04.
E3 — Music core
Cod TypeScript pur în src/core, fără React, cu teste pentru fiecare funcție. Toată aplicația se sprijină pe el.
E3-01 — Pitch model: notes, accidentals, octaves, frequencies Labels: E3, Shared
• Goal: one correct representation of a musical note.
• Build: type Pitch { step: 'C'|'D'|'E'|'F'|'G'|'A'|'B'; alter: -2..2; octave: number }. Functions: toMidi, fromMidi(midi, preferSharps), toFrequency (A4 = 440 Hz), fromFrequency (nearest pitch + cents offset), isEnharmonic, transpose(pitch, semitones), parse('F#4'). Naming: nameRo(pitch) → “Fa♯”, “Si♭”, “Do” (solfège) and nameLetter(pitch) → “F#”, “Bb”, “C”.
• Acceptance criteria: ≥ 30 unit tests incl. enharmonics (Fa♯ = Sol♭), octave boundaries (Si3 → Do4), frequency round-trip within 1 cent.
• Depends on: E2-01.
E3-02 — Durations, rests and time signatures Labels: E3, Shared
• Goal: rhythm maths for lessons, exercises and the score player.
• Build: durations whole, half, quarter, eighth, sixteenth, with dots and ties; rests of the same values; TimeSignature (4/4, 3/4, 2/4, 6/8); beatsOf(duration, timeSig), measureIsComplete(events, timeSig), toSeconds(duration, bpm), scheduleEvents(events, bpm) → absolute onset times. Romanian names: întreagă, doime, pătrime, optime, șaisprezecime, cu punct.
• Acceptance criteria: tests cover dotted notes, ties across beats, incomplete/overfull measures, 3/4 and 6/8.
• Depends on: E3-01.
E3-03 — Intervals, scales and key signatures Labels: E3, Shared
• Goal: everything the scale and “diez/bemol” lessons need.
• Build: intervals (semitone, tone, and named intervals up to the octave); scale formulas: major (T-T-S-T-T-T-S) and natural minor; buildScale(tonic, type) with correct spelling (no E# where F is expected, one letter per degree); key signatures for all major keys up to 4 sharps and 4 flats; keySignature(key) → altered notes list; degreeOf(pitch, key).
• Acceptance criteria: C, G, D, A, E, F, B♭, E♭ major scales spelled correctly; tests for every key signature in range.
• Depends on: E3-01.
E3-04 — Chords, scale degrees and transposition Labels: E3, Guitar
• Goal: chords as objects and as scale degrees, for guitar theory and the score player.
• Build: chord qualities major, minor, 7 (dominant), maj7, m7, dim; parseChordSymbol('F#m7') / formatChordSymbol; chordTones(chord); diatonicChords(key) → I ii iii IV V vi vii° with symbols; romanNumeral(chord, key); transposeChord(chord, fromKey, toKey); transposeProgression.
• Acceptance criteria: tests for diatonic chords in C, G, D, A, E, F major; I–IV–V–I in C transposes to G as G–C–D–G; symbol parse/format round-trip for all curriculum chords.
• Depends on: E3-03.
E3-05 — Instrument configurations and fretboard mapping Labels: E3, Mandolin, Guitar
• Goal: one generic model for any fretted instrument, so mandola and bass are just new configs.
• Build: InstrumentConfig { id, nameRo, strings: Pitch[] (low → high), courses: 1|2, frets, notationOctaveShift }. Configs: mandolin G3 D4 A4 E5 (double courses, 17 frets), guitar E2 A2 D3 G3 B3 E4 (19 frets, written an octave higher), mandola C3 G3 D4 A4, bass E1 A1 D2 G2 (written an octave higher). Functions: positionsOf(pitch, instrument, maxFret), pitchAt(string, fret, instrument), preferredPosition(pitch, instrument) (first-position rule used by lessons, e.g. mandolin D = open D string).
• Acceptance criteria: tests: mandolin Re4 → [string Re fret 0, string Sol fret 7]; guitar written Do5 → string Si fret 1; written-vs-sounding octave handled.
• Depends on: E3-01.
E3-06 — Guitar chord shape library Labels: E3, Guitar
• Goal: correct fingerings for every chord in the guitar curriculum.
• Build: src/core/chordShapes.ts: for each chord a shape { frets: (number|'x')[6], fingers: (0..4)[6], barre?: {fret, from, to}, baseFret }. Include Em, Am, E, A, D, Dm, G (full + easy), C, G7, A7, D7, E7, C7, F (mini + full barre), Bm, plus movable E-shape and A-shape major/minor barre generators for any root. Validate each shape against chordTones (every sounding string is a chord tone, root present).
• Acceptance criteria: validation test passes for every shape; shapeFor('C#m') returns a valid barre shape.
E4 — Visual instruments & audio
E4-01 — Generic Fretboard component (PianoRo look) Labels: E4, Mandolin, Guitar
• Goal: one SVG fretboard used everywhere: lessons, mic exercises, score player, projection.
• Build: src/components/instruments/Fretboard.tsx driven by InstrumentConfig (E3-05). Visual reference: docs/design/07-fretboard-staff.png and the PianoRo screenshots in docs/design/reference/. Props: instrument, fretRange ([0, 5] for first position up to [0, 12]), markers: {string, fret, label?, finger?, state: 'target'|'correct'|'wrong'|'neutral'}[], showStringNames (Romanian), showNoteNames, openMuted per string, orientation (horizontal now). Double courses drawn as paired lines for mandolin. Responsive: fills width, readable at 360 px.
• Acceptance criteria: storybook-style demo at /dev/instruments showing mandolin and guitar with markers in all states; snapshot tests; no layout overflow at 360 px.
• Depends on: E3-05, E1-07.
E4-02 — Fretboard interaction and chord-diagram mode Labels: E4, Mandolin, Guitar
• Goal: kids can tap on the fretboard and see chords clearly.
• Build: onPositionTap(string, fret) with large touch targets (min 40 px) and visual press feedback; optional sound on tap (uses E4-04). ChordDiagram.tsx: compact vertical guitar diagram from a ChordShape (E3-06) with finger numbers, barre, open/muted markers, base fret label. Animated transition (dots slide) when the chord changes, used later by the score player.
• Acceptance criteria: tap returns the correct pitch via pitchAt; all curriculum chords render correctly in the demo route; transition under 200 ms and can be disabled.
• Depends on: E4-01, E3-06.
E4-03 — Staff component with VexFlow Labels: E4, Shared
• Goal: render short musical examples inside lessons.
• Build: Staff.tsx wrapping VexFlow; input is the internal event model from E3-02: treble clef, key signature, time signature, notes, rests, dots, ties, accidentals, bar lines. Options: chordSymbols above notes (letters: G, Am, D7), strumArrows under notes (↓ ↑), noteLabels under notes (Do, Re, Mi…) toggle, highlightIndex for the current note, onNoteTap. Guitar uses treble clef with the octave convention from E3-05.
• Acceptance criteria: demo shows: C major scale with labels; 4/4 rhythm with rests; melody with chord symbols and strum arrows; key of D with F♯ and C♯ in the signature; renders in < 50 ms for 8 measures on a mid-range phone.
• Depends on: E3-02, E3-03.
E4-04 — Audio engine with Tone.js Labels: E4, Shared
• Goal: the app can play any note, chord or melody with a pleasant synthetic sound.
• Build: src/audio/engine.ts: lazy-load Tone.js; unlockAudio() on first user gesture (required on iOS); voices mandolin (plucked, bright, short decay) and guitar (plucked, warmer, longer decay) built with PluckSynth/PolySynth; playNote(pitch, duration), playChord(pitches, {strum: 'down'|'up', spreadMs}), playSequence(events, bpm) returning a stop handle; master volume from settings.
• Acceptance criteria: works on Android Chrome and iOS Safari after one tap; no audio glitches when playing a 16-note sequence; unit tests mock Tone and check scheduling times.
• Depends on: E3-02.
E4-05 — Metronome and count-in Labels: E4, Shared
• Goal: one precise metronome shared by lessons, mic exercises and the score player.
• Build: useMetronome({bpm, beatsPerMeasure, accentFirst}) on Tone.Transport; click sounds (accent + normal), visual beat dots component, countIn(measures) before exercises, BPM range 40–200. Expose getTransportTime() so the mic module can compare onsets to beats. A floating metronome panel reachable from lessons and the score player.
• Acceptance criteria: drift under 5 ms over 2 minutes (test with Transport time); tempo changes apply on the next beat.
• Depends on: E4-04.
E4-06 — Explore screen: free play on the instruments Labels: E4, Mandolin, Guitar
• Goal: kids (and you, while testing) can play with the fretboard freely.
• Build: route /explore/:instrument: full fretboard, tap to hear and see the note name (Do-Re-Mi and letter) plus where it sits on a one-note staff; for guitar a chord picker (all shapes from E3-06) that shows the diagram and strums it.
• Acceptance criteria: every fret 0–12 on every string plays the right pitch (spot-check test against pitchAt); reachable from the instrument's lesson map.
• Depends on: E4-02, E4-03, E4-04.
E5 — Progress & gamification
E5-01 — Local database with Dexie Labels: E5, Shared
• Goal: anonymous, on-device storage for all progress.
• Build: src/db/db.ts with Dexie tables: lessonProgress {instrument, lessonId, bestStars, attempts, completedAt}, exerciseResults {id, lessonId, exerciseId, stars, accuracy, createdAt}, stats {key, value} (xp total, streak current/best, last active date), badges {id, earnedAt}, settings {key, value}. Versioned schema with a migration test. Repository functions in src/db/repo.ts; no personal data fields anywhere.
• Acceptance criteria: tests with fake-indexeddb; data survives reload; storage persistence requested via navigator.storage.persist().
• Depends on: E2-01.
E5-02 — Zustand stores connected to the database Labels: E5, Shared
• Goal: UI reads progress reactively.
• Build: stores useProgressStore (per-lesson best stars, totals per instrument), useStatsStore (xp, streak), useSettingsStore (volume, metronome sound, mic sensitivity); hydrate from Dexie on start, write-through on change. Home cards and lesson map read from these stores.
• Acceptance criteria: finishing a lesson updates home and map without reload; tests for hydration and write-through.
• Depends on: E5-01.
E5-03 — Stars, XP and the result screen Labels: E5, Shared
• Goal: clear, motivating feedback after every lesson.
• Build: rules in src/features/progress/scoring.ts: lesson stars = mic exercise stars, capped by interactive accuracy (< 60 % → max 1 star); XP = 10 per lesson + 5 per star, + 5 bonus first time 3 stars; best stars are kept, replays allowed. Result screen per docs/design/06-*.png: animated stars, XP gained, accuracy, "Repetă" and "Continuă" (next lesson), mascot mood by stars.
• Acceptance criteria: unit tests for all scoring rules; replaying with fewer stars never lowers the best.
• Depends on: E5-02, E2-02.
E5-04 — Daily streak Labels: E5, Shared
• Goal: gentle daily motivation.
• Build: a day counts when at least one lesson or mic exercise is completed (local date, device time zone); streak breaks after a fully missed day; best streak kept. Streak screen with a week calendar; small celebration at 3, 7, 14, 30 days.
• Acceptance criteria: tests for same-day repeats, midnight crossing, a missed day, and DST changes.
• Depends on: E5-02.
E5-05 — Badges Labels: E5, Shared
• Goal: milestones kids can collect.
• Build: badge definitions in src/features/progress/badges.ts with a pure evaluate(stats, progress) check: Primul acord, Prima melodie, 3/7/30 zile la rând, Unitate cu 3 stele, Maestrul tremolo-ului (3 stars on M31), Mandolinist (M32 done), Chitarist (C45 done), Cititor de note (all note-reading lessons ≥ 2 stars). Badges screen per E1-06; toast when a badge is earned.
• Acceptance criteria: each badge has a unit test; badges are awarded once.
• Depends on: E5-03, E5-04.
E5-06 — Settings, progress export/import and reset Labels: E5, Shared
• Goal: control without accounts, and a way to move progress to a new phone.
• Build: settings screen per E1-09: volume, metronome sound, mic sensitivity, "Exportă progresul" (downloads a JSON file with progress, stats, badges — no personal data), "Importă progresul" (validated with Zod, confirms before overwrite), "Șterge tot progresul" (double confirm), app version.
• Acceptance criteria: export → reset → import restores identical state (test); invalid file shows a friendly error.
• Depends on: E5-02.
E6 — Lesson engine
E6-01 — Lesson content schema and loader Labels: E6, Shared
• Goal: lessons are data files, so content can be written and changed without touching engine code.
• Build: TypeScript types + Zod schemas in src/features/lessons/schema.ts: Course {instrument, units[]}, Unit {id, titleRo, lessons[]}, Lesson {id ('M1', 'C14'), titleRo, summaryRo, kind: 'normal'|'recap'|'exam', steps[], micExercise?}, Step = discriminated union: explain, multipleChoice, fretboardTap, staffRead, rhythmTap, build, micNotes, micTremolo, micChords. Musical data uses the E3 types (notes as 'A4', durations as 'q', chords as symbols). Content files at src/content/mandolin/unit-01.ts etc., loaded lazily per unit.
• Acceptance criteria: a sample lesson with every step type validates; invalid content fails with a readable error; types are inferred from the Zod schemas.
• Depends on: E3-02, E3-04.
E6-02 — Lesson map screen Labels: E6, Shared
• Goal: the Duolingo-style path from E1-03.
• Build: route /instrument/:id: units as banners, lessons as nodes on a winding path, recap and exam nodes styled differently, best stars under each node, all lessons open, the first lesson without 3 stars pulses as “next”; tapping opens a bottom sheet (title, summary, best stars, “Începe”); scroll position restored when coming back.
• Acceptance criteria: renders 45 lessons smoothly on a mid-range phone; matches docs/design/03-lesson-map.png.
• Depends on: E6-01, E5-02.
E6-03 — Lesson player shell Labels: E6, Shared
• Goal: runs any lesson step by step.
• Build: route /lesson/:instrument/:lessonId: progress bar, close with confirmation, step renderer registry (step type → component), Verifică / Continuă flow, feedback bottom sheet (correct/incorrect, explanation, mascot), wrong answers re-queued once at the end of the lesson, final result handed to E5-03. Keyboard support for laptop use.
• Acceptance criteria: a test lesson with stub steps runs start to result; leaving mid-lesson saves nothing; works offline.
• Depends on: E6-01, E5-03.
E6-04 — Step: explanation Labels: E6, Shared
• Goal: short teaching moments with visuals.
• Build: ExplainStep: Romanian text (supports bold and a few inline note symbols), optional visual: fretboard with markers, chord diagram, staff snippet, or an image; optional “Ascultă” button playing a note/chord/sequence; optional animated sequence (highlight positions one by one with sound).
• Acceptance criteria: demo explanation for M11 (coarda La: La-Si-Do-Re animated on the fretboard with sound) works.
• Depends on: E6-03, E4-02, E4-03, E4-04.
E6-05 — Exercise: multiple choice Labels: E6, Shared
• Goal: the most common quick question.
• Build: MultipleChoiceStep: prompt as text, staff snippet, fretboard image or sound; 2–4 answers as text or mini-visuals; shuffled answers; correct/incorrect handled by the shell.
• Acceptance criteria: prompts of all three kinds work; answer order is randomised but stable within an attempt.
• Depends on: E6-03.
E6-06 — Exercise: tap on the fretboard Labels: E6, Mandolin, Guitar
• Goal: “Where do you play this note / this chord?”
• Build: FretboardTapStep: target is a note (any valid position accepted, or a required position) or a chord (tap all finger positions, order free); shows the note on a staff as prompt; wrong tap turns red and shows the correct spot on reveal.
• Acceptance criteria: mandolin Re accepts both string Re fret 0 and string Sol fret 7 unless a position is required; guitar chord G requires all 3 (or 4) dots.
• Depends on: E6-03, E4-02.
E6-07 — Exercise: read the staff Labels: E6, Shared
• Goal: fast note reading drills.
• Build: StaffReadStep: a run of N notes on the staff, one highlighted at a time; kid taps the name (Do…Si, with ♯/♭ buttons when the lesson has accidentals); optional timer mode (“10 note pe timp”) with a score.
• Acceptance criteria: respects the lesson's note pool and key signature; timer mode reports notes/minute.
• Depends on: E6-03, E4-03.
E6-08 — Exercise: rhythm tap Labels: E6, Shared
• Goal: learn durations by tapping in time, before playing them.
• Build: RhythmTapStep: staff with a rhythm (notes and rests), count-in, metronome, big tap pad (also spacebar); compare tap times to scheduled onsets; tolerance ± 120 ms for 1 star, ± 80 ms for 2, ± 50 ms for 3; taps during rests are errors; show per-note timing feedback (early/late/ok).
• Acceptance criteria: unit tests for the timing comparison; works with 4/4, 3/4 and 2/4; latency calibration offset from settings is applied.
• Depends on: E6-03, E4-05.
E6-09 — Exercise: build a scale, chord or progression Labels: E6, Shared
• Goal: active theory: construct rather than recognise.
• Build: BuildStep modes: (a) build a scale by tapping notes in order on the fretboard or on note buttons; (b) pick the notes of a chord; (c) label the degrees of a progression (I, IV, V…) under given chords; (d) transpose: given chords in C, pick the chords in G. Validation uses E3-03/E3-04.
• Acceptance criteria: each mode has a demo exercise from the curriculum (M26, C33, C35, C43) and unit tests for validation.
• Depends on: E6-03, E3-04.
E6-10 — Review: exercises from earlier lessons Labels: E6, Shared
• Goal: spaced repetition without extra lessons.
• Build: each lesson can declare reviewFrom: lessonId[]; at runtime the engine also inserts 1–2 interactive exercises from earlier lessons of the same instrument, favouring those with lower stars or older results (from exerciseResults). Review steps are marked “Recapitulare”.
• Acceptance criteria: selection function is pure and unit-tested; never injects mic exercises; never repeats the same review twice in a row.
• Depends on: E6-03, E5-01.
E6-11 — Content validation in CI Labels: E6, Shared
• Goal: broken lesson data never reaches the kids.
• Build: script npm run validate-content: loads every content file, validates with Zod, and checks music: notes within the instrument range, positions exist on the fretboard, measures complete for the time signature, chord symbols have shapes (guitar), lesson IDs unique and sequential. Added to the CI workflow.
• Acceptance criteria: CI fails on an intentionally broken sample; report lists file, lesson and step.
• Depends on: E6-01, E2-05.
E7 — Microphone
E7-01 — Microphone access and audio input service Labels: E7, Shared
• Goal: reliable mic input on Android and iPhone, including the installed PWA.
• Build: src/features/mic/input.ts: explainer screen before the browser prompt (E1-05), getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}), shared AudioContext with the Tone engine, AnalyserNode + AudioWorklet frame stream (2048-sample frames), states: idle, asking, granted, denied, unsupported, with Romanian help for denied (how to re-enable in Chrome Android and iOS Safari settings). Stop tracks when leaving the screen.
• Acceptance criteria: tested manually on one Android phone and one iPhone, both in browser and installed; mic indicator turns off after leaving.
• Depends on: E2-04, E4-04.
E7-02 — Pitch detection and the tuner Labels: E7, Mandolin, Guitar
• Goal: know which note is being played, in real time.
• Build: pitchy (McLeod) on each frame; clarity threshold + RMS noise gate; median smoothing over 5 frames; output {pitch, cents, clarity, rms} via a hook usePitch(). Tuner screen /tuner: choose instrument, string buttons, needle ± 50 cents, green within ± 5 cents, auto-detects the nearest string.
• Acceptance criteria: unit tests on generated sine and plucked-string samples (Karplus-Strong) for G3–E6 within ± 10 cents; tuner usable on a real mandolin and guitar.
• Depends on: E7-01, E3-01.
E7-03 — Mic exercise: play the notes Labels: E7, Mandolin
• Goal: the main end-of-lesson exercise for mandolin and guitar note lessons.
• Build: MicNotesStep: staff with the melody, fretboard under it showing the current note's position, count-in and metronome at the lesson tempo (kid can lower it); for each expected note, accept the first stable detected pitch inside its time window (± half a beat); octave errors count as wrong; live green/red marks; result: note accuracy % and timing accuracy %. Practice mode without metronome (waits for the right note).
• Acceptance criteria: simulated pitch stream tests (correct, wrong note, late, missing); stars: ★ ≥ 70 % notes, ★★ + ≥ 70 % timing, ★★★ ≥ 90 % notes and timing.
• Depends on: E7-02, E4-05, E6-03.
E7-04 — Onset detection and rhythm scoring Labels: E7, Shared
• Goal: know when a note starts, for rhythm and rests.
• Build: spectral-flux onset detector with adaptive threshold (Meyda features or own FFT); useOnsets() stream of timestamps aligned to getTransportTime(); latency calibration screen in settings (play along with clicks, measure average offset). Plug into E7-03 for timing and into rhythm lessons (M5–M9) with “silence during rests” checks.
• Acceptance criteria: tests on synthetic pluck trains at 60–160 BPM: ≥ 95 % onsets detected, < 3 % false; calibration offset saved in settings.
• Depends on: E7-01, E4-05.
E7-05 — Tremolo detection Labels: E7, Mandolin
• Goal: check that tremolo is fast and even, on the right note.
• Build: MicTremoloStep: during a sustained target note, measure onset rate (strokes/second) and regularity (coefficient of variation of inter-onset intervals); show live gauges “viteză” and “regularitate”; measured tremolo (M30) compares against 16ths at the tempo; free tremolo (M31) requires ≥ 8 strokes/s by default. Stars: ★ right note held; ★★ + speed reached; ★★★ + CV < 0.15. Thresholds in a config file so they can be tuned after testing with kids.
• Acceptance criteria: tests on synthetic tremolo with even and uneven spacing; works across string changes in M32.
• Depends on: E7-04, E7-02.
E7-06 — Approximate chord detection Labels: E7, Guitar
• Goal: tell whether a strummed guitar chord sounds roughly right.
• Build: chroma vector per frame (Meyda), averaged over the strum's first 300 ms after an onset; cosine similarity against templates of the expected chord and its common confusions (same root other quality, neighbouring chords); result {matches: boolean, root, quality, confidence}; tolerant by design.
• Acceptance criteria: on synthetic strummed chords (Karplus-Strong, 6 strings) all curriculum chords are recognised ≥ 85 % of the time; G vs Em and C vs Am distinguished in tests.
• Depends on: E7-04, E3-04.
E7-07 — Mic exercise: chord changes Labels: E7, Guitar
• Goal: end-of-lesson exercise for guitar chord and rhythm lessons.
• Build: MicChordsStep: staff line with chord symbols and strum arrows, chord diagram of the current and next chord, count-in and metronome; per measure check chord match (E7-06) and that strums land on the beats (E7-04). Stars as in the guitar curriculum: ★ chord family recognised, ★★ + changed on time, ★★★ + steady rhythm. Also works for fingerpicking measures (checks chord match only).
• Acceptance criteria: simulated stream tests; usable end to end in C10.
• Depends on: E7-06, E6-03.
E7-08 — Mic sensitivity, noise handling and debug view Labels: E7, Shared
• Goal: works in a noisy room and is easy to debug.
• Build: sensitivity slider (noise-gate threshold) in settings, ambient noise measurement on mic start (1 s) to auto-set the gate, “prea mult zgomot” hint; dev-only route /dev/mic showing waveform, detected pitch, clarity, onsets, chroma bars.
• Acceptance criteria: gate prevents detections from speech-level background noise in a manual test; debug route excluded from production builds.
• Depends on: E7-02, E7-04.
E8 — Mandolin content
Fiecare card scrie o unitate de mandolină ca fișier de conținut, după tabelul din secțiunea Curriculum Mandolină. Regulile comune sunt create în E8-01 și folosite de toate cardurile de conținut, inclusiv de cele de chitară.
E8-01 — Content rules + Mandolin Unit 1: Primii pași (M1–M4) Labels: E8, Mandolin
• Goal: the first playable mandolin unit, and the writing rules all content follows.
• Build: first create docs/content-rules.md: Romanian text for 12–16-year-olds (short sentences, “tu”, encouraging, max 2 sentences per explain screen); every lesson = 1–3 explain steps, 2–4 interactive exercises, 1–2 review steps (E6-10), 1 mic exercise (or a timed interactive one where the curriculum says “fără microfon”); 8–12 minutes total; recap lessons use a short melody; melodies (colinde, hymns, recap and exam pieces) are NOT written from memory: they are not invented either. Before writing a lesson that needs a melody, stop and ask Caleb for it; he sends the notes or a MusicXML file. Short technical drills (scales, open strings, rhythm patterns) may be generated. Then write src/content/mandolin/unit-01.ts with M1–M4 exactly as in docs/curriculum.md (lesson titles, what is learned, the mic exercise).
• Acceptance criteria: npm run validate-content passes; all four lessons playable start to finish on a phone; M2 uses the tuner flow; M3 timed staff reading works.
• Depends on: E6 complete, E7-03.
E8-02 — Mandolin Unit 2: Ritmul de bază (M5–M9) Labels: E8, Mandolin
• Build: src/content/mandolin/unit-02.ts per the curriculum: pulse and 4/4, whole/half/quarter, rests, downstroke, recap. Each lesson uses rhythmTap before the mic exercise; mic exercises use open strings only and check rests (E7-04). Follow docs/content-rules.md.
• Acceptance criteria: content validates; M7 penalises sound during rests; tempos 60–70 BPM.
• Depends on: E8-01, E7-04.
E8-03 — Mandolin Unit 3: Primele note cu mâna stângă (M10–M14) Labels: E8, Mandolin
• Build: unit-03.ts: frets and fingers; A string La(0) Si(2) Do(3) Re(5); E string Mi(0) Fa(1) Sol(3) La(5); first melody across two strings; recap of 8 measures. Use fretboardTap and staffRead drills limited to the notes learned so far. Follow docs/content-rules.md.
• Acceptance criteria: every exercise uses only notes introduced up to that lesson (add a validator check); fretboard shows first-position fingerings.
• Depends on: E8-02.
E8-04 — Mandolin Unit 4: Toate corzile și gama Do major (M15–M19) Labels: E8, Mandolin
• Build: unit-04.ts: D string Re(0) Mi(2) Fa(3) Sol(5); G string Sol(0) La(2) Si(4) Do(5); same note in two places (Re = Sol string fret 7 = open Re string); C major scale in first position; recap melody using all strings. Follow docs/content-rules.md.
• Acceptance criteria: M17 accepts both positions; M18 mic exercise ascending and descending.
• Depends on: E8-03.
E8-05 — Mandolin Unit 5: Ritmuri mai rapide (M20–M23) Labels: E8, Mandolin
• Build: unit-05.ts: eighth notes with down-up picking (show ↓↑ under notes), dotted half and dotted quarter, 3/4 and 2/4 with accents, recap with kid-selectable tempo. Follow docs/content-rules.md.
• Acceptance criteria: rhythm and mic exercises in 3/4 and 2/4 score correctly.
• Depends on: E8-04.
E8-06 — Mandolin Unit 6: Diez, bemol și game (M24–M28) Labels: E8, Mandolin
• Build: unit-06.ts: tone and semitone on the fretboard; sharp, flat, natural, enharmonics; major-scale formula with a build exercise; G major and D major scales; key signatures and F major (B♭). Staff exercises show key signatures. Follow docs/content-rules.md.
• Acceptance criteria: scale spellings come from E3-03 (no hand-typed scales); M28 melody uses a key signature, not inline accidentals.
• Depends on: E8-05.
E8-07 — Mandolin Unit 7: Tremolo (M29–M32) Labels: E8, Mandolin
• Build: unit-07.ts: 16ths with alternate picking at 60 BPM; measured tremolo on a long note; free tremolo (speed + evenness); final exam: a tremolo melody changing notes and strings, awarding the “Mandolinist” badge. Uses micTremolo steps (E7-05). Follow docs/content-rules.md.
• Acceptance criteria: tremolo thresholds read from the config file; M32 completion triggers the badge.
• Depends on: E8-06, E7-05.
E9 — Guitar content
Fiecare card scrie o unitate de chitară după secțiunea Curriculum Chitară și după docs/content-rules.md. Regulă în plus: la lecțiile de ritm, portativul arată melodia + acordul deasupra + săgeți ↓↑; la ciupit, notele ciupite + acordul deasupra.
E9-01 — Guitar Unit 1: Primii pași (C1–C5) Labels: E9, Guitar
• Build: src/content/guitar/unit-01.ts: parts of the guitar, tuning E-A-D-G-B-E with the tuner, reading a chord diagram and the C-D-E-F-G-A-B = Do-Re-Mi-Fa-Sol-La-Si mapping (matching exercise), Em, Am and the Em ↔ Am change. Mic exercises use micChords.
• Acceptance criteria: content validates; C5 counts 4 clean changes on the metronome.
• Depends on: E8-01 (rules), E7-07.
E9-02 — Guitar Unit 2: Primul ritm (C6–C10) Labels: E9, Guitar
• Build: unit-02.ts: pulse and downstrokes in 4/4, D, G (full + easy), C, recap G–C–D. Rhythm-only unit: no fingerpicking yet.
• Acceptance criteria: every mic exercise checks chord match and strum timing.
• Depends on: E9-01.
E9-03 — Guitar Unit 3: Jos-sus și primul ciupit (C11–C15) Labels: E9, Guitar
• Build: unit-03.ts: eighth-note down-up, the basic pattern ↓ ↓↑ ↑↓↑ (ghost strokes shown lighter), first fingerpicking p-i-m-a, notes on the high E and B strings with quarter and half notes, recap of one piece played strummed then picked.
• Acceptance criteria: C13 staff shows the picked notes with the chord symbol above; C14 uses micNotes.
• Depends on: E9-02.
E9-04 — Guitar Unit 4: Acorduri noi și ciupit în 3/4 (C16–C20) Labels: E9, Guitar
• Build: unit-04.ts: E and A from Em/Am, Dm, 3/4 arpeggio p-i-m-a-m-i, G string notes plus whole notes and rests, recap with verse picked and chorus strummed.
• Acceptance criteria: C20 switches mode inside one exercise and scores both parts.
• Depends on: E9-03.
E9-05 — Guitar Unit 5: Partida de orchestră (C21–C25) Labels: E9, Guitar
• Build: unit-05.ts: eighths, dotted notes and ties; D and A string notes; C major scale in first position; melody with bass under a chord symbol; recap: a short orchestra part read as notes, with an explanation of when to play written notes vs chord symbols.
• Acceptance criteria: note exercises use precise pitch detection; written notes follow the guitar octave convention.
• Depends on: E9-04.
E9-06 — Guitar Unit 6: Ritmuri pentru imnuri și septime (C26–C30) Labels: E9, Guitar
• Build: unit-06.ts: 3/4 strum ↓ ↓↑ ↓↑ with accent on 1, seventh chords G7 A7 D7 E7 C7, alternating bass, accents on 2 and 4 and palm stops, recap hymn.
• Acceptance criteria: all seventh chords have shapes and pass chord detection tests.
• Depends on: E9-05.
E9-07 — Guitar Unit 7: Treptele muzicale (C31–C35) Labels: E9, Guitar
• Build: unit-07.ts: tone/semitone/sharp/flat on the guitar, major scale and degrees I–VII, diatonic chords I ii iii IV V vi vii°, degrees in G and D major, recap labelling degrees under a known carol's chords. Heavy use of build mode (c).
• Acceptance criteria: all chord/degree data generated from E3-04, not typed by hand.
• Depends on: E9-06.
E9-08 — Guitar Unit 8: Bare-uri (C36–C40) Labels: E9, Guitar
• Build: unit-08.ts: F (mini then full barre), Bm and A-string barre, movable E- and A-shapes for any major/minor chord, picking patterns on barre chords, recap hymn in F major.
• Acceptance criteria: C38 picks random roots and shows the correct movable shape.
• Depends on: E9-07.
E9-09 — Guitar Unit 9: Cântă în orice gamă (C41–C45) Labels: E9, Guitar
• Build: unit-09.ts: I–IV–V–I in C, G, D, A, E; I–vi–IV–V and ii–V–I; transposition with build mode (d); capo; final exam: a hymn in two keys, strummed and picked, awarding the “Chitarist” badge.
• Acceptance criteria: the exam key is chosen at random from two allowed keys; badge triggers on completion.
• Depends on: E9-08.
E10 — Scores & projection
E10-01 — Score files in the repo and the manifest Labels: E10, Shared
• Goal: the conductor publishes scores by uploading MusicXML files to GitHub; every phone gets them offline.
• Build: folder public/scores/ accepting .musicxml and .mxl; a build-time script scripts/build-score-manifest.ts that reads each file's title, composer/arranger, key, time signature, tempo and part names (e.g. Mandolină, Chitară) and writes public/scores/manifest.json; runs before vite build. The service worker precaches the manifest and all score files, so new scores arrive with the next app update.
• Acceptance criteria: adding a file via the GitHub web UI and pushing makes it appear in the app after deploy and work offline; a malformed file fails the build with a clear message naming the file.
• Depends on: E2-04, E2-05.
E10-02 — MusicXML to internal model Labels: E10, Shared
• Goal: one data model for playback, scrolling and the instrument visuals.
• Build: parse MusicXML (OpenSheetMusicDisplay for rendering, plus a light parser in src/features/scores/parse.ts for data): parts, measures, notes (pitch, duration, ties), rests, chord symbols (<harmony>), tempo marks, repeats expanded into a linear play order. Map part names to instruments (name contains “mandolin”/“mandolină” → mandolin, “guitar”/“chitară” → guitar; else ask the user to pick).
• Acceptance criteria: tests on 3 sample files exported from MuseScore (single part, mandolin + guitar, with repeats and chord symbols); output timeline matches note count and total duration.
• Depends on: E10-01, E3-02, E3-04.
E10-03 — Score library screen Labels: E10, Shared
• Goal: find a song quickly.
• Build: route /scores per docs/design/08-scores-*.png: list from manifest.json with title, key and part chips; search by title (diacritics-insensitive: “steaua” finds “Steaua”); filter by instrument; last opened on top.
• Acceptance criteria: works offline; search handles ă â î ș ț.
• Depends on: E10-01, E2-03.
E10-04 — Scrolling score player Labels: E10, Shared
• Goal: the line that moves slowly from right to left at a tempo the kid chooses.
• Build: route /scores/:id: render the selected part with OSMD as one long horizontal system; a fixed playhead at ~30 % of the width; scroll driven by Tone.Transport time and the parsed timeline (smooth transform, 60 fps); controls: play/pause, tempo slider (25–150 % of the written tempo, BPM shown), count-in, metronome toggle, restart, jump to measure; current note/chord highlighted.
• Acceptance criteria: scroll stays in sync with the metronome for a 3-minute piece (< 1 beat drift); smooth on a mid-range Android phone.
• Depends on: E10-02, E4-05.
E10-05 — Instrument visual synced under the score Labels: E10, Mandolin, Guitar
• Goal: under the moving line, show how to play what is under the playhead.
• Build: subscribe to the player's current event; mandolin part → Fretboard with the current note at its preferred position (E3-05) and the next note as a faint marker; guitar part → rules from E10-06. Toggle to show/hide note names.
• Acceptance criteria: visual changes exactly when the playhead reaches each note; no stutter at 150 % tempo.
• Depends on: E10-04, E4-01.
E10-06 — Guitar part: chord symbols vs written notes Labels: E10, Guitar
• Goal: guitar parts work whether they carry chords, notes or both.
• Build: when the guitar part has chord symbols, show ChordDiagram for the current chord (next chord small at the side, with a change warning one beat before); when it has notes without symbols, show notes on the fretboard like the mandolin; when it has both, a toggle “Acorduri / Note” (default: acorduri). Unknown chord symbols fall back to the movable barre generator.
• Acceptance criteria: tested with a part of each kind; every chord in the curriculum displays correctly.
• Depends on: E10-05, E3-06.
E10-07 — Preview a local MusicXML file Labels: E10, Shared
• Goal: the conductor checks a file before publishing it to GitHub.
• Build: “Previzualizează un fișier” button in the library: file picker (.musicxml, .mxl), opened in the same player in memory only (not stored, not shared), with a banner “Previzualizare — nu e publicată” and a list of parse warnings (unknown chords, unmapped parts).
• Acceptance criteria: nothing persists after leaving the screen; warnings shown for a deliberately broken file.
• Depends on: E10-04.
E10-08 — Projection mode Labels: E10, Mandolin, Guitar
• Goal: the conductor (or anyone) shows a score to the whole orchestra on a TV, projector or tablet.
• Build: route /projection/:id per docs/design/09-*.png: landscape layout, large staff line on top, then one panel per selected part (mandolin fretboard, guitar chord diagram) all synced to the same playhead; choose which parts to show; fullscreen API; keyboard shortcuts (space play/pause, ↑↓ tempo, ←→ measures, R restart); screen kept awake (Wake Lock API).
• Acceptance criteria: readable from 5 m on a 1920×1080 screen; two parts stay in sync; works offline.
• Depends on: E10-06.
E10-09 — Synth playback of the score Labels: E10, Shared
• Goal: kids can hear how the piece should sound.
• Build: play the selected part (or all parts) with the E4-04 voices in sync with the scroll; per-part mute/solo; volume balance with the metronome.
• Acceptance criteria: playback aligned with the playhead within 30 ms; mute/solo per part works in projection mode.
• Depends on: E10-04, E4-04.
E11 — Release & QA
E11-01 — “Instalează aplicația” help screen Labels: E11, Shared
• Goal: every kid manages to install the app.
• Build: on Android Chrome, capture beforeinstallprompt and show an “Instalează” button; on iOS Safari, detect it and show step-by-step pictures (Share → Adaugă pe ecranul principal); hide once running standalone; also reachable from settings.
• Acceptance criteria: tested on one Android phone and one iPhone; banner never shows inside the installed app.
• Depends on: E2-04.
E11-02 — Cross-device test pass Labels: E11, Shared
• Goal: no surprises on the kids' phones.
• Build: docs/qa-checklist.md covering install, offline start, audio unlock, mic permission (browser and installed), tuner, one mic exercise per type, score player, projection; run it on at least 2 Android phones (one older) and 1 iPhone; fix or file every issue as a new card.
• Acceptance criteria: checklist completed and committed with results.
• Depends on: E10-08.
E11-03 — Performance and bundle size Labels: E11, Shared
• Goal: fast start on cheap phones.
• Build: lazy-load OSMD, VexFlow, Tone.js, Meyda and pitchy only where used; route-level code splitting; analyse the bundle (rollup-plugin-visualizer); target initial JS < 250 KB gzip; Lighthouse mobile performance ≥ 85.
• Acceptance criteria: numbers recorded in the README; first lesson opens in < 2 s on a mid-range Android after install.
• Depends on: E10-08.
E11-04 — Polish and accessibility Labels: E11, Shared
• Goal: feels friendly and finished.
• Build: success/error sounds and light haptics (navigator.vibrate on Android), mascot animations, minimum 16 px text, contrast AA, focus states for laptop use, reduced-motion support, empty and error states for every screen in Romanian.
• Acceptance criteria: axe check with no serious issues; reduced-motion disables scroll animations except the score player.
• Depends on: E11-02.
E11-05 — Privacy page Labels: E11, Shared
• Goal: parents and kids see clearly that nothing is collected.
• Build: “Despre și confidențialitate” screen: no accounts, no personal data, progress stays only on this device, microphone audio is analysed live and never recorded or sent, no analytics or trackers. Verify the claim: no third-party requests at runtime (fonts and libraries self-hosted).
• Acceptance criteria: network tab shows only requests to the app's own domain.
• Depends on: E2-03.
E11-06 — Conductor guide: adding a score Labels: E11, Shared
• Goal: adding a song takes you two minutes.
• Build: docs/ghid-dirijor.md in Romanian: export MusicXML from MuseScore (and from Sibelius); naming parts so they map to instruments; adding chord symbols for guitar; using MuseScore's PDF import when only a PDF exists; checking a file with “Previzualizează”; uploading to public/scores/ from the GitHub website; when the kids get it (after the next app update).
• Acceptance criteria: you follow the guide once end to end with a real colind and it works.
• Depends on: E10-07.
E11-07 — Pilot with the orchestra kids Labels: E11, Shared
• Goal: real feedback before calling it done.
• Build: give the app to 4–6 kids for 2 weeks; collect feedback in person (what was boring, confusing, too hard, which stars felt unfair); tune star thresholds and tremolo/chord tolerances in the config files; turn findings into new Trello cards.
• Acceptance criteria: feedback summary in docs/pilot-feedback.md; at least the top 5 issues carded.
• Depends on: E11-01, E11-02.
Faza următoare: pian, mandolă, chitară bas
Cele trei instrumente vin după ce mandolina și chitara sunt lansate. Arhitectura e pregătită pentru ele: grif-ul și acordajele sunt generice (E3-05, E4-01), iar lecțiile sunt date (E6-01). Cardurile detaliate se scriu atunci; aici e doar planul.
Instrument
Ce e nou tehnic
Conținut
Microfon
Pian
Componentă PianoKeyboard (2–3 octave, tap pe clape, mai multe clape deodată); portativ dublu (cheia Sol + cheia Fa)
~30 de lecții, obiectiv: citit fluent, inclusiv mai multe note deodată (intervale, acorduri pe portativ)
Fără; exercițiile finale sunt pe claviatura de pe ecran
Mandolă
Doar configurație nouă (Do-Sol-Re-La) și, dacă e nevoie, cheia Do pe linia a treia
Adaptarea curriculumului de mandolină (~30 de lecții)
Ca la mandolină: notă + tremolo
Chitară bas
Configurație nouă (Mi-La-Re-Sol, 4 corzi), cheia Fa
~20–25 de lecții, obiectiv: să cânte notele (fundamentala acordurilor, linii simple)
Detecție de notă, cu prag adaptat frecvențelor joase
De decis atunci: partiturile de mandolă pe care le folosești sunt scrise în cheia Do (alto) sau în cheia Sol? Răspunsul schimbă lecțiile de citit note la mandolă.