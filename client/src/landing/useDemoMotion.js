import {useEffect, useState, useSyncExternalStore} from 'react'

// A page preference, never stored with the visitor's account or cookies.
let staticExamples = false
const changes = new EventTarget()
const media = () => window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(notify) {
  const query = media()
  query.addEventListener('change', notify)
  navigator.connection?.addEventListener?.('change', notify)
  changes.addEventListener('change', notify)
  return () => {
    query.removeEventListener('change', notify)
    navigator.connection?.removeEventListener?.('change', notify)
    changes.removeEventListener('change', notify)
  }
}
export function setStaticExamples(enabled) {
  staticExamples = enabled
  changes.dispatchEvent(new Event('change'))
}
const preference = () => media().matches || navigator.connection?.saveData ? 'system' : staticExamples ? 'static' : 'auto'
export function useDemoPreference() {
  return useSyncExternalStore(subscribe, preference, () => 'system')
}

// Never start a second movie just because its parent is mounted below the fold.
export function useDemoMotion(ref) {
  const [visible, setVisible] = useState(false)
  const mode = useDemoPreference()
  useEffect(() => {
    if (!window.IntersectionObserver) return
    let onscreen = false
    const update = () => setVisible(onscreen && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting && entry.intersectionRatio >= .1
      update()
    }, {threshold: [0, .1]})
    observer.observe(ref.current)
    document.addEventListener('visibilitychange', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      observer.disconnect()
    }
  }, [ref])
  return visible && mode === 'auto'
}
