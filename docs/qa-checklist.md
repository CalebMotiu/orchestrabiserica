# QA checklist: cross-device test pass (E11-02)

Run this on **at least 3 real phones**: 2 Android (one of them old, ≥ 4 years or ≤ 3 GB RAM) and 1 iPhone.
Test the **production URL** (`https://orchestrabiserica.netlify.app`) or `npm run build && npm run preview`
on the same Wi-Fi, never `npm run dev` (the service worker only exists in a production build).

How to use it: copy the "Results" table at the bottom for every phone, tick each line
(`✅` pass, `❌` fail, `➖` not applicable) and write the card number or a short note for every `❌`.
Every failure becomes a new Trello card (label **E11 + Shared**, plus the instrument if it is specific)
or is fixed on the spot and noted. Commit this file with the results when done.

## Before you start

- [ ] Note the phone, OS version, browser and app version (Settings → bottom, "Versiunea …").
- [ ] Start from a clean state: remove any installed copy, clear the site's data in the browser.
- [ ] Have both instruments at hand (mandolin, guitar) and a quiet room, plus a noisy one for the mic test.

## 1. Install (E11-01)

| #   | Check                                                                                                                                                          | Android | iPhone |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| 1.1 | Home shows the "Pune aplicația pe telefon" banner (Chrome Android / Safari iPhone)                                                                             |         |        |
| 1.2 | Android: "Instalează" opens the browser's install dialog; iPhone: "Arată-mi cum" shows the three steps and they match what the phone really offers            |         |        |
| 1.3 | "Mai târziu" hides the banner; it stays away after a reload                                                                                                    |         |        |
| 1.4 | Settings → "Instalează aplicația" shows the same help                                                                                                          |         |        |
| 1.5 | After installing: open from the home-screen icon. **No banner on Home and no "Instalează aplicația" section in Settings.** Full screen, status bar colour fits |         |        |
| 1.6 | The icon looks right (not cropped, Android maskable shape OK) and the name under it reads "Orchestra"                                                          |         |        |
| 1.7 | iPhone in Chrome (not Safari): Settings explains to open it in Safari                                                                                          | ➖      |        |

## 2. Offline start

| #   | Check                                                                                                                               | Android | iPhone |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| 2.1 | Open the app once online and wait for "Aplicația merge acum și fără internet."                                                      |         |        |
| 2.2 | Airplane mode, force-close, reopen the installed app: Home loads, progress is still there                                           |         |        |
| 2.3 | Offline: open a lesson from each instrument, finish it. Stars and XP are saved                                                      |         |        |
| 2.4 | Offline: Partituri list opens, a score opens and plays, projection mode opens                                                       |         |        |
| 2.5 | Back online: after a new deploy, "Actualizare disponibilă — reîncarcă" appears and "Reîncarcă" updates without losing progress      |         |        |

## 3. Audio unlock and sound

| #   | Check                                                                                                                  | Android | iPhone |
| --- | ---------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| 3.1 | First tap on "Ascultă" in a lesson plays a note (no "tap twice")                                                       |         |        |
| 3.2 | iPhone: sound plays with the **silent switch on** (music should still sound) and after locking/unlocking the phone     | ➖      |        |
| 3.3 | Guitar and mandolin sound recorded and warm, piano warm. No crackling or delay on the old phone                        |         |        |
| 3.4 | Right answer: bright piano chime; wrong answer: one soft low note. Switch off in Settings → silent                     |         |        |
| 3.5 | Vibration on a right/wrong answer (Android). Switch off in Settings → no vibration. iPhone has none, no error          |         | ➖     |
| 3.6 | Metronome click is on the beat: compare with a real metronome app at 60 and 100 BPM                                    |         |        |
| 3.7 | Volume slider in Settings changes the loudness                                                                         |         |        |

## 4. Microphone permission

| #   | Check                                                                                                                                               | Android | iPhone |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| 4.1 | **In the browser:** first mic exercise asks permission once; allow → works                                                                          |         |        |
| 4.2 | **In the installed app:** permission is asked (or remembered) and works                                                                             |         |        |
| 4.3 | Deny permission: the blocked screen explains how to fix it in Romanian, "Încearcă din nou" works after fixing                                       |         |        |
| 4.4 | After a phone call or switching apps and back, the mic still works (iPhone is the usual problem)                                                    |         |        |
| 4.5 | Sound from the app's own speaker is **not** picked up as a played note while the exercise runs (use speakers, not headphones)                       |         |        |

## 5. Tuner (Acordor)

| #   | Check                                                                                         | Android | iPhone |
| --- | --------------------------------------------------------------------------------------------- | ------- | ------ |
| 5.1 | Mandolin: each string (Sol, Re, La, Mi) is found by "Auto" and the needle moves smoothly      |         |        |
| 5.2 | Guitar: all six strings found; tuning a string by ear first gives "Acordat" within ±5 cents   |         |        |
| 5.3 | Tap a string button: the reference note plays, then listening starts                          |         |        |
| 5.4 | Works in a noisy room (TV on low): either reads or says nothing, never jumps around wildly    |         |        |

