import { Site, useSite } from '../siteState'
import LandingPage from '../src/components/landingPage'
import { useState, useEffect } from 'react'

import { Moon, Sun } from 'lucide-react'
import api from '../src/services/api'
import { useAuth } from '../src/context/authState'
export function SiteProvider({ children }) {
  const [site, set] = useState({ content: { pages: {} } })
  useEffect(() => {
    let active = true
    async function reload() {
      try {
        const { data } = await api.get('/site')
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
  return <Site.Provider value={site}>{children}</Site.Provider>
}
export function Theme() {
  const [light, set] = useState(
    document.documentElement.dataset.theme === 'light',
  )
  return (
    <button
      className="themeButton"
      type="button"
      aria-label={'Switch to ' + (light ? 'dark' : 'light') + ' mode'}
      onClick={() => {
        const t = light ? 'dark' : 'light'
        document.documentElement.dataset.theme = t
        localStorage.setItem('rank-theme', t)
        set(!light)
      }}
    >
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  )
}
export default function Landing() {
  return <LandingPage site={useSite()} auth={useAuth()} Theme={Theme} />
}
