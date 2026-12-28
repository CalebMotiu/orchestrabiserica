import { renderHook } from '@testing-library/react'
import { applyShortcut, shortcutFor, useWakeLock } from './projectionControls'
import type { ScoreTransport } from './transport'

const key = (key: string, code = '') => shortcutFor({ key, code })

describe('projection controls (E10-08)', () => {
  it('maps the conductor shortcuts', () => {
    expect(key(' ', 'Space')).toEqual({ type: 'toggle' })
    expect(key('ArrowUp')).toEqual({ type: 'tempo', delta: 5 })
    expect(key('ArrowDown')).toEqual({ type: 'tempo', delta: -5 })
    expect(key('ArrowRight')).toEqual({ type: 'measure', delta: 1 })
    expect(key('ArrowLeft')).toEqual({ type: 'measure', delta: -1 })
    expect(key('r')).toEqual({ type: 'restart' })
    expect(key('R')).toEqual({ type: 'restart' })
    expect(key('x')).toBeNull()
  })

  it('applies them to the transport', () => {
    const transport = {
      toggle: vi.fn(() => Promise.resolve()),
      setPercent: vi.fn(),
      seekMeasure: vi.fn(),
      restart: vi.fn(),
      getState: () => ({ percent: 100 }),
    } as unknown as ScoreTransport
    applyShortcut({ type: 'toggle' }, transport, () => 4)
    applyShortcut({ type: 'tempo', delta: 5 }, transport, () => 4)
    applyShortcut({ type: 'measure', delta: -1 }, transport, () => 4)
    applyShortcut({ type: 'restart' }, transport, () => 4)
    expect(transport.toggle).toHaveBeenCalled()
    expect(transport.setPercent).toHaveBeenCalledWith(105)
    expect(transport.seekMeasure).toHaveBeenCalledWith(3)
    expect(transport.restart).toHaveBeenCalled()
  })

  it('holds the screen awake while playing and lets go when it stops', async () => {
    const release = vi.fn(() => Promise.resolve())
    const request = vi.fn(() => Promise.resolve({ release }))
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
    const { rerender, unmount } = renderHook(({ on }) => useWakeLock(on), {
      initialProps: { on: false },
    })
    expect(request).not.toHaveBeenCalled()
    rerender({ on: true })
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    rerender({ on: false })
    await vi.waitFor(() => expect(release).toHaveBeenCalled())
    unmount()
    Reflect.deleteProperty(navigator, 'wakeLock')
  })

  it('does nothing where the wake lock does not exist', () => {
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
  })
})
