import { useCallback, useEffect, useState } from 'react'

function savedUntil(key) {
  if (!key) return 0
  try {
    return Number(sessionStorage.getItem('growbhaya:cooldown:' + key)) || 0
  } catch {
    return 0
  }
}

export function useCooldown(key) {
  const [deadline, setDeadline] = useState(() => savedUntil(key))
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((savedUntil(key) - Date.now()) / 1000)))
  useEffect(() => {
    if (!deadline) return
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setRemaining(seconds)
      if (!seconds) clearInterval(timer)
    }, 250)
    return () => clearInterval(timer)
  }, [deadline])
  useEffect(() => {
    if (!key) return
    const sync = () => {
      const until = savedUntil(key)
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000))
      if (seconds) {
        setDeadline(current => Math.max(current, until))
        setRemaining(current => Math.max(current, seconds))
      }
    }
    window.addEventListener('growbhaya:cooldown', sync)
    return () => window.removeEventListener('growbhaya:cooldown', sync)
  }, [key])
  const start = useCallback(seconds => {
    const until = Math.max(savedUntil(key), Date.now() + seconds * 1000)
    if (key) {
      try {
        sessionStorage.setItem('growbhaya:cooldown:' + key, String(until))
        window.dispatchEvent(new Event('growbhaya:cooldown'))
      } catch { /* Storage is optional. */ }
    }
    setDeadline(current => Math.max(current, until))
    const secondsLeft = Math.max(0, Math.ceil((until - Date.now()) / 1000))
    setRemaining(current => Math.max(current, secondsLeft))
  }, [key])
  return { remaining, start }
}
