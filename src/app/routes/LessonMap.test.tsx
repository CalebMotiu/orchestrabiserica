import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { LessonProgress, Stars } from '@/db/db'
import { LessonMapView } from '@/features/lessons/map/LessonMapView'
import { mapScrollKey } from '@/features/lessons/map/useMapScroll'
import { lessonKey, useProgressStore } from '@/features/progress/progressStore'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

vi.mock('@/features/lessons/loader', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/lessons/loader')>()
  const { fixtureImporters } = await import('@/test/courseFixtures')
  return { ...actual, contentLoader: actual.createContentLoader(fixtureImporters) }
})

const INITIAL = useProgressStore.getState()

function setStars(entries: Record<string, Stars>, instrument: 'guitar' | 'mandolin' = 'guitar') {
  const lessons: Record<string, LessonProgress> = {}
  for (const [lessonId, bestStars] of Object.entries(entries)) {
    lessons[lessonKey(instrument, lessonId)] = {
      instrument,
      lessonId,
      bestStars,
      attempts: 1,
      completedAt: bestStars > 0 ? 1 : null,
    }
  }
  useProgressStore.setState({ hydrated: true, lessons })
}

const nodes = () => screen.getAllByRole('button', { name: /^(Recapitulare\. |Examen\. )?Lecția/ })
const node = (n: number) =>
  nodes().find((b) => b.getAttribute('aria-label')?.includes(`Lecția ${n}:`))!

let scrollTo: ReturnType<typeof vi.fn>
let scrollIntoView: ReturnType<typeof vi.fn>

beforeEach(() => {
  scrollTo = vi.fn()
  scrollIntoView = vi.fn()
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo
  Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView']
  sessionStorage.clear()
})

afterEach(() => {
  useProgressStore.setState(INITIAL, true)
})

