import { render, screen } from '@testing-library/react'
import { StreakChip, XpChip } from './Chips'

describe('XpChip and StreakChip', () => {
  it('formats XP totals with a thin-space thousands separator', () => {
    const { container } = render(
      <>
        <XpChip xp={1240} />
        <XpChip xp={15} gained />
      </>,
    )
    expect(container).toHaveTextContent('1\u202F240 XP', { normalizeWhitespace: false })
    expect(container).toHaveTextContent('+15 XP')
  })

  it('pluralises streak days in Romanian', () => {
    render(
      <>
        <StreakChip days={1} />
        <StreakChip days={7} />
        <StreakChip days={21} />
      </>,
    )
    expect(screen.getByText('1 zi')).toBeInTheDocument()
    expect(screen.getByText('7 zile')).toBeInTheDocument()
    expect(screen.getByLabelText('Seria: 21 de zile la rând')).toBeInTheDocument()
  })
})
