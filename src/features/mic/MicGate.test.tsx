import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import { createMicInput, type MicDeps, type MicPermission } from './input'
import { MicGate } from './MicGate'
import { detectPlatform } from './platform'

const named = (name: string) => Object.assign(new Error(name), { name })

function fakeMic(getUserMedia: MicDeps['getUserMedia'], permission: MicPermission = 'prompt') {
  const track = { stopped: false, stop: vi.fn(), addEventListener: vi.fn() }
  const deps: MicDeps = {
    secure: () => true,
    getUserMedia,
    context: () => ({ sampleRate: 48000, currentTime: 0 }) as AudioContext,
    unlock: vi.fn(),
    setSession: vi.fn(),
    connect: () => Promise.resolve({ analyser: null, disconnect: vi.fn() }),
    queryPermission: () => Promise.resolve(permission),
  }
  return { mic: createMicInput(deps), track }
}

const stream = (track: { stop(): void; addEventListener(): void }) =>
  ({ getTracks: () => [track] }) as unknown as MediaStream

describe('MicGate (E7-01)', () => {
  it('explains before the browser asks, then shows the exercise once allowed', async () => {
    const { mic, track } = fakeMic(() => Promise.resolve(stream(track)))
    const getUserMedia = vi.spyOn(mic, 'start')
    render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    expect(screen.getByRole('heading', { name: ro.mic.permissionTitle })).toBeInTheDocument()
    expect(screen.getByText(ro.mic.permissionText)).toBeInTheDocument()
    expect(getUserMedia).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    expect(await screen.findByText('exercițiul')).toBeInTheDocument()
  })

  it('skips the explainer when the mic is already allowed', async () => {
    const { mic, track } = fakeMic(() => Promise.resolve(stream(track)), 'granted')
    render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    expect(await screen.findByText('exercițiul')).toBeInTheDocument()
  })

  it('shows how to unblock the mic on Android and iPhone, and retries', async () => {
    let allow = false
    const track = { stop: vi.fn(), addEventListener: vi.fn() }
    const { mic } = fakeMic(() =>
      allow ? Promise.resolve(stream(track)) : Promise.reject(named('NotAllowedError')),
    )
    render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    expect(await screen.findByRole('heading', { name: ro.mic.deniedTitle })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: ro.mic.platforms.android }))
    expect(screen.getByText(ro.mic.deniedSteps.android[0])).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: ro.mic.platforms.ios }))
    expect(screen.getByText(ro.mic.deniedSteps.ios[0])).toBeInTheDocument()
    expect(screen.getByText(ro.mic.askHelp)).toBeInTheDocument()
    allow = true
    await userEvent.click(screen.getByRole('button', { name: ro.mic.retry }))
    expect(await screen.findByText('exercițiul')).toBeInTheDocument()
  })

  it('can go on without the mic when the screen allows it', async () => {
    const onSkip = vi.fn()
    const { mic } = fakeMic(() => Promise.reject(named('NotAllowedError')))
    render(
      <MicGate mic={mic} onSkip={onSkip}>
        <p>exercițiul</p>
      </MicGate>,
    )
    await userEvent.click(screen.getByRole('button', { name: ro.mic.notNow }))
    expect(onSkip).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    await userEvent.click(await screen.findByRole('button', { name: ro.mic.skip }))
    expect(onSkip).toHaveBeenCalledTimes(2)
  })

  it('says when another app holds the mic', async () => {
    const { mic } = fakeMic(() => Promise.reject(named('NotReadableError')))
    render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    expect(await screen.findByText(ro.mic.busyText)).toBeInTheDocument()
  })

  it('says why the mic cannot work on this device', async () => {
    const { mic } = fakeMic(undefined)
    render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    expect(await screen.findByText(ro.mic.unsupported.noApi)).toBeInTheDocument()
  })

  it('turns the mic off when the screen is left', async () => {
    const track = { stop: vi.fn(), addEventListener: vi.fn() }
    const { mic } = fakeMic(() => Promise.resolve(stream(track)))
    const { unmount } = render(
      <MicGate mic={mic}>
        <p>exercițiul</p>
      </MicGate>,
    )
    await userEvent.click(screen.getByRole('button', { name: ro.mic.start }))
    await screen.findByText('exercițiul')
    unmount()
    await waitFor(() => expect(track.stop).toHaveBeenCalled())
    expect(mic.state().status).toBe('idle')
  })
})

describe('platform', () => {
  it('tells iPhone (and iPad) from Android', () => {
    expect(
      detectPlatform({ userAgent: 'Mozilla (iPhone; CPU iPhone OS 17_0)', maxTouchPoints: 5 }),
    ).toBe('ios')
    expect(
      detectPlatform({ userAgent: 'Mozilla (Macintosh; Intel Mac OS X)', maxTouchPoints: 5 }),
    ).toBe('ios')
    expect(detectPlatform({ userAgent: 'Mozilla (Linux; Android 14)', maxTouchPoints: 5 })).toBe(
      'android',
    )
  })
})
