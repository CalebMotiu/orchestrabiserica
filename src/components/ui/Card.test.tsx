import { render, screen } from '@testing-library/react'
import { Card } from './Card'

describe('Card', () => {
  it('renders children and interactive styling', () => {
    render(
      <Card interactive data-testid="card">
        Content
      </Card>,
    )
    const card = screen.getByTestId('card')
    expect(card).toHaveTextContent('Content')
    expect(card).toHaveClass('shadow-card', 'cursor-pointer')
  })
})
