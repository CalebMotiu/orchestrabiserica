import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { StatusMessage } from './StatusMessage'

describe('StatusMessage', () => {
  it('announces politely, or as an alert for errors', () => {
    const { rerender } = render(<StatusMessage message="Se încarcă" />)
    expect(screen.getByRole('status')).toHaveTextContent('Se încarcă')
    rerender(<StatusMessage tone="error" message="Ceva nu merge" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Ceva nu merge')
  })

  it('always offers a way out: a link or a button', async () => {
    const onClick = vi.fn()
    const { rerender } = render(
      <MemoryRouter>
        <StatusMessage message="x" action={{ label: 'Înapoi', to: '/scores' }} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Înapoi' })).toHaveAttribute('href', '/scores')
    rerender(
      <MemoryRouter>
        <StatusMessage message="x" action={{ label: 'Din nou', onClick }} />
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Din nou' }))
    expect(onClick).toHaveBeenCalled()
  })
})
