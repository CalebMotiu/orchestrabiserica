import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { installAudioUnlock } from '@/audio/engine'
import { db } from '@/db/db'
import { requestPersistentStorage } from '@/db/persist'
import { captureInstallPrompt } from '@/features/pwa/install'
import { hydrateStores } from '@/features/progress/hydrate'
import '@/styles/index.css'

// iOS and Chrome only allow sound after a user gesture: unlock on the first tap.
installAudioUnlock()

// Chrome fires `beforeinstallprompt` early: keep it for the "Instalează" button.
captureInstallPrompt()

// Progress lives only on this device: load it into the stores and ask the browser not to evict it.
void hydrateStores()
void requestPersistentStorage()

if (import.meta.env.DEV) {
  // Dev-only console handle: `orchestraDb.stores.progress.getState().recordLessonAttempt(...)`.
  void Promise.all([
    import('@/db/repo'),
    import('@/features/progress/progressStore'),
    import('@/features/progress/statsStore'),
    import('@/features/progress/settingsStore'),
    import('@/features/progress/badgesStore'),
  ]).then(([repo, progress, stats, settings, badges]) => {
    Object.assign(globalThis, {
      orchestraDb: {
        db,
        repo,
        stores: {
          progress: progress.useProgressStore,
          stats: stats.useStatsStore,
          settings: settings.useSettingsStore,
          badges: badges.useBadgesStore,
        },
      },
    })
  })
}

const root = document.getElementById('root')
if (!root) throw new Error('#root missing in index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
