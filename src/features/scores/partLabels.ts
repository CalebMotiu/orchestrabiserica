import type { FrettedInstrumentId } from '@/core/instruments'
import { ro } from '@/i18n/ro'
import type { ScoreModel, ScorePart } from './model'

/** Instrument chosen for a part: from its name, or picked by the user when the name did not say. */
export function resolveInstrument(
  part: ScorePart,
  picked: Readonly<Record<string, FrettedInstrumentId>>,
): FrettedInstrumentId | null {
  return part.instrument ?? picked[part.id] ?? null
}

/** Tab / button text for a part: the instrument when it is unique in the score, else the part's own name. */
export function partLabel(
  score: ScoreModel,
  part: ScorePart,
  picked: Readonly<Record<string, FrettedInstrumentId>> = {},
): string {
  const instrument = resolveInstrument(part, picked)
  if (!instrument) return part.name
  const same = score.parts.filter((p) => resolveInstrument(p, picked) === instrument)
  return same.length === 1 ? ro.instruments[instrument] : part.name
}
