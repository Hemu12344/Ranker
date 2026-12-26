// Schedule initial request work after the effect setup, not synchronously
// during it. StrictMode's setup/cleanup/setup cancels the abandoned task.
export function scheduleEffect(setup) {
  let cancelled = false
  let cleanup
  queueMicrotask(() => {
    if (!cancelled) cleanup = setup()
  })
  return () => {
    cancelled = true
    if (typeof cleanup === 'function') cleanup()
  }
}
