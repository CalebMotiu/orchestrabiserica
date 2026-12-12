import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toast } from './Toast'

describe('Toast', () => {
  it('uses status for info/success and alert for errors', () => {
    render(
      <>
        <Toast tone="success" message="Corect!" />
        <Toast tone="error" message="Nu te aud." />
      </>,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Corect!')
    expect(screen.getByRole('alert')).toHaveTextContent('Nu te aud.')
  })

  it('runs its action and close handlers', async () => {
    const onClick = vi.fn()
    const onClose = vi.fn()
    render(
      <Toast message="Actualizare" action={{ label: 'Reîncarcă', onClick }} onClose={onClose} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Reîncarcă' }))
    await userEvent.click(screen.getByRole('button', { name: 'Închide mesajul' }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })
})
