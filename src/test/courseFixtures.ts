/**
 * Fixture courses for lesson map tests (E6-02): the real unit layout from
 * src/content/curriculum.ts (32 mandolin and 45 guitar lessons), with stub steps.
 * The last lesson of each unit is a recap and the very last one an exam.
 * Pass `fixtureImporters` to createContentLoader in place of the real files.
 */
import { UNITS } from '@/content/curriculum'
import type { UnitImporters } from '@/features/lessons/loader'
import type { UnitInput } from '@/features/lessons/schema'
import type { InstrumentId } from '@/i18n/ro'

export function fixtureUnits(instrument: InstrumentId): UnitInput[] {
  const units = UNITS[instrument] ?? []
  return units.map((ids, u) => ({
    id: `unit-${String(u + 1).padStart(2, '0')}`,
    titleRo: `Unitatea de test ${u + 1}`,
    lessons: ids.map((id, i) => {
      const lastInUnit = i === ids.length - 1
      const lastOverall = lastInUnit && u === units.length - 1
      return {
        id,
        titleRo: `Titlu ${id}`,
        summaryRo: `Ce înveți în ${id}`,
        kind: lastOverall ? 'exam' : lastInUnit ? 'recap' : 'normal',
        steps: [{ type: 'explain', textRo: id }],
        ...(i === 0
          ? {
              micExercise: {
                type: 'micNotes',
                promptRo: `La microfon în ${id}`,
                events: 'A4:w',
                timeSig: '4/4',
                bpm: 60,
              },
            }
          : {}),
      }
    }),
  }))
}

export const fixtureImporters: UnitImporters = Object.fromEntries(
  (['mandolin', 'guitar'] as const).flatMap((instrument) =>
    fixtureUnits(instrument).map((unit) => [
      `/src/content/${instrument}/${unit.id}.ts`,
      () => Promise.resolve({ default: unit }),
    ]),
  ),
)
