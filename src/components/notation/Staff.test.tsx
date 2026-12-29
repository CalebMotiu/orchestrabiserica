import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  C_MAJOR_SCALE,
  EIGHT_MEASURES,
  KEY_OF_D,
  MELODY_WITH_CHORDS,
  RHYTHM_WITH_RESTS,
} from '@/app/routes/dev/staffDemos'
import { parseEvents } from '@/core/rhythm'
import { installCanvasStub } from '@/test/canvasStub'
import type { StaffRenderResult } from './renderStaff'
import { Staff, type StaffProps } from './Staff'

installCanvasStub()

const SHARP = ''
const NATURAL = ''

async function renderStaff(props: StaffProps) {
  let last: StaffRenderResult | undefined
  const utils = render(<Staff width={328} {...props} onRender={(r) => (last = r)} />)
  await waitFor(() =>
    expect(utils.container.querySelector('[data-staff-ready="true"]')).not.toBeNull(),
  )
  const engraving = utils.container.querySelector<SVGSVGElement>('[aria-hidden] > svg')
  return { ...utils, result: () => last, engraving }
}

const texts = (c: HTMLElement, attr: string) =>
  [...c.querySelectorAll(`[${attr}]`)].map((n) => n.textContent)

describe('Staff', () => {
  it('engraves the C major scale with Romanian note names', async () => {
    const { container, engraving } = await renderStaff(C_MAJOR_SCALE)
    expect(screen.getByRole('img', { name: 'Portativ, 2 măsuri' })).toBeInTheDocument()
    expect(engraving?.querySelectorAll('.vf-stavenote')).toHaveLength(8)
    expect(engraving?.querySelector('.vf-clef')).not.toBeNull()
    expect(texts(container, 'data-label')).toEqual([
      'Do',
      'Re',
      'Mi',
      'Fa',
      'Sol',
      'La',
      'Si',
      'Do',
    ])
  })

  it('hides note names when the toggle is off', async () => {
    const { container } = await renderStaff({ ...C_MAJOR_SCALE, showNoteLabels: false })
    expect(container.querySelectorAll('[data-label]')).toHaveLength(0)
  })

  it('engraves rests, dots and a final bar line in 4/4', async () => {
    const { engraving, result } = await renderStaff(RHYTHM_WITH_RESTS)
    expect(result()?.measures).toBe(4)
    expect(engraving?.querySelectorAll('.vf-stavenote')).toHaveLength(
      RHYTHM_WITH_RESTS.events.length,
    )
    expect(engraving?.querySelector('.vf-timesignature')).not.toBeNull()
  })

  it('puts chord symbols above and strum arrows under the guitar melody', async () => {
    const { container } = await renderStaff(MELODY_WITH_CHORDS)
    expect(texts(container, 'data-chord')).toEqual(['G', 'Am', 'D7', 'G'])
    const arrows = texts(container, 'data-arrow')
    expect(arrows).toHaveLength(13)
    expect(arrows.slice(0, 4)).toEqual(['↓', '↑', '↓', '↑'])
  })

  it('E9-03: ghost strokes are drawn as lighter arrows', async () => {
    const { container } = await renderStaff({
      events: parseEvents('G3:8 r:8 G3:8 G3:8 G3:q G3:h'),
      strumArrows: ['down', 'ghostUp', 'down', 'up', null, null],
    })
    const ghost = container.querySelector('[data-arrow="1"]')
    expect(ghost?.getAttribute('data-ghost')).toBe('true')
    expect(ghost?.textContent).toBe('↑')
    expect(Number(ghost?.getAttribute('opacity'))).toBeLessThan(0.5)
    const solid = container.querySelector('[data-arrow="0"]')
    expect(solid?.getAttribute('data-ghost')).toBeNull()
    expect(Number(solid?.getAttribute('opacity'))).toBe(1)
  })

  it('places chords above the staff and arrows below it', async () => {
    const { container, result } = await renderStaff(MELODY_WITH_CHORDS)
    const line = result()?.lines[0]
    const chordY = Number(container.querySelector('[data-chord="0"]')?.getAttribute('y'))
    const arrowY = Number(container.querySelector('[data-arrow="0"]')?.getAttribute('y'))
    expect(chordY).toBeLessThan(line?.staffTop ?? 0)
    expect(arrowY).toBeGreaterThan(line?.staffBottom ?? 0)
  })

  it('writes the key of D in the signature: no ♯ on F♯ and C♯, ♮ on C', async () => {
    const { engraving } = await renderStaff(KEY_OF_D)
    expect(engraving?.querySelector('.vf-keysignature')).not.toBeNull()
    const glyphs = (i: number) => engraving?.querySelector(`.ob-n-${i}`)?.textContent ?? ''
    expect(glyphs(2)).not.toContain(SHARP) // F#4
    expect(glyphs(6)).toContain(NATURAL) // C5
    expect(glyphs(7)).toContain(SHARP) // C#5 after the natural
    expect(engraving?.querySelectorAll('.vf-stavetie').length).toBeGreaterThan(0)
  })

  it('highlights the current note and follows highlightIndex', async () => {
    const { container, engraving, rerender } = await renderStaff({
      ...MELODY_WITH_CHORDS,
      highlightIndex: 2,
    })
    expect(engraving?.querySelector('.ob-n-2')).toHaveClass('ob-staff-hl')
    expect(container.querySelector('[data-highlight="2"]')).not.toBeNull()
    rerender(<Staff width={328} {...MELODY_WITH_CHORDS} highlightIndex={5} />)
    expect(engraving?.querySelector('.ob-n-2')).not.toHaveClass('ob-staff-hl')
    expect(engraving?.querySelector('.ob-n-5')).toHaveClass('ob-staff-hl')
    expect(container.querySelector('[data-highlight="5"]')).not.toBeNull()
  })

  it('reports taps with the event index', async () => {
    const onNoteTap = vi.fn()
    await renderStaff({ ...MELODY_WITH_CHORDS, onNoteTap })
    expect(screen.getByRole('group', { name: /^Portativ/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sol, pătrime, acord G' }))
    // B3 appears twice in bar 1 (indexes 1 and 3).
    const si = screen.getAllByRole('button', { name: 'Si, pătrime' })
    expect(si).toHaveLength(2)
    await userEvent.click(si[1]!)
    expect(onNoteTap.mock.calls.map(([i]) => i)).toEqual([0, 3])
  })

  it('names rests for screen readers', async () => {
    await renderStaff({ ...RHYTHM_WITH_RESTS, onNoteTap: () => {} })
    expect(screen.getAllByRole('button', { name: 'pauză de pătrime' }).length).toBeGreaterThan(0)
  })

  it.each([
    ['C major', C_MAJOR_SCALE],
    ['rhythm', RHYTHM_WITH_RESTS],
    ['melody', MELODY_WITH_CHORDS],
    ['key of D', KEY_OF_D],
    ['8 measures', EIGHT_MEASURES],
  ])('does not overflow a 360 px phone (%s)', async (_, demo) => {
    const { result } = await renderStaff(demo)
    expect(result()?.width).toBeLessThanOrEqual(328)
  })

  it('wraps 8 measures onto several lines and engraves them quickly', async () => {
    const { result } = await renderStaff(EIGHT_MEASURES)
    expect(result()?.measures).toBe(8)
    expect(result()?.lines.length).toBeGreaterThan(1)
    // jsdom is not a phone: this only guards against big regressions. The real
    // < 50 ms check is the timing shown on /dev/instruments on a device.
    expect(result()?.ms).toBeLessThan(250)
  })

  describe('follows the row being sung', () => {
    const scrollBy = vi.fn()
    beforeEach(() => {
      scrollBy.mockClear()
      window.scrollBy = scrollBy as unknown as typeof window.scrollBy
      vi.stubGlobal('matchMedia', () => ({ matches: false }))
      // jsdom has no layout: pretend the staff starts 700 px down a 800 px screen.
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        top: 700,
        bottom: 900,
        height: 200,
        left: 0,
        right: 328,
        width: 328,
        x: 0,
        y: 700,
        toJSON: () => ({}),
      })
    })
    afterEach(() => {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    })

    it('scrolls to a row that is off the screen when the highlight moves onto it', async () => {
      const { rerender, result } = await renderStaff({ ...EIGHT_MEASURES, highlightIndex: 0 })
      const last = (result()?.notes.length ?? 1) - 1
      scrollBy.mockClear()
      rerender(<Staff width={328} {...EIGHT_MEASURES} highlightIndex={last} />)
      await waitFor(() => expect(scrollBy).toHaveBeenCalled())
      const arg = scrollBy.mock.calls.at(-1)?.[0] as ScrollToOptions
      expect(arg.top).toBeGreaterThan(0)
      expect(arg.behavior).toBe('smooth')
    })

    it('jumps instead of gliding when the phone asks for reduced motion', async () => {
      vi.stubGlobal('matchMedia', () => ({ matches: true }))
      await renderStaff({ ...EIGHT_MEASURES, highlightIndex: 5 })
      await waitFor(() => expect(scrollBy).toHaveBeenCalled())
      expect((scrollBy.mock.calls.at(-1)?.[0] as ScrollToOptions).behavior).toBe('auto')
    })

    it('does not scroll a staff with a single row', async () => {
      await renderStaff({ ...C_MAJOR_SCALE, highlightIndex: 6 })
      expect(scrollBy).not.toHaveBeenCalled()
    })
  })
})
