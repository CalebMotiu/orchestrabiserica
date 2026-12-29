import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import { InstallBanner } from './InstallBanner'
import {
  DISMISS_DAYS,
  captureInstallPrompt,
  detectPlatform,
  dismissBanner,
  isDismissed,
  isStandalone,
  resetInstallState,
  shouldShowBanner,
} from './install'

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1'
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'

describe('detectPlatform', () => {
  it('tells iOS Safari, other iOS browsers and the rest apart', () => {
    const base = { platform: 'iPhone', maxTouchPoints: 5 }
    expect(detectPlatform({ ...base, userAgent: IPHONE_SAFARI })).toBe('ios-safari')
    expect(detectPlatform({ ...base, userAgent: IPHONE_CHROME })).toBe('ios-other')
    expect(
      detectPlatform({ userAgent: ANDROID_CHROME, platform: 'Linux armv8l', maxTouchPoints: 5 }),
    ).toBe('other')
  })

  it('treats an iPad that reports itself as a Mac as iOS', () => {
    const macUa = IPHONE_SAFARI.replace('iPhone; CPU iPhone OS', 'Macintosh; Intel Mac OS X')
    expect(detectPlatform({ userAgent: macUa, platform: 'MacIntel', maxTouchPoints: 5 })).toBe(
      'ios-safari',
    )
    expect(detectPlatform({ userAgent: macUa, platform: 'MacIntel', maxTouchPoints: 0 })).toBe(
      'other',
    )
  })
})

describe('isStandalone', () => {
  it('is true for the display-mode media query or iOS navigator.standalone', () => {
    const mq = (on: string) => (q: string) => ({ matches: q.includes(on) })
    expect(isStandalone({ matchMedia: mq('standalone') })).toBe(true)
    expect(isStandalone({ matchMedia: mq('none') })).toBe(false)
    expect(isStandalone({ matchMedia: mq('none'), navigatorStandalone: true })).toBe(true)
    expect(isStandalone({})).toBe(false)
  })
})

describe('dismissal', () => {
  it('hides the banner for a week, then lets it come back', () => {
    const store = new Map<string, string>()
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
    const t0 = 1_700_000_000_000
    expect(isDismissed(t0, storage)).toBe(false)
    dismissBanner(t0, storage)
    expect(isDismissed(t0 + 86_400_000, storage)).toBe(true)
    expect(isDismissed(t0 + DISMISS_DAYS * 86_400_000 + 1, storage)).toBe(false)
  })
})

describe('shouldShowBanner', () => {
  const base = { standalone: false, canPrompt: false, platform: 'other' as const }
  it('needs a way to install', () => {
    expect(shouldShowBanner(base, false)).toBe(false)
    expect(shouldShowBanner({ ...base, canPrompt: true }, false)).toBe(true)
    expect(shouldShowBanner({ ...base, platform: 'ios-safari' }, false)).toBe(true)
    expect(shouldShowBanner({ ...base, platform: 'ios-other' }, false)).toBe(false)
  })
  it('never shows inside the installed app or after "Mai târziu"', () => {
    expect(shouldShowBanner({ ...base, canPrompt: true, standalone: true }, false)).toBe(false)
    expect(shouldShowBanner({ ...base, canPrompt: true }, true)).toBe(false)
  })
})

describe('InstallBanner', () => {
  let stop: () => void
  beforeEach(() => {
    localStorage.clear()
    resetInstallState()
    stop = captureInstallPrompt()
  })
  afterEach(() => {
    stop()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  function fireInstallPrompt(outcome: 'accepted' | 'dismissed' = 'accepted') {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(async () => {}),
      userChoice: Promise.resolve({ outcome }),
    })
    act(() => void window.dispatchEvent(event))
    return event
  }

  it('shows nothing until the browser offers installation', () => {
    render(<InstallBanner />)
    expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull()
  })

  it('offers "Instalează" on Android and calls the browser prompt', async () => {
    const user = userEvent.setup()
    render(<InstallBanner />)
    const event = fireInstallPrompt()
    expect(event.defaultPrevented).toBe(true)
    await user.click(screen.getByRole('button', { name: ro.install.install }))
    expect(event.prompt).toHaveBeenCalledOnce()
    // Accepted: the app counts as installed, so the banner goes away.
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull(),
    )
  })

  it('after a refused prompt the banner waits for the browser to offer again (the event is single-use)', async () => {
    const user = userEvent.setup()
    render(<InstallBanner />)
    fireInstallPrompt('dismissed')
    await user.click(screen.getByRole('button', { name: ro.install.install }))
    expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull()
  })

  it('"Mai târziu" hides it and remembers', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<InstallBanner />)
    fireInstallPrompt()
    await user.click(screen.getByRole('button', { name: ro.install.later }))
    expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull()
    unmount()
    render(<InstallBanner />)
    fireInstallPrompt()
    expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull()
  })

  it('is hidden in the installed app even when the browser offers a prompt', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('standalone') }))
    render(<InstallBanner />)
    fireInstallPrompt()
    expect(screen.queryByRole('region', { name: ro.install.bannerTitle })).toBeNull()
  })

  it('shows the iPhone steps for Safari', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_SAFARI)
    render(<InstallBanner />)
    await user.click(screen.getByRole('button', { name: ro.install.showHow }))
    for (const step of ro.install.iosSteps) expect(screen.getByText(step.title)).toBeTruthy()
  })
})
