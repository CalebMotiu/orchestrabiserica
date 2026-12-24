import 'fake-indexeddb/auto'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { db } from '@/db/db'
import * as repo from '@/db/repo'
import { useProgressStore } from '@/features/progress/progressStore'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

vi.mock('@/features/lessons/loader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/lessons/loader')>()
  const { fixtureImporters } = await import('@/test/courseFixtures')
  return { ...actual, contentLoader: actual.createContentLoader(fixtureImporters) }
})

const INITIAL = useProgressStore.getState()

beforeEach(async () => {
  await db.delete()
  await db.open()
  useProgressStore.setState({ ...INITIAL, hydrated: true, lessons: {} }, true)
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
})

/** Plays a fixture lesson: an explanation and (for the first of a unit) a placeholder mic step. */
async function playThrough(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: ro.common.continue }))
  const check = screen.queryByRole('button', { name: ro.common.check })
  if (check) await user.click(check)
}

describe('lesson route', () => {
  it('plays a lesson full-screen, saves the result and continues to the next lesson', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/lesson/guitar/C5')
    expect(await screen.findByRole('heading', { level: 1, name: 'Titlu C5' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: ro.nav.label })).not.toBeInTheDocument()

    await playThrough(user)
    expect(await screen.findByRole('heading', { name: ro.result.title[3] })).toBeInTheDocument()
    expect(useProgressStore.getState().lessons['guitar:C5']?.bestStars).toBe(3)

    // C5 ends unit 1: "Continuă" opens C6, the first lesson of unit 2.
    await user.click(screen.getByRole('button', { name: ro.result.continue }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Titlu C6' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/lesson/guitar/C6')
  })

  it('goes back to the map after the last lesson', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/lesson/mandolin/M32')
    await playThrough(user)
    await user.click(await screen.findByRole('button', { name: ro.result.continue }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/instrument/mandolin'))
  })

  it('leaving mid-lesson returns to the map and saves nothing', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/lesson/guitar/C6')
    await user.click(await screen.findByRole('button', { name: ro.common.continue }))
    await user.click(screen.getByRole('button', { name: ro.common.close }))
    await user.click(screen.getByRole('button', { name: ro.player.leave }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/instrument/guitar'))
    expect(await repo.listLessonProgress()).toEqual([])
    expect(useProgressStore.getState().lessons).toEqual({})
  })

  it('shows not-found for a lesson that does not exist', async () => {
    renderRoute('/lesson/guitar/C99')
    expect(await screen.findByRole('heading', { name: ro.notFound.title })).toBeInTheDocument()
  })

  it('plays the curriculum outline with stub steps under ?demo, keeping ?demo', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/lesson/mandolin/M12?demo')
    expect(await screen.findByRole('heading', { level: 1, name: 'Coarda Mi' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.common.continue }))
    // Multiple choice is real (E6-05); the steps not built yet are stubs.
    expect(screen.getByRole('radio', { name: 'Da' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: ro.common.close }))
    await user.click(screen.getByRole('button', { name: ro.player.leave }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/instrument/mandolin'))
    expect(router.state.location.search).toBe('?demo')
  })
})
