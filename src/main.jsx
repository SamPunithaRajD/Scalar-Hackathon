import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppShell } from './app/Shell.jsx'
import { Landing } from './landing/Landing.jsx'
import { MotionPreference } from './motion/preference.jsx'
import './styles.css'

function Root() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  return path === '/app' ? <AppShell /> : <Landing />
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionPreference>
      <Root />
    </MotionPreference>
  </StrictMode>,
)