describe('lesson map', () => {
  it('shows the instrument, every unit and all 45 guitar lessons', async () => {
    setStars({ C1: 3, C2: 2 })
    renderRoute('/instrument/guitar')

    expect(await screen.findByRole('heading', { level: 1, name: ro.instruments.guitar }))
    expect(screen.getByRole('link', { name: ro.common.back })).toHaveAttribute('href', '/')
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(9)
    expect(nodes()).toHaveLength(45)

    const firstUnit = screen.getByRole('region', { name: 'Unitatea de test 1' })
    expect(firstUnit).toHaveTextContent(ro.lessonMap.unit(1))
    expect(firstUnit).toHaveTextContent(ro.lessonMap.unitStats(5, 5, 15))
    expect(screen.getByRole('region', { name: 'Unitatea de test 9' })).toHaveTextContent(
      `${ro.lessonMap.unit(9)} · ${ro.lessonMap.lastUnit}`,
    )
    expect(screen.getByRole('link', { name: ro.explore.link.guitar })).toBeInTheDocument()
  })

  it('marks done, next and not-yet-played lessons, with best stars under each', async () => {
    setStars({ C1: 3, C2: 2 })
    renderRoute('/instrument/guitar')
    await screen.findAllByRole('button', { name: /Lecția 1:/ })

    expect(node(1)).toHaveAttribute('data-status', 'done')
    expect(node(2)).toHaveAttribute('data-status', 'done')
    expect(node(3)).toHaveAttribute('data-status', 'next')
    expect(node(4)).toHaveAttribute('data-status', 'todo')
    expect(screen.getAllByText(ro.lessonMap.next)).toHaveLength(1)
    expect(node(2)).toHaveAccessibleName(ro.lessonMap.node(2, 'Titlu C2', 2))
    expect(node(2).parentElement).toContainElement(
      within(node(2).parentElement!).getByRole('img', { name: ro.rewards.starsOf(2) }),
    )
  })

  it('styles recap and exam lessons differently', async () => {
    renderRoute('/instrument/guitar')
    await screen.findAllByRole('button', { name: /Lecția 1:/ })
    expect(node(5)).toHaveAttribute('data-kind', 'recap')
    expect(node(5)).toHaveAccessibleName(/^Recapitulare\. Lecția 5/)
    expect(node(45)).toHaveAttribute('data-kind', 'exam')
    expect(node(45)).toHaveAccessibleName(/^Examen\. Lecția 45/)
    expect(node(4)).toHaveAttribute('data-kind', 'normal')
  })

  it('opens every lesson, not only the next one, in a sheet that starts it', async () => {
    const user = userEvent.setup()
    setStars({ C1: 2 })
    const { router } = renderRoute('/instrument/guitar')
    await screen.findAllByRole('button', { name: /Lecția 1:/ })

    await user.click(node(6))
    const sheet = screen.getByRole('dialog', { name: 'Titlu C6' })
    expect(sheet).toHaveTextContent(ro.lessonMap.lessonEyebrow(6, ro.instruments.guitar))
    expect(sheet).toHaveTextContent(ro.lessonMap.whatYouLearn)
    expect(sheet).toHaveTextContent('Ce înveți în C6')
    expect(sheet).toHaveTextContent('La microfon în C6')
    expect(sheet).toHaveTextContent(ro.lessonMap.noStarsYet)

    await user.click(within(sheet).getByRole('button', { name: ro.common.start }))
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/lesson/guitar/C6'))
  })

  it('shows best stars, and no mic section for a lesson without one', async () => {
    const user = userEvent.setup()
    setStars({ C2: 2 })
    renderRoute('/instrument/guitar')
    await screen.findAllByRole('button', { name: /Lecția 1:/ })

    await user.click(node(2))
    const sheet = screen.getByRole('dialog', { name: 'Titlu C2' })
    expect(within(sheet).getByRole('img', { name: ro.rewards.starsOf(2) })).toBeInTheDocument()
    expect(sheet).not.toHaveTextContent(ro.lessonMap.noStarsYet)
    expect(sheet).not.toHaveTextContent(ro.lessonMap.micAtTheEnd)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('updates when a lesson is finished, without a reload', async () => {
    renderRoute('/instrument/mandolin')
    await screen.findAllByRole('button', { name: /Lecția 1:/ })
    expect(node(1)).toHaveAttribute('data-status', 'next')

    await act(async () => setStars({ M1: 3 }, 'mandolin'))
    // Under load a router transition can still be settling: wait for the re-render.
    await vi.waitFor(() => expect(node(1)).toHaveAttribute('data-status', 'done'))
    expect(node(2)).toHaveAttribute('data-status', 'next')
    expect(screen.getByRole('region', { name: 'Unitatea de test 1' })).toHaveTextContent(
      ro.lessonMap.unitStats(4, 3, 12),
    )
  })

  describe('scroll position', () => {
    it('centres the next lesson when arriving from home', async () => {
      const user = userEvent.setup()
      setStars({ M1: 3, M2: 3 }, 'mandolin')
      renderRoute('/')
      await user.click(await screen.findByRole('link', { name: /Mandolină/ }))
      await screen.findAllByRole('button', { name: /Lecția 1:/ })
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' })
      expect(scrollIntoView.mock.contexts[0]).toBe(node(3))
      expect(scrollTo).not.toHaveBeenCalled()
    })

    it('restores the saved position when coming back', async () => {
      const user = userEvent.setup()
      const { router } = renderRoute('/instrument/mandolin')
      await screen.findAllByRole('button', { name: /Lecția 1:/ })

      Object.defineProperty(window, 'scrollY', { value: 640, configurable: true })
      window.dispatchEvent(new Event('scroll'))
      await vi.waitFor(() => expect(sessionStorage.getItem(mapScrollKey('mandolin'))).toBe('640'))

      await user.click(node(7))
      await user.click(screen.getByRole('button', { name: ro.common.start }))
      await vi.waitFor(() => expect(router.state.location.pathname).toBe('/lesson/mandolin/M7'))

      scrollTo.mockClear()
      await act(() => router.navigate(-1))
      await screen.findAllByRole('button', { name: /Lecția 1:/ })
      expect(scrollTo).toHaveBeenCalledWith({ top: 640 })
      Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
    })
  })

  it('serves the curriculum outline with ?demo in development', async () => {
    renderRoute('/instrument/mandolin?demo')
    expect(
      await screen.findByRole('region', { name: 'Primele note cu mâna stângă' }),
    ).toBeInTheDocument()
    expect(nodes()).toHaveLength(32)
    expect(node(32)).toHaveAttribute('data-kind', 'exam')
  })
})

it('shows a friendly empty state before an instrument has lessons', async () => {
  const router = createMemoryRouter([
    {
      path: '/',
      element: (
        <LessonMapView instrument="mandolin" course={{ instrument: 'mandolin', units: [] }} />
      ),
    },
  ])
  render(<RouterProvider router={router} />)
  expect(await screen.findByRole('heading', { name: ro.lessonMap.emptyTitle })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: ro.explore.link.mandolin })).toHaveAttribute(
    'href',
    '/explore/mandolin',
  )
})
