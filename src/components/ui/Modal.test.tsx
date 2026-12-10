import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BottomSheet, Modal } from './Modal'

describe('Modal / BottomSheet', () => {
  it('renders nothing when closed', () => {
    render(<Modal open={false} onClose={() => {}} title="Titlu" />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('is a labelled dialog that closes with X and Escape', async () => {
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Bravo!">
        Text
      </Modal>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Bravo!' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Închide' }))
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('renders the bottom-sheet variant without a close button when asked', () => {
    render(<BottomSheet open onClose={() => {}} title="Lecția 3" hideClose />)
    expect(screen.getByRole('dialog', { name: 'Lecția 3' })).toHaveClass('rounded-t-xl')
    expect(screen.queryByRole('button', { name: 'Închide' })).not.toBeInTheDocument()
  })
})
