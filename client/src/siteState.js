import { createContext, useContext } from 'react'
export const Site = createContext({})
export const useSite = () => useContext(Site)
export const mockOnly =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_MODE === 'true'

export function defaultProviders() {
  if (mockOnly) return ['mock']
  const list = (localStorage.getItem('rankai_providers') || '')
    .split(',')
    .filter((x) => ['gemini', 'openai'].includes(x))
  return list.length ? list : ['gemini']
}
