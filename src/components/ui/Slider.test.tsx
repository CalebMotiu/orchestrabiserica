import { fireEvent, render, screen } from '@testing-library/react'
import { Slider } from './Slider'

describe('Slider', () => {
  it('renders a labelled range with value text and marks', () => {
    const onChange = vi.fn()
    render(
      <Slider
        label="Tempo"
        value={80}
        min={40}
        max={160}
        onChange={onChange}
        valueText="80 BPM"
        marks={['Încet', 'Repede']}
      />,
    )
    const slider = screen.getByRole('slider', { name: /Tempo/ })
    expect(slider).toHaveValue('80')
    expect(slider).toHaveAttribute('aria-valuetext', '80 BPM')
    expect(screen.getByText('Încet')).toBeInTheDocument()
    fireEvent.change(slider, { target: { value: '100' } })
    expect(onChange).toHaveBeenCalledWith(100)
  })
})
