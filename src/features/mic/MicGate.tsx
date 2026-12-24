/**
 * E7-01 — The screens before the mic listens (docs/design/05 Microfon —
 * permisiune, 05 Microfon blocat — ajutor):
 * - an explainer before the browser's own prompt ("Pornim microfonul?");
 * - help when the mic is blocked, for Android and iPhone, in the browser or in
 *   the installed app;
 * - a message when the mic cannot work here.
 * Once the mic is on, it shows its children. Leaving the screen stops the mic.
 */
import { useEffect, useState, type ReactNode } from 'react'
import { BottomCta } from '@/components/ui/BottomCta'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Mascot } from '@/components/ui/Mascot'
import { HandTapIcon, LockIcon, MicIcon, MetronomeIcon } from '@/components/ui/icons'
import { ro } from '@/i18n/ro'
import { cn } from '@/lib/cn'
import { micInput, type MicInput } from './input'
import { detectPlatform, isInstalledApp, type Platform } from './platform'
import { useMicState } from './useMic'

export interface MicGateProps {
  children: ReactNode
  /**
   * "Nu acum" / "Continuă fără verificare": go on without the mic. Omitted on
   * screens that make no sense without it (the tuner).
   */
  onSkip?: () => void
  /** Full lesson-screen layout with the bottom bar (default) or compact (tuner). */
  layout?: 'lesson' | 'page'
  mic?: MicInput
}

