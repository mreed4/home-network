import { useState } from 'react'

const storageKey = 'homefield-theme'

type ThemeState = {
  isDarkMode: boolean
  error: string | null
}

function readTheme(): ThemeState {
  try {
    const savedTheme = localStorage.getItem(storageKey)
    if (savedTheme !== null && savedTheme !== 'dark' && savedTheme !== 'light') {
      return { isDarkMode: false, error: 'Could not load the saved theme: invalid value.' }
    }
    return { isDarkMode: savedTheme === 'dark', error: null }
  } catch {
    return { isDarkMode: false, error: 'Could not load the saved theme from browser storage.' }
  }
}

function useTheme() {
  const [theme, setTheme] = useState(readTheme)

  function toggleTheme() {
    const isDarkMode = !theme.isDarkMode
    try {
      localStorage.setItem(storageKey, isDarkMode ? 'dark' : 'light')
      setTheme({ isDarkMode, error: null })
    } catch {
      setTheme({ isDarkMode, error: 'Could not save the theme to browser storage.' })
    }
  }

  return { isDarkMode: theme.isDarkMode, themeError: theme.error, toggleTheme }
}

export default useTheme
