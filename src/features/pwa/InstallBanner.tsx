import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Mascot } from '@/components/ui/Mascot'
import { ro } from '@/i18n/ro'
import { InstallHelp } from './InstallHelp'
import {
  dismissBanner,
  isDismissed,
  promptInstall,
  shouldShowBanner,
  useInstallState,
} from './install'

/** Home banner: "Instalează" (Android) or "Arată-mi cum" (iPhone). Never shown in the installed app. */
export function InstallBanner() {
  const state = useInstallState()
  const [dismissed, setDismissed] = useState(() => isDismissed())
  const [helping, setHelping] = useState(false)
  if (!shouldShowBanner(state, dismissed)) return null

  return (
    <>
      <Card className="flex flex-col gap-3 p-4" role="region" aria-label={ro.install.bannerTitle}>
        <div className="flex items-center gap-3">
          <Mascot mood="happy" size={56} />
          <div>
            <p className="text-body-lg font-extrabold">{ro.install.bannerTitle}</p>
            <p className="text-small text-ink-muted">{ro.install.bannerText}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            className="flex-1"
            onClick={() => (state.canPrompt ? void promptInstall() : setHelping(true))}
          >
            {state.canPrompt ? ro.install.install : ro.install.showHow}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              dismissBanner()
              setDismissed(true)
            }}
          >
            {ro.install.later}
          </Button>
        </div>
      </Card>
      <InstallHelp open={helping} onClose={() => setHelping(false)} state={state} />
    </>
  )
}
