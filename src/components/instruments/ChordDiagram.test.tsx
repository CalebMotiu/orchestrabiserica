import { render, screen } from '@testing-library/react'
import { CHORD_SHAPES, shapeFor, type ChordShape } from '@/core/chordShapes'
import { ChordDiagram, TRANSITION_MS } from './ChordDiagram'

const dotAt = (c: HTMLElement, string: number) =>
  c.querySelector<SVGGElement>(`[data-dot][data-string="${string}"]`)

describe('ChordDiagram', () => {
  it.each(CHORD_SHAPES.map((s) => [`${s.symbol} (${s.variant})`, s] as const))(
    'renders %s exactly as the shape says',
    (_, shape: ChordShape) => {
      const { container } = render(<ChordDiagram shape={shape} />)
      expect(screen.getByRole('img', { name: `Acordul ${shape.symbol}` })).toBeInTheDocument()
      expect(container.querySelector('[data-chord-symbol]')?.textContent).toBe(shape.symbol)
      expect(container.querySelector('[data-nut]')).not.toBeNull()

      const b = shape.barre
      shape.frets.forEach((fret, s) => {
        const dot = dotAt(container, s)
        const underBarre = b && fret === b.fret && s >= b.from && s <= b.to
        if (fret === 'x') expect(container.querySelector(`[data-muted="${s}"]`)).not.toBeNull()
        else if (fret === 0) expect(container.querySelector(`[data-open="${s}"]`)).not.toBeNull()
        if (fret === 'x' || fret === 0 || underBarre) {
          expect(dot).toBeNull()
        } else {
          expect(dot?.getAttribute('data-fret')).toBe(String(fret))
          expect(dot?.textContent).toBe(String(shape.fingers[s]))
        }
      })
      expect(container.querySelector('[data-barre]') !== null).toBe(b !== undefined)
    },
  )

  it('labels a high barre with its base fret instead of a nut', () => {
    const { container } = render(<ChordDiagram shape={shapeFor('C#m')!} />)
    expect(screen.getByRole('img', { name: 'Acordul C#m, de la tasta 4' })).toBeInTheDocument()
    expect(container.querySelector('[data-nut]')).toBeNull()
    expect(container.querySelector('[data-base-fret]')?.textContent).toBe('4')
    expect(container.querySelector('[data-barre] text')?.textContent).toBe('1')
  })

  it('shows Romanian string names, low Mi first', () => {
    const { container } = render(<ChordDiagram shape={shapeFor('Am')!} />)
    expect([...container.querySelectorAll('[data-string-name]')].map((n) => n.textContent)).toEqual(
      ['Mi', 'La', 'Re', 'Sol', 'Si', 'Mi'],
    )
  })

  it('hides symbol and names on request', () => {
    const { container } = render(
      <ChordDiagram shape={shapeFor('Am')!} showSymbol={false} showStringNames={false} />,
    )
    expect(container.querySelector('[data-chord-symbol]')).toBeNull()
    expect(container.querySelector('[data-string-name]')).toBeNull()
  })

  describe('chord change transition', () => {
    it('is under 200 ms', () => {
      expect(TRANSITION_MS).toBeLessThan(200)
    })

    it('slides the same finger element to its new place (C → Am)', () => {
      const { container, rerender } = render(<ChordDiagram shape={shapeFor('C')!} />)
      // C: finger 2 on the Re string (index 2) at fret 2.
      const finger2 = container.querySelector<SVGGElement>('[data-dot="f2-0"]')!
      expect(finger2.style.transition).toContain(`transform ${TRANSITION_MS}ms`)
      const before = finger2.style.transform
      rerender(<ChordDiagram shape={shapeFor('Am')!} />)
      // Am: finger 2 is still on Re fret 2, finger 3 moves from La fret 3 to Sol fret 2.
      expect(container.querySelector('[data-dot="f2-0"]')).toBe(finger2)
      expect(finger2.style.transform).toBe(before)
      const finger3 = container.querySelector<SVGGElement>('[data-dot="f3-0"]')!
      expect(finger3.getAttribute('data-string')).toBe('3')
    })

    it('fades out fingers the new chord does not use, keeping the element', () => {
      const { container, rerender } = render(<ChordDiagram shape={shapeFor('G')!} />)
      expect(container.querySelectorAll('[data-dot]')).toHaveLength(3)
      rerender(<ChordDiagram shape={shapeFor('G', 'easy')!} />)
      expect(container.querySelectorAll('[data-dot]')).toHaveLength(1)
      const hidden = [...container.querySelectorAll<SVGGElement>('g[style]')].filter(
        (g) => g.style.opacity === '0',
      )
      expect(hidden).toHaveLength(2)
    })

    it('can be disabled', () => {
      const { container, rerender } = render(
        <ChordDiagram shape={shapeFor('G')!} animate={false} />,
      )
      rerender(<ChordDiagram shape={shapeFor('G', 'easy')!} animate={false} />)
      const groups = [...container.querySelectorAll<SVGGElement>('g[style]')]
      expect(groups.every((g) => g.style.transition === '')).toBe(true)
      expect(groups.some((g) => g.style.opacity === '0')).toBe(false)
    })
  })
})
