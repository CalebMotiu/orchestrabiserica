import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GUITAR_DEMO, MANDOLIN_DEMO } from '@/app/routes/dev/fretboardDemos'
import { firstPositionRange, getInstrumentConfig, pitchAt } from '@/core/instruments'
import { format } from '@/core/pitch'
import { Fretboard } from './Fretboard'

const audio = vi.hoisted(() => ({ playNote: vi.fn(() => Promise.resolve()) }))
vi.mock('@/audio/engine', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/audio/engine')>()),
  playNote: audio.playNote,
}))

const svgOf = (container: HTMLElement) => container.querySelector('svg')!
const markerText = (container: HTMLElement, string: number, fret: number) =>
  container.querySelector(`[data-marker][data-string="${string}"][data-fret="${fret}"] text`)
    ?.textContent

describe('Fretboard', () => {
  it('is labelled in Romanian with the instrument and fret range', () => {
    render(<Fretboard instrument="mandolin" fretRange={[0, 5]} />)
    expect(screen.getByRole('img', { name: 'Grif de mandolină, tastele 0–5' })).toBeInTheDocument()
  })

  it('accepts a config object as well as an id', () => {
    render(<Fretboard instrument={getInstrumentConfig('guitar')} />)
    expect(screen.getByRole('img', { name: 'Grif de chitară, tastele 0–12' })).toBeInTheDocument()
  })

  it('draws mandolin courses as paired lines and guitar strings as single lines', () => {
    const m = render(<Fretboard instrument="mandolin" />)
    expect(m.container.querySelectorAll('[data-course-line]')).toHaveLength(8)
    m.unmount()
    const g = render(<Fretboard instrument="guitar" />)
    expect(g.container.querySelectorAll('[data-course-line]')).toHaveLength(6)
  })

  const namesTopDown = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-string-name]')]
      .sort((a, b) => Number(a.getAttribute('y')) - Number(b.getAttribute('y')))
      .map((n) => n.textContent)

  it('shows Romanian string names from the lowest string (top) down', () => {
    const { container } = render(<Fretboard instrument="guitar" />)
    expect(namesTopDown(container)).toEqual(['Mi', 'La', 'Re', 'Sol', 'Si', 'Mi'])
  })

  it('reads right to left: names and nut on the right, fret numbers growing to the left', () => {
    const { container } = render(<Fretboard instrument="mandolin" fretRange={[0, 6]} />)
    const x = (el: Element | null) => Number(el?.getAttribute('x'))
    const nut = container.querySelector('[data-nut]')
    const name = container.querySelector('[data-string-name]')
    expect(name?.getAttribute('text-anchor')).toBe('end')
    expect(x(name)).toBeGreaterThan(x(nut))
    const numbers = [...container.querySelectorAll('[data-fret-number]')].map((n) => x(n))
    expect(numbers).toEqual([...numbers].sort((a, b) => b - a))
    expect(numbers[0]).toBeLessThan(x(nut))
  })

  it('shows mandolin strings Sol, Re, La, Mi from top to bottom', () => {
    const { container } = render(<Fretboard instrument="mandolin" />)
    expect(namesTopDown(container)).toEqual(['Sol', 'Re', 'La', 'Mi'])
  })

  it('hides string names on request', () => {
    const { container } = render(<Fretboard instrument="guitar" showStringNames={false} />)
    expect(container.querySelectorAll('[data-string-name]')).toHaveLength(0)
  })

  it('numbers the frets in range', () => {
    const { container } = render(<Fretboard instrument="guitar" fretRange={[0, 5]} />)
    expect([...container.querySelectorAll('[data-fret-number]')].map((n) => n.textContent)).toEqual(
      ['1', '2', '3', '4', '5'],
    )
  })

  it('renders markers in every state', () => {
    const { container } = render(<Fretboard {...MANDOLIN_DEMO} />)
    const states = [...container.querySelectorAll('[data-marker]')].map((m) =>
      m.getAttribute('data-state'),
    )
    expect(new Set(states)).toEqual(new Set(['neutral', 'target', 'next', 'correct', 'wrong']))
    expect(container.querySelectorAll('[data-halo]')).toHaveLength(1)
    const wrong = container.querySelector('[data-state="wrong"]')!
    expect(wrong).toHaveClass('text-error')
    expect(wrong.querySelector('text')).toBeNull()
    expect(container.querySelector('[data-state="correct"]')).toHaveClass('text-success')
    expect(container.querySelector('[data-state="neutral"]')).toHaveClass('text-mandolin')
  })

  it("shows a wrong tap's label instead of the × when it has one", () => {
    const { container } = render(
      <Fretboard
        instrument="mandolin"
        markers={[{ string: 3, fret: 2, label: 'Fa♯', state: 'wrong' }]}
      />,
    )
    expect(markerText(container, 3, 2)).toBe('Fa♯')
    expect(container.querySelector('[data-state="wrong"] path')).toBeNull()
  })

  it("highlights a string with the instrument's soft colour", () => {
    const { container, rerender } = render(<Fretboard instrument="mandolin" />)
    expect(container.querySelector('[data-highlight-string]')).toBeNull()
    rerender(<Fretboard instrument="mandolin" highlightString={3} />)
    const band = container.querySelector('[data-highlight-string]')!
    expect(band).toHaveAttribute('data-highlight-string', '3')
    expect(band).toHaveClass('fill-mandolin-soft')
    // The band sits on the string's row.
    const y = Number(band.getAttribute('y')) + Number(band.getAttribute('height')) / 2
    const line = container.querySelector('[data-string="3"] line')!
    expect(y).toBeCloseTo(Number(line.getAttribute('y1')) + 1.8, 0)
  })

  it('shows finger numbers, or note names when showNoteNames is on; labels always win', () => {
    const markers = [
      { string: 3, fret: 2, finger: 2, state: 'neutral' as const },
      { string: 4, fret: 1, finger: 1, label: 'X1', state: 'neutral' as const },
    ]
    const a = render(<Fretboard instrument="guitar" markers={markers} />)
    expect(markerText(a.container, 3, 2)).toBe('2')
    expect(markerText(a.container, 4, 1)).toBe('X1')
    a.unmount()
    const b = render(<Fretboard instrument="guitar" markers={markers} showNoteNames />)
    expect(markerText(b.container, 3, 2)).toBe('La') // guitar Sol string, fret 2
    expect(markerText(b.container, 4, 1)).toBe('X1')
  })

  it('names sharps with Romanian solfège', () => {
    const { container } = render(
      <Fretboard
        instrument="mandolin"
        showNoteNames
        markers={[{ string: 3, fret: 2, state: 'neutral' }]}
      />,
    )
    expect(markerText(container, 3, 2)).toBe('Fa♯')
  })

  it('skips markers outside the drawn range or on missing strings', () => {
    const { container } = render(
      <Fretboard
        instrument="guitar"
        fretRange={[5, 9]}
        markers={[
          { string: 0, fret: 0, state: 'neutral' },
          { string: 0, fret: 3, state: 'neutral' },
          { string: 0, fret: 12, state: 'neutral' },
          { string: 9, fret: 6, state: 'neutral' },
          { string: 0, fret: 7, state: 'neutral' },
        ]}
      />,
    )
    expect(container.querySelectorAll('[data-marker]')).toHaveLength(1)
    expect(container.querySelector('[data-nut]')).toBeNull()
  })

  it('marks open and muted strings left of the nut', () => {
    const { container } = render(<Fretboard {...GUITAR_DEMO} />)
    expect(container.querySelector('[data-nut]')).not.toBeNull()
    expect(
      [...container.querySelectorAll('[data-open]')].map((n) => n.getAttribute('data-open')),
    ).toEqual(['1', '5'])
    expect(
      [...container.querySelectorAll('[data-muted]')].map((n) => n.getAttribute('data-muted')),
    ).toEqual(['0'])
  })

  it('does not overflow a 360 px phone with 12 frets', () => {
    for (const demo of [MANDOLIN_DEMO, GUITAR_DEMO]) {
      const { container, unmount } = render(<Fretboard {...demo} width={328} />)
      expect(Number(svgOf(container).getAttribute('width'))).toBeLessThanOrEqual(328)
      unmount()
    }
  })

  it.each([
    ['mandolin', MANDOLIN_DEMO],
    ['guitar', GUITAR_DEMO],
  ] as const)('matches the %s snapshot', (_, demo) => {
    const { container } = render(<Fretboard {...demo} width={328} />)
    expect(container.firstChild).toMatchSnapshot()
  })

  describe('tapping (E4-02)', () => {
    it('reports string, fret and the sounding pitch', async () => {
      const onTap = vi.fn()
      render(<Fretboard instrument="guitar" fretRange={[0, 5]} onPositionTap={onTap} />)
      expect(
        screen.getByRole('group', { name: 'Grif de chitară, tastele 0–5' }),
      ).toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Coarda Sol, tasta 2' }))
      expect(onTap).toHaveBeenCalledTimes(1)
      const [string, fret, pitch] = onTap.mock.calls[0]!
      expect([string, fret, format(pitch)]).toEqual([3, 2, 'A3'])
    })

    it('reports open strings from the column left of the nut', async () => {
      const onTap = vi.fn()
      render(<Fretboard instrument="mandolin" fretRange={[0, 5]} onPositionTap={onTap} />)
      await userEvent.click(screen.getByRole('button', { name: 'Coarda Re liberă' }))
      expect(format(onTap.mock.calls[0]![2])).toBe('D4')
    })

    it.each(['mandolin', 'guitar'] as const)(
      'returns pitchAt for every position on the %s',
      (id) => {
        const onTap = vi.fn()
        const inst = getInstrumentConfig(id)
        const { container } = render(
          <Fretboard instrument={id} fretRange={[0, 12]} onPositionTap={onTap} />,
        )
        const targets = container.querySelectorAll('[data-tap-string]')
        expect(targets).toHaveLength(inst.strings.length * 13)
        targets.forEach((t) => fireEvent.click(t))
        for (const [string, fret, pitch] of onTap.mock.calls) {
          expect(pitch).toEqual(pitchAt(string, fret, inst))
        }
      },
    )

    it.each([[[0, 5]], [[0, 12]], [[5, 9]]] as const)(
      'gives every target at least 40 × 40 px at 360 px (%j)',
      (range) => {
        const { container } = render(
          <Fretboard instrument="guitar" fretRange={range} onPositionTap={() => {}} width={328} />,
        )
        for (const t of container.querySelectorAll('[data-tap-string]')) {
          expect(Number(t.getAttribute('width'))).toBeGreaterThanOrEqual(40)
          expect(Number(t.getAttribute('height'))).toBeGreaterThanOrEqual(40)
        }
      },
    )

    it.each(['mandolin', 'guitar'] as const)(
      'keeps first position on one phone screen with 40 px targets (%s)',
      (id) => {
        const config = getInstrumentConfig(id)
        const { container } = render(
          <Fretboard
            instrument={config}
            fretRange={firstPositionRange(config)}
            onPositionTap={() => {}}
            width={328}
          />,
        )
        expect(Number(svgOf(container).getAttribute('width'))).toBeLessThanOrEqual(328)
        const targets = container.querySelectorAll('[data-tap-string]')
        expect(targets).toHaveLength(config.strings.length * (config.firstPositionFrets + 1))
        for (const t of targets) expect(Number(t.getAttribute('width'))).toBeGreaterThanOrEqual(40)
      },
    )

    it('shows press feedback while the finger is down and briefly after', () => {
      vi.useFakeTimers()
      try {
        const { container } = render(
          <Fretboard instrument="guitar" fretRange={[0, 5]} onPositionTap={() => {}} />,
        )
        const target = screen.getByRole('button', { name: 'Coarda Si, tasta 1' })
        fireEvent.pointerDown(target)
        const halo = container.querySelector('[data-pressed]')
        expect(halo).not.toBeNull()
        fireEvent.pointerUp(target)
        expect(container.querySelector('[data-pressed]')).not.toBeNull()
        act(() => vi.advanceTimersByTime(150))
        expect(container.querySelector('[data-pressed]')).toBeNull()
      } finally {
        vi.useRealTimers()
      }
    })

    it('has no tap targets when not interactive', () => {
      const { container } = render(<Fretboard instrument="guitar" />)
      expect(container.querySelectorAll('[data-tap-string]')).toHaveLength(0)
      expect(screen.queryByRole('button')).toBeNull()
    })
  })

  describe('sound on tap (E4-04)', () => {
    beforeEach(() => audio.playNote.mockClear())

    const lastPitch = () =>
      format((audio.playNote.mock.calls.at(-1) as unknown as [Parameters<typeof format>[0]])[0])

    it('plays the tapped note with the default (piano) sound', async () => {
      render(<Fretboard instrument="mandolin" fretRange={[0, 6]} soundOnTap />)
      await userEvent.click(screen.getByRole('button', { name: 'Coarda Re, tasta 6' }))
      expect(audio.playNote).toHaveBeenCalledTimes(1)
      expect(lastPitch()).toBe('G#4')
      // No voice passed: the engine's default voice (piano) is used.
      expect(audio.playNote.mock.calls[0]).toHaveLength(2)
    })

    it('plays the sounding pitch on guitar and still reports the tap', async () => {
      const onTap = vi.fn()
      render(<Fretboard instrument="guitar" fretRange={[0, 5]} soundOnTap onPositionTap={onTap} />)
      await userEvent.click(screen.getByRole('button', { name: 'Coarda La liberă' }))
      expect(lastPitch()).toBe('A2')
      expect(onTap).toHaveBeenCalledTimes(1)
    })

    it('stays silent without soundOnTap', async () => {
      render(<Fretboard instrument="guitar" fretRange={[0, 5]} onPositionTap={() => {}} />)
      await userEvent.click(screen.getByRole('button', { name: 'Coarda La liberă' }))
      expect(audio.playNote).not.toHaveBeenCalled()
    })
  })
})
