import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { AddSquareIcon, CheckIcon, MoreIcon, ShareIcon } from '@/components/ui/icons'
import { ro } from '@/i18n/ro'
import { promptInstall, type InstallState } from './install'

function Steps({
  steps,
  pictures,
}: {
  steps: readonly { title: string; text: string }[]
  pictures: readonly ReactNode[]
}) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, i) => (
        <li key={step.title} className="flex items-center gap-3 rounded-md bg-surface-sunken p-3">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-md bg-surface-raised text-primary shadow-card"
          >
            {pictures[i]}
          </span>
          <span className="flex flex-col">
            <span className="text-caption text-ink-muted uppercase">
              {ro.install.stepNumber(i + 1)}
            </span>
            <span className="text-body font-extrabold">{step.title}</span>
            <span className="text-small text-ink-muted">{step.text}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Step-by-step help: the real prompt on Android, pictures for iPhone, short text elsewhere. */
export function InstallHelp({
  open,
  onClose,
  state,
}: {
  open: boolean
  onClose(): void
  state: InstallState
}) {
  const { platform, canPrompt } = state
  return (
    <Modal open={open} onClose={onClose} title={ro.install.title}>
      <div className="flex flex-col gap-4">
        <p className="text-body text-ink-muted">{ro.install.intro}</p>
        {canPrompt && (
          <Button
            block
            onClick={() => {
              void promptInstall().then((accepted) => accepted && onClose())
            }}
          >
            {ro.install.install}
          </Button>
        )}
        {!canPrompt && platform === 'ios-safari' && (
          <Steps
            steps={ro.install.iosSteps}
            pictures={[
              <ShareIcon key="s" size={30} />,
              <AddSquareIcon key="a" size={30} />,
              <CheckIcon key="c" size={30} />,
            ]}
          />
        )}
        {!canPrompt && platform === 'ios-other' && (
          <p className="text-body font-extrabold">{ro.install.iosOtherBrowser}</p>
        )}
        {!canPrompt && platform === 'other' && (
          <>
            <Steps
              steps={ro.install.androidSteps}
              pictures={[
                <MoreIcon key="m" size={30} />,
                <AddSquareIcon key="a" size={30} />,
                <CheckIcon key="c" size={30} />,
              ]}
            />
            <p className="text-small text-ink-muted">{ro.install.desktopText}</p>
          </>
        )}
      </div>
    </Modal>
  )
}
