import { useLoaderData, type LoaderFunctionArgs } from 'react-router'
import { getInstrument } from '@/content/instruments'
import { contentLoader } from '@/features/lessons/loader'
import { LessonMapView } from '@/features/lessons/map/LessonMapView'
import { validateCourse, type Course } from '@/features/lessons/schema'
import type { InstrumentId } from '@/i18n/ro'
import { Component as NotFound } from './NotFound'

interface MapData {
  instrument: InstrumentId
  course: Course
}

/** Loads (and validates) the instrument's units before the map renders. */
export async function loader({ params, request }: LoaderFunctionArgs): Promise<MapData | null> {
  const info = getInstrument(params.id)
  if (!info || info.status !== 'active') return null
  // Development only: ?demo shows the curriculum outline until the real units exist.
  if (import.meta.env.DEV && new URL(request.url).searchParams.has('demo')) {
    const { demoUnits } = await import('./dev/lessonMapDemo')
    return {
      instrument: info.id,
      course: validateCourse({ instrument: info.id, units: demoUnits(info.id) }),
    }
  }
  return { instrument: info.id, course: await contentLoader.loadCourse(info.id) }
}

export function Component() {
  const data = useLoaderData<typeof loader>()
  if (!data) return <NotFound />
  return <LessonMapView key={data.instrument} instrument={data.instrument} course={data.course} />
}
