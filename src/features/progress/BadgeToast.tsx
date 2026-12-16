/** E5-05 — "Insignă nouă: …!" toast, one badge at a time, over every screen. */
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { Toast } from '@/components/ui/Toast'
import { ro } from '@/i18n/ro'
import { BadgeMedal } from './BadgeMedal'
import { useBadgesStore } from './badgesStore'

/** How long each badge toast stays up. */
export const BADGE_TOAST_MS = 4500

export function BadgeToast() {
  const navigate = useNavigate()
  const current = useBadgesStore((s) => s.toasts[0])
  const dismiss = useBadgesStore((s) => s.dismissToast)

  useEffect(() => {
    if (!current) return
    const timer = setTimeout(dismiss, BADGE_TOAST_MS)
    return () => clearTimeout(timer)
  }, [current, dismiss])

  if (!current) return null

  return (
    <div className="fixed inset-x-4 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+6rem))] z-50 mx-auto flex max-w-md items-center gap-2">
      <BadgeMedal id={current} earned size={44} />
      <Toast
        key={current}
        tone="success"
        className="flex-1"
        message={ro.badges.toast(ro.badges.names[current])}
        action={{
          label: ro.badges.toastAction,
          onClick: () => {
            dismiss()
            navigate('/badges')
          },
        }}
        onClose={dismiss}
      />
    </div>
  )
}
