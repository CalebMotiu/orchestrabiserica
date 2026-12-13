import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { installAudioUnlock } from '@/audio/engine'
import '@/styles/index.css'

// iOS and Chrome only allow sound after a user gesture: unlock on the first tap.
installAudioUnlock()

const root = document.getElementById('root')
if (!root) throw new Error('#root missing in index.html')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
