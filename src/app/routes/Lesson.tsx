import { useLoaderData, useLocation, useNavigate, type LoaderFunctionArgs } from 'react-router'
import { getInstrument } from '@/content/instruments'
import { contentLoader, type LessonLocation } from '@/features/lessons/loader'
import { LessonPlayer } from '@/features/lessons/player/LessonPlayer'
import type { StepRegistry } from '@/features/lessons/player/registry'
import { validateUnit } from '@/features/lessons/schema'
import type { InstrumentId } from '@/i18n/ro'
import { Component as NotFound } from './NotFound'

interface LessonData extends LessonLocation {
  instrument: InstrumentId
  /** Development demo only: stub step components. */
  steps?: StepRegistry
}

/** Development only: ?demo plays the curriculum outline with stub steps. */
async function demoLesson(instrument: InstrumentId, lessonId: string): Promise<LessonData | null> {
  const [{ demoUnits }, { STUB_STEPS }] = await Promise.all([
    import('./dev/lessonMapDemo'),
    import('./dev/stubSteps'),
  ])
  const units = demoUnits(instrument).map((u) => validateUnit(u, 'demo'))
  const lessons = units.flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })))
  const index = lessons.findIndex((l) => l.lesson.id === lessonId)
  const found = lessons[index]
  if (!found) return null
  return { instrument, ...found, nextLessonId: lessons[index + 1]?.lesson.id, steps: STUB_STEPS }
}

/** Loads (and validates) the lesson's unit; null for an unknown instrument or lesson. */
export async function loader({ params, request }: LoaderFunctionArgs): Promise<LessonData | null> {
  const info = getInstrument(params.instrument)
  if (!info || info.status !== 'active' || !params.lessonId) return null
  if (import.meta.env.DEV && new URL(request.url).searchParams.has('demo')) {
    return demoLesson(info.id, params.lessonId)
  }
  const found = await contentLoader.loadLesson(info.id, params.lessonId)
  return found ? { instrument: info.id, ...found } : null
}

/** Full-screen lesson (no bottom nav). */
export function Component() {
  const data = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const { search } = useLocation()
  if (!data) return <NotFound />
  const { instrument, lesson, nextLessonId, steps } = data
  const map = { pathname: `/instrument/${instrument}`, search }
  return (
    <LessonPlayer
      // A new lesson (after "Continuă") starts from scratch.
      key={`${instrument}:${lesson.id}`}
      instrument={instrument}
      lesson={lesson}
      steps={steps}
      exitTo={() => void navigate(map)}
      continueTo={() =>
        void navigate(
          nextLessonId ? { pathname: `/lesson/${instrument}/${nextLessonId}`, search } : map,
        )
      }
    />
  )
}
