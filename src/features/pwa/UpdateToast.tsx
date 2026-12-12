import { useRegisterSW } from 'virtual:pwa-register/react'
import { Toast } from '@/components/ui/Toast'
import { ro } from '@/i18n/ro'

/** Shows "Actualizare disponibilă — reîncarcă" when a new service worker is waiting. */
export function UpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // Check for a new deploy every hour while the app stays open.
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000)
    },
  })

  if (!needRefresh) return null

  return (
    <div className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-60 mx-auto max-w-md">
      <Toast
        tone="info"
        message={ro.pwa.updateAvailable}
        action={{ label: ro.pwa.reload, onClick: () => void updateServiceWorker(true) }}
        onClose={() => setNeedRefresh(false)}
      />
    </div>
  )
}
