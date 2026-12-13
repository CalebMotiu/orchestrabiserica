import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/audio/engine', () => ({ getMetronomeOutput: async () => undefined }))

import { BeatDots } from './BeatDots'
import { CountInOverlay } from './CountInOverlay'
import { MetronomePanel } from './MetronomePanel'
import { useMetronomeStore } from './metronomeStore'

afterEach(() => {
  act(() => {
    useMetronomeStore.getState().closePanel()
    useMetronomeStore.getState().configure({ bpm: 80, beatsPerMeasure: 4, accentFirst: true })
    useMetronomeStore.setState({ countIn: null, beat: null, running: false, countInOn: false })
  })
})

describe('BeatDots', () => {
  it('draws one dot per beat and fills the current one', () => {
    const { container } = render(<BeatDots beatsPerMeasure={3} current={1} />)
    expect(container.querySelectorAll('[data-beat]')).toHaveLength(3)
    expect(container.querySelector('[data-on]')?.getAttribute('data-beat')).toBe('1')
    expect(screen.getByRole('img', { name: 'Timpul 2 din 3' })).toBeInTheDocument()
  })

  it('says when the metronome is stopped', () => {
    const { container } = render(<BeatDots beatsPerMeasure={4} current={null} />)
    expect(container.querySelector('[data-on]')).toBeNull()
    expect(screen.getByRole('img', { name: 'Metronom oprit' })).toBeInTheDocument()
  })

  it('draws the accented first dot larger', () => {
    const { container } = render(<BeatDots beatsPerMeasure={4} current={null} />)
    const [first, second] = container.querySelectorAll('[data-beat]')
    expect(first?.className).toContain('size-5')
    expect(second?.className).toContain('size-4')
  })
})

describe('CountInOverlay', () => {
  it('shows the number being heard, big, and the ones still to come', () => {
    render(<CountInOverlay count={3} hint="Prima notă: Mi" />)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Pregătește-te…')
    expect(status).toHaveTextContent('321')
    expect(status).toHaveTextContent('Prima notă: Mi')
  })

  it('is hidden outside the count-in', () => {
    render(<CountInOverlay count={null} />)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('MetronomePanel', () => {
  it('opens the tempo sheet from the floating button', async () => {
    render(<MetronomePanel />)
    await userEvent.click(screen.getByRole('button', { name: 'Metronom' }))
    expect(screen.getByRole('dialog', { name: 'Tempo și metronom' })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /Tempo/ })).toHaveValue('80')
    await userEvent.click(screen.getByRole('button', { name: 'Gata' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('applies a screen tempo and lets the child change it in steps of 5 within 40–200', async () => {
    render(<MetronomePanel bpm={60} beatsPerMeasure={3} />)
    await userEvent.click(screen.getByRole('button', { name: 'Metronom' }))
    expect(screen.getByText('60 BPM')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mai repede' }))
    expect(useMetronomeStore.getState().bpm).toBe(65)
    act(() => useMetronomeStore.getState().setBpm(40))
    expect(screen.getByRole('button', { name: 'Mai încet' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '3/4' })).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('switch', { name: 'Numărătoare înainte (3 timpi)' }),
    ).toBeInTheDocument()
  })

  it('changes the measure and the toggles', async () => {
    render(<MetronomePanel />)
    await userEvent.click(screen.getByRole('button', { name: 'Metronom' }))
    await userEvent.click(screen.getByRole('button', { name: '2/4' }))
    expect(useMetronomeStore.getState().beatsPerMeasure).toBe(2)
    await userEvent.click(screen.getByRole('switch', { name: 'Accent pe primul timp' }))
    expect(useMetronomeStore.getState().accentFirst).toBe(false)
    await userEvent.click(screen.getByRole('switch', { name: 'Numărătoare înainte (2 timpi)' }))
    expect(useMetronomeStore.getState().countInOn).toBe(true)
    await userEvent.click(screen.getByRole('switch', { name: 'Metronom' }))
    expect(useMetronomeStore.getState().clicksOn).toBe(false)
  })

  it('shows the count-in overlay while counting in', () => {
    render(<MetronomePanel />)
    act(() => useMetronomeStore.setState({ countIn: 2 }))
    expect(screen.getByRole('status')).toHaveTextContent('2')
  })

  it('stops the metronome when the screen closes', () => {
    const { unmount } = render(<MetronomePanel />)
    act(() => useMetronomeStore.setState({ running: true }))
    unmount()
    expect(useMetronomeStore.getState().running).toBe(false)
  })
})
