import { parseRichText, plainText } from './richText'

describe('rich text', () => {
  it('splits bold spans', () => {
    expect(parseRichText('Pe coarda **La** cânți.')).toEqual([
      { kind: 'text', text: 'Pe coarda ', bold: false },
      { kind: 'text', text: 'La', bold: true },
      { kind: 'text', text: ' cânți.', bold: false },
    ])
  })

  it('turns tokens into music symbols, also inside bold', () => {
    expect(parseRichText('Fa{#} și **Si{b}**, o {q}')).toEqual([
      { kind: 'text', text: 'Fa', bold: false },
      { kind: 'symbol', symbol: '♯', bold: false },
      { kind: 'text', text: ' și ', bold: false },
      { kind: 'text', text: 'Si', bold: true },
      { kind: 'symbol', symbol: '♭', bold: true },
      { kind: 'text', text: ', o ', bold: false },
      { kind: 'symbol', symbol: '♩', bold: false },
    ])
    expect(plainText('{n} {8} {88}')).toBe('♮ ♪ ♫')
  })

  it('leaves unknown tokens and lone asterisks alone', () => {
    expect(plainText('{x} {} a * b')).toBe('{x} {} a * b')
    expect(plainText('**neînchis')).toBe('**neînchis')
  })

  it('handles empty text', () => {
    expect(parseRichText('')).toEqual([])
  })
})
