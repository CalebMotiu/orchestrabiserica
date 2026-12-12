import { render, screen } from '@testing-library/react'
import { BottomCta } from './BottomCta'
import { Button } from './Button'

describe('BottomCta', () => {
  it('renders only the button in the default state', () => {
    render(
      <BottomCta>
        <Button block>Go</Button>
      </BottomCta>,
    )
    expect(screen.getByRole('button', { name: 'Go' })).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('announces feedback for correct and incorrect answers', () => {
    const { rerender } = render(
      <BottomCta tone="success" title="Bravo!" message="Corect">
        <Button>Go</Button>
      </BottomCta>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Bravo!Corect')
    rerender(
      <BottomCta tone="error" title="Aproape!">
        <Button>Go</Button>
      </BottomCta>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Aproape!')
  })
})
