import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { stubState } from '@/test/pwa-register-stub'
import { UpdateToast } from './UpdateToast'

describe('UpdateToast', () => {
  afterEach(() => {
    stubState.needRefresh = false
  })

  it('stays hidden while no update is waiting', () => {
    render(<UpdateToast />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('offers a reload when a new version is waiting', async () => {
    stubState.needRefresh = true
    render(<UpdateToast />)
    expect(screen.getByRole('status')).toHaveTextContent('Actualizare disponibilă — reîncarcă')
    await userEvent.click(screen.getByRole('button', { name: 'Reîncarcă' }))
    expect(stubState.updateServiceWorker).toHaveBeenCalledWith(true)
    await userEvent.click(screen.getByRole('button', { name: 'Închide mesajul' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
