/**
 * E6-03 — Step renderer registry: step type → component. Each later card
 * (E6-04 explanation, E6-05 multiple choice, … E7 mic exercises) replaces one entry.
 */
import type { ComponentType } from 'react'
import type { StepOf, StepType } from '../schema'
import { ExplainStep } from '../steps/ExplainStep'
import { PlaceholderStep, type StepProps } from './steps'

export type StepRegistry = { [T in StepType]: ComponentType<StepProps<StepOf<T>>> }

export const DEFAULT_STEPS: StepRegistry = {
  explain: ExplainStep,
  multipleChoice: PlaceholderStep,
  fretboardTap: PlaceholderStep,
  staffRead: PlaceholderStep,
  rhythmTap: PlaceholderStep,
  build: PlaceholderStep,
  micNotes: PlaceholderStep,
  micTremolo: PlaceholderStep,
  micChords: PlaceholderStep,
}
