import { render, screen } from '@testing-library/react'
import { ProgressBar } from './ProgressBar'

describe('ProgressBar', () => {
  it('exposes its value to assistive tech', () => {
    render(<ProgressBar value={0.426} label="Lecția 3" />)
    const bar = screen.getByRole('progressbar', { name: 'Lecția 3' })
    expect(bar).toHaveAttribute('aria-valuenow', '43')
  })

  it('clamps out-of-range values', () => {
    render(<ProgressBar value={5} tone="mandolin" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
  })
})
