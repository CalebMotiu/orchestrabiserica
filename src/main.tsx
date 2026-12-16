import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { installAudioUnlock } from '@/audio/engine'
import { db } from '@/db/db'
import { requestPersistentStorage } from '@/db/persist'
import '@/styles/index.css'

// iOS and Chrome only allow sound after a user gesture: unlock on the first tap.
installAudioUnlock()

// Progress lives only on this device: open the database and ask the browser not to evict it.
void db.open().catch((error: unknown) => console.error('IndexedDB unavailable', error))
void requestPersistentStorage()

if (import.meta.env.DEV) {
  // Dev-only console handle for inspecting progress: `await orchestraDb.repo.getStats()`.
  void import('@/db/repo').then((repo) => {
    Object.assign(globalThis, { orchestraDb: { db, repo } })
  })
}

const root = document.getElementById('root')
if (!root) throw new Error('#root missing in index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