## 6. One microphone exercise of each type

Open the lesson, play it on the real instrument, and also check "Nu acum" skips cleanly.

| #   | Type (example lesson)                                       | Plays on mandolin | Plays on guitar | Stars feel fair | Android | iPhone |
| --- | ----------------------------------------------------------- | ----------------- | --------------- | --------------- | ------- | ------ |
| 6.1 | `micNotes`: notes in rhythm (M11 / C-lesson with notes)     |                   |                 |                 |         |        |
| 6.2 | `micSound`: free sound / open strings                       |                   |                 |                 |         |        |
| 6.3 | `micTune`: tune a string                                    |                   |                 |                 |         |        |
| 6.4 | `micTremolo`: tremolo speed and evenness (M30, M31)         |                   | ➖              |                 |         |        |
| 6.5 | `micChords`: chord changes / strumming (guitar, C16+)       | ➖                |                 |                 |         |        |

Also: latency calibration (Settings → Microfon) gives a sensible number and "Resetează" works.

## 7. Score player

| #   | Check                                                                                                          | Android | iPhone |
| --- | -------------------------------------------------------------------------------------------------------------- | ------- | ------ |
| 7.1 | Library lists all pieces; search and instrument filter work; "Previzualizează un fișier" opens a `.mxl` picker  |         |        |
| 7.2 | A score opens, staff is readable, Pornește starts count-in then scrolling; the playhead matches the sound      |         |        |
| 7.3 | Part tabs: choose Mandolină / Chitară; only the chosen instrument is heard; mute/solo work                     |         |        |
| 7.4 | Tempo slider 50–100 %, metronome on/off, "De la început"                                                       |         |        |
| 7.5 | Scrolling stays smooth (no stutter) on the old phone; with "reduce motion" on in the OS, **the score still scrolls**, other animations are off |         |        |
| 7.6 | Screen stays awake while playing (Wake Lock)                                                                   |         |        |

## 8. Projection mode

Use a tablet or laptop (or a phone in landscape) and, if possible, a TV / projector.

| #   | Check                                                                                          | Result |
| --- | ---------------------------------------------------------------------------------------------- | ------ |
| 8.1 | `/projection/<id>` is landscape-friendly; staff readable from 5 m on a 1920×1080 screen        |        |
| 8.2 | Choose parts; fretboard and chord diagram stay in sync with the staff                          |        |
| 8.3 | Fullscreen button works; keyboard: Space, ↑↓ tempo, ←→ measures, R restart                     |        |
| 8.4 | Works offline                                                                                  |        |

## 9. Look and feel (E11-04)

- [ ] No text smaller than it should be: read Home, a lesson, Settings, a score on the smallest phone.
- [ ] Keyboard on a laptop: Tab shows a clear blue focus ring everywhere; Enter and Space work in lessons.
- [ ] OS "Reduce motion" on: no bouncing, pulsing or sliding (except the score scroll).
- [ ] Offline, wrong URL (`/xyz`), and a missing score (`/scores/nu-exista`) each show a friendly Romanian message with a way back.

## 10. Privacy check (E11-05)

- [ ] Open Chrome DevTools → Network on the production URL (laptop), use every screen: **only requests to the app's own domain** (no fonts.googleapis, no analytics).
- [ ] Settings → "Despre și confidențialitate" opens and reads correctly.

## Results

Copy one block per phone.

```
Phone / OS / browser / app version:
Date and tester:

1 Install:            1.1 _  1.2 _  1.3 _  1.4 _  1.5 _  1.6 _  1.7 _
2 Offline:            2.1 _  2.2 _  2.3 _  2.4 _  2.5 _
3 Sound:              3.1 _  3.2 _  3.3 _  3.4 _  3.5 _  3.6 _  3.7 _
4 Microphone:         4.1 _  4.2 _  4.3 _  4.4 _  4.5 _
5 Tuner:              5.1 _  5.2 _  5.3 _  5.4 _
6 Mic exercises:      6.1 _  6.2 _  6.3 _  6.4 _  6.5 _
7 Score player:       7.1 _  7.2 _  7.3 _  7.4 _  7.5 _  7.6 _
8 Projection:         8.1 _  8.2 _  8.3 _  8.4 _
9 Look and feel:      _
10 Privacy:           _

Issues found (card link or "fixed in <commit>"):
-
```

### Phone 1: Android (recent)

_not run yet_

### Phone 2: Android (older)

_not run yet_

### Phone 3: iPhone

_not run yet_

## Performance numbers (E11-03)

Record them in the README ("Performance" section) after running them on the production build:

- [ ] `npm run size`: initial JS ≤ 250 KB gzip (currently about 155 KB).
- [ ] Lighthouse, mobile, Performance ≥ 85 (Chrome DevTools → Lighthouse → Mobile → Performance, on the production URL, incognito).
- [ ] Mid-range Android after install: first lesson opens in under 2 s (stopwatch from tapping the lesson node).
