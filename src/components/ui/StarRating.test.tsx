import { render, screen } from '@testing-library/react'
import { StarRating } from './StarRating'

describe('StarRating', () => {
  it.each([0, 1, 2, 3])('shows %d earned stars', (n) => {
    const { container } = render(<StarRating value={n} />)
    expect(screen.getByRole('img', { name: `${n} din 3 stele` })).toBeInTheDocument()
    expect(container.querySelectorAll('[data-earned="true"]')).toHaveLength(n)
  })

  it('animates earned stars one after another', () => {
    const { container } = render(<StarRating value={2} animated />)
    const earned = container.querySelectorAll<HTMLElement>('[data-earned="true"]')
    expect(earned[0]).toHaveClass('animate-star-pop')
    expect(earned[1]?.style.animationDelay).toBe('250ms')
  })
})