export function MicGate({ children, onSkip, layout = 'lesson', mic = micInput }: MicGateProps) {
  const { status, problem, errorName } = useMicState(mic)

  // A mic already allowed starts without the explainer.
  useEffect(() => {
    let alive = true
    void mic.permission().then((p) => {
      if (alive && p === 'granted' && mic.state().status === 'idle') void mic.start()
    })
    return () => {
      alive = false
    }
  }, [mic])

  // Leaving the screen turns the mic (and the phone's mic indicator) off.
  useEffect(() => () => mic.stop(), [mic])

  if (status === 'granted') return <>{children}</>

  const start = () => void mic.start()
  if (status === 'denied') {
    return (
      <Blocked
        busy={problem === 'busy'}
        errorName={errorName}
        onRetry={start}
        onSkip={onSkip}
        layout={layout}
      />
    )
  }
  if (status === 'unsupported') {
    return (
      <Shell
        layout={layout}
        actions={
          <>
            <Button block size="lg" onClick={start}>
              <MicIcon size={22} />
              {ro.mic.retry}
            </Button>
            {onSkip && (
              <Button block variant="ghost" onClick={onSkip}>
                {ro.mic.skip}
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <Mascot mood="encouraging" size={96} />
          <h2 className="text-title">{ro.mic.unsupportedTitle}</h2>
          <p className="text-body text-ink-muted">{ro.mic.unsupported[problem ?? 'failed']}</p>
        </div>
      </Shell>
    )
  }
  return <Explainer asking={status === 'asking'} onStart={start} onSkip={onSkip} layout={layout} />
}

function Shell({
  layout,
  actions,
  children,
}: {
  layout: 'lesson' | 'page'
  actions: ReactNode
  children: ReactNode
}) {
  if (layout === 'page') {
    return (
      <div className="flex flex-col gap-5">
        {children}
        <div className="flex flex-col gap-2">{actions}</div>
      </div>
    )
  }
  return (
    <>
      {children}
      <BottomCta>{actions}</BottomCta>
    </>
  )
}

const POINT_ICONS = [LockIcon, HandTapIcon, MetronomeIcon] as const

function Explainer({
  asking,
  onStart,
  onSkip,
  layout,
}: {
  asking: boolean
  onStart(): void
  onSkip?: () => void
  layout: 'lesson' | 'page'
}) {
  return (
    <Shell
      layout={layout}
      actions={
        <>
          <Button block size="lg" onClick={onStart} disabled={asking}>
            <MicIcon size={22} />
            {ro.mic.start}
          </Button>
          {onSkip && (
            <Button block variant="ghost" onClick={onSkip}>
              {ro.mic.notNow}
            </Button>
          )}
        </>
      }
    >
      <section className="flex flex-col items-center gap-4 text-center" data-testid="mic-explainer">
        <div className="relative">
          <Mascot mood="happy" size={layout === 'page' ? 88 : 110} />
          <span className="absolute -right-3 bottom-2 flex size-12 items-center justify-center rounded-pill border-4 border-surface bg-primary text-on-color">
            <MicIcon size={24} />
          </span>
        </div>
        <h2 className="text-title">{ro.mic.permissionTitle}</h2>
        <p className="text-body font-bold">{ro.mic.permissionText}</p>
        <Card className="flex w-full flex-col gap-4 p-4 text-left">
          {ro.mic.permissionPoints.map((point, i) => {
            const Icon = POINT_ICONS[i] ?? LockIcon
            return (
              <p key={point} className="flex items-center gap-3 text-body font-bold">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary">
                  <Icon size={20} />
                </span>
                {point}
              </p>
            )
          })}
        </Card>
        {asking && (
          <p role="status" className="text-small font-bold text-primary">
            {ro.mic.asking}
          </p>
        )}
      </section>
    </Shell>
  )
}

function Blocked({
  busy,
  errorName,
  onRetry,
  onSkip,
  layout,
}: {
  busy: boolean
  errorName: string | null
  onRetry(): void
  onSkip?: () => void
  layout: 'lesson' | 'page'
}) {
  const [platform, setPlatform] = useState<Platform>(detectPlatform)
  const installed = isInstalledApp()
  const key =
    platform === 'ios'
      ? installed
        ? 'iosInstalled'
        : 'ios'
      : installed
        ? 'androidInstalled'
        : 'android'
  return (
    <Shell
      layout={layout}
      actions={
        <>
          <Button block size="lg" onClick={onRetry}>
            <MicIcon size={22} />
            {ro.mic.retry}
          </Button>
          {onSkip && (
            <Button block variant="ghost" onClick={onSkip}>
              {ro.mic.skip}
            </Button>
          )}
        </>
      }
    >
      <section className="flex flex-col gap-4" data-testid="mic-blocked">
        <div className="flex items-start gap-3">
          <Mascot mood="encouraging" size={76} className="shrink-0" />
          <div>
            <h2 className="text-title">{busy ? ro.mic.busyTitle : ro.mic.deniedTitle}</h2>
            <p className="text-body text-ink-muted">{busy ? ro.mic.busyText : ro.mic.deniedText}</p>
          </div>
        </div>
        {!busy && (
          <>
            <div role="tablist" className="flex rounded-lg bg-surface-sunken p-1">
              {(['android', 'ios'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={platform === p}
                  onClick={() => setPlatform(p)}
                  className={cn(
                    'min-h-tap flex-1 rounded-md text-body font-extrabold',
                    platform === p
                      ? 'bg-surface-raised text-primary shadow-card'
                      : 'text-ink-muted',
                  )}
                >
                  {ro.mic.platforms[p]}
                </button>
              ))}
            </div>
            <Card className="p-4">
              <ol className="flex flex-col gap-4">
                {ro.mic.deniedSteps[key].map((text, i) => (
                  <li key={text} className="flex items-start gap-3 text-body font-bold">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-pill bg-primary text-on-color">
                      {i + 1}
                    </span>
                    {text}
                  </li>
                ))}
              </ol>
            </Card>
          </>
        )}
        <p className="rounded-md bg-primary-soft px-4 py-3 text-small font-bold text-primary">
          {ro.mic.askHelp}
        </p>
        {errorName && (
          <p className="text-center text-small text-ink-muted" data-testid="mic-error-name">
            {ro.mic.technicalDetail}: {errorName}
          </p>
        )}
      </section>
    </Shell>
  )
}
