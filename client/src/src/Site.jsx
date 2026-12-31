import { Site, useSite } from '../siteState'
import LandingPage from '../src/components/landingPage'
import { createContext, useContext, useState, useEffect } from 'react'

import { Moon, Sun } from 'lucide-react'
import api from '../src/services/api'
import { useAuth } from '../src/context/authState'

const Appearance = createContext(null)

export function SiteProvider({ children }) {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  function applyTheme(next) {
    document.documentElement.dataset.theme = next
    setTheme(next)
  }
  function changeTheme(next) {
    applyTheme(next)
    localStorage.setItem('rank-theme', next)
  }
  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    function followSystem() {
      if (!localStorage.getItem('rank-theme')) applyTheme(system.matches ? 'dark' : 'light')
    }
    system.addEventListener('change', followSystem)
    return () => system.removeEventListener('change', followSystem)
  }, [])

  const [site, set] = useState({ content: { pages: {} } })
  useEffect(() => {
    let active = true
    async function reload() {
      try {
        const { data } = await api.get('/site')
        if (!data?.content?.pages || typeof data.content.pages !== 'object' || Array.isArray(data.content.pages))
          throw new Error('Site settings unavailable')
        if (active) set(data)
      } catch {
        if (active) set((old) => ({ ...old, offline: true }))
      }
    }
    reload()
    const timer = setInterval(reload, 60000)
    window.addEventListener('published', reload)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('published', reload)
    }
  }, [])
  return (
    <Appearance.Provider value={{ theme, changeTheme }}>
      <Site.Provider value={site}>{children}</Site.Provider>
    </Appearance.Provider>
  )
}

export function Theme({ showLabel = false }) {
  const { theme, changeTheme } = useContext(Appearance)
  const light = theme === 'light'
  const next = light ? 'dark' : 'light'
  return (
    <button
      className={showLabel ? 'gb-appearance' : 'themeButton'}
      type="button"
      aria-label={showLabel ? 'Appearance, switch to ' + next + ' mode' : 'Switch to ' + next + ' mode'}
      onClick={() => changeTheme(next)}
    >
      {showLabel && <span>Appearance</span>}
      {light ? <Moon size={18} /> : <Sun size={18} />}
      {showLabel && (light ? 'Dark mode' : 'Light mode')}
    </button>
  )
}
export default function Landing() {
  return <LandingPage site={useSite()} auth={useAuth()} Theme={Theme} />
}
