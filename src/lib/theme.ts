import { useEffect, useState } from 'react'

export type ZentroTheme = 'light' | 'dark'

const STORAGE_KEY = 'zentro:theme'
const EVENT_NAME = 'zentro:theme-change'

export function storedTheme(): ZentroTheme {
  if (typeof window === 'undefined') return 'light'
  return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
}

export function applyTheme(theme: ZentroTheme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
  window.localStorage.setItem(STORAGE_KEY, theme)
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: theme }))
}

export function initializeTheme() {
  applyTheme(storedTheme())
}

export function useTheme() {
  const [theme, setThemeState] = useState<ZentroTheme>(storedTheme)
  useEffect(() => {
    const sync = (event: Event) => {
      const next = (event as CustomEvent<ZentroTheme>).detail || storedTheme()
      setThemeState(next)
    }
    const storage = () => setThemeState(storedTheme())
    window.addEventListener(EVENT_NAME, sync)
    window.addEventListener('storage', storage)
    return () => {
      window.removeEventListener(EVENT_NAME, sync)
      window.removeEventListener('storage', storage)
    }
  }, [])
  const setTheme = (next: ZentroTheme) => {
    applyTheme(next)
    setThemeState(next)
  }
  return { theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
