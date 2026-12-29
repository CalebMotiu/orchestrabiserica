# Pilot with the orchestra kids (E11-07)

**What:** 4–6 kids from the orchestra use the app for 2 weeks at home, on their own phones, with their own instruments.
**Why:** real feedback before calling the app done. Nothing here needs code until the findings are in.
**Status:** not started. Fill in the sections below during and after the pilot.

## Before the pilot

- [ ] E11-01 (install help) and E11-02 (cross-device test pass, `docs/qa-checklist.md`) are done.
- [ ] 4–6 kids chosen: mix of mandolin and guitar, ages 12–16, at least one who does not read music yet and one who already plays well.
- [ ] Parents informed in a sentence: the app collects no personal data, progress stays on the phone (page "Despre și confidențialitate").
- [ ] Each kid has installed the app (use the "Instalează" help) and has a start date.
- [ ] Agreed how they report problems in the meantime (message to Caleb with a screenshot).

| Kid (first name only) | Instrument | Phone | Start date | Install OK |
| --------------------- | ---------- | ----- | ---------- | ---------- |
|                       |            |       |            |            |

## Day 7 and day 14: sit with each kid (10 minutes)

Do not explain anything first. Ask them to open a lesson and play it, and watch where they hesitate.

Questions:

1. How many days did you practise? What made you open the app, what made you skip a day?
2. What was **boring**? Which lessons did you want to skip?
3. What was **confusing**? Which words, buttons or screens made you stop?
4. What was **too hard**? Which lesson, and which exercise (reading notes, rhythm, microphone)?
5. Which **stars felt unfair**: you played it well and got 1 star, or played badly and got 3?
6. Did the microphone hear you? Where did it not (quiet playing, noisy room, a particular string or chord)?
7. Did the sound (guitar, mandolin, piano) and the metronome feel right? Did the "bravo/greșit" sounds bother you?
8. Did you use Partituri or Acordor? Would you use projection at orchestra?
9. One thing to add. One thing to remove.

Also read from their phone (Settings is not enough, ask them to open): streak, XP, how far in the lesson map. Do not take their data; just look together.

## Notes per kid

### Kid 1: _name_, _instrument_

- Days practised:
- Reached lesson:
- Boring:
- Confusing:
- Too hard:
- Unfair stars (lesson id, what happened):
- Mic problems (phone, instrument, room):
- Other:

_(copy the block for each kid)_

## Summary (write after the pilot)

### Top issues, ranked

| #   | Issue | How many kids | Severity | Trello card |
| --- | ----- | ------------- | -------- | ----------- |
| 1   |       |               |          |             |
| 2   |       |               |          |             |
| 3   |       |               |          |             |
| 4   |       |               |          |             |
| 5   |       |               |          |             |

Acceptance: at least the top 5 issues have a card.

### What worked

-

### Tuning decisions

Tune from what the kids said, not before. Record every change here with the reason and the lesson ids it affects.

| What                                  | Where (file)                                                  | Now                                                | Change to | Why |
| ------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- | --------- | --- |
| Stars without a mic exercise          | `src/features/progress/scoring.ts`                            | 3★ ≥ 90 %, 2★ ≥ 75 %, under 60 % caps the lesson at 1★ |           |     |
| Rhythm tap timing window (3/2/1 star) | `src/features/lessons/steps/rhythmTapModel.ts` (`TOLERANCE`)  | 0.05 / 0.08 / 0.12                                 |           |     |
| Tremolo speed and evenness            | `src/features/mic/tremoloConfig.ts` (`TREMOLO_CONFIG`)        | min 8 strokes/s, measured ratio 0.85, CV 0.15      |           |     |
| Chord change and strum timing         | `src/features/mic/micChordsModel.ts` (`CHANGE_TOLERANCE`, `STRUM_TOLERANCE`, `CHORD_STARS`) | 0.4 / 0.3                      |           |     |
| Note onset detection (mic hears you)  | `src/features/mic/onsets.ts` (`THRESHOLD_*`)                  | factor 1.6, floor 0.08                             |           |     |
| Default mic sensitivity               | `src/db/db.ts` (`DEFAULT_SETTINGS.micSensitivity`)            | 0.5                                                |           |     |

After changing a value run `npm test` (several tests pin these numbers on purpose) and update them together with the change.
