import { render, screen } from '@testing-library/react'
import { Mascot, MASCOT_MOODS } from './Mascot'
import { ro } from '@/i18n/ro'

describe('Mascot', () => {
  it.each(MASCOT_MOODS)('renders the %s mood with an accessible name', (mood) => {
    render(<Mascot mood={mood} size={64} />)
    const img = screen.getByRole('img', { name: ro.mascot[mood] })
    expect(img).toHaveAttribute('data-mood', mood)
    // Width as given, height follows the 160 × 180 artwork.
    expect(img).toHaveAttribute('width', '64')
    expect(img).toHaveAttribute('height', '72')
  })

  it('shows a different picture for each mood', () => {
    render(
      <>
        {MASCOT_MOODS.map((mood) => (
          <Mascot key={mood} mood={mood} />
        ))}
      </>,
    )
    const sources = screen.getAllByRole('img').map((img) => img.getAttribute('src'))
    expect(sources.every(Boolean)).toBe(true)
    expect(new Set(sources).size).toBe(MASCOT_MOODS.length)
  })
})
