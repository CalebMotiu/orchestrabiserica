import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Toggle } from './Toggle'

function Harness() {
  const [on, setOn] = useState(false)
  return <Toggle label="Metronom" checked={on} onChange={setOn} />
}

describe('Toggle', () => {
  it('is a labelled switch that flips on click', async () => {
    render(<Harness />)
    const toggle = screen.getByRole('switch', { name: 'Metronom' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
  })
})
