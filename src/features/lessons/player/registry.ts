/**
 * E6-03 — Step renderer registry: step type → component. Each later card
 * (E6-04 explanation, E6-05 multiple choice, … E7 mic exercises) replaces one entry.
 */
import type { ComponentType } from 'react'
import type { StepOf, StepType } from '../schema'
import { BuildStep } from '../steps/BuildStep'
import { ExplainStep } from '../steps/ExplainStep'
import { FretboardTapStep } from '../steps/FretboardTapStep'
import { MicChordsStep } from '../steps/MicChordsStep'
import { MicNotesStep } from '../steps/MicNotesStep'
import { MicSoundStep } from '../steps/MicSoundStep'
import { MicTuneStep } from '../steps/MicTuneStep'
import { MicTremoloStep } from '../steps/MicTremoloStep'
import { MultipleChoiceStep } from '../steps/MultipleChoiceStep'
import { RhythmTapStep } from '../steps/RhythmTapStep'
import { StaffReadStep } from '../steps/StaffReadStep'
import type { StepProps } from './steps'

export type StepRegistry = { [T in StepType]: ComponentType<StepProps<StepOf<T>>> }

export const DEFAULT_STEPS: StepRegistry = {
  explain: ExplainStep,
  multipleChoice: MultipleChoiceStep,
  fretboardTap: FretboardTapStep,
  staffRead: StaffReadStep,
  rhythmTap: RhythmTapStep,
  build: BuildStep,
  micNotes: MicNotesStep,
  micTremolo: MicTremoloStep,
  micChords: MicChordsStep,
  micSound: MicSoundStep,
  micTune: MicTuneStep,
}
