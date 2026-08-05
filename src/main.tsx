import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AuthRoot from './AuthRoot'
import { ErrorBoundary } from './components/ErrorBoundary'
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import { initializeTheme } from './lib/theme'

initializeTheme()
createRoot(document.getElementById('root')!).render(
  <StrictMode><ErrorBoundary><AuthRoot /></ErrorBoundary></StrictMode>,
)
