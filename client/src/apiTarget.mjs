const live = 'https://ranker-ai-backend.onrender.com/api'

// A PR preview must never inherit credentials or a default production API.
// Keep the initial Amplify hostname and both branded domains unchanged.
export function apiTarget(hostname, configured, preview, production) {
  const isPreview = /^(?:pr-\d+[-.].*|.*--.*)\.amplify\.app$/i.test(hostname)
    || /\.vercel\.app$/i.test(hostname) && hostname.includes('-git-')
  if (!isPreview) return configured || (production ? live : 'http://localhost:5000/api')
  return previewTarget(preview)
}

export function previewTarget(preview) {
  let endpoint
  try { endpoint = new URL(preview) } catch { return null }
  if (!endpoint || endpoint.href !== preview || endpoint.protocol !== 'https:' ||
      endpoint.pathname !== '/api' || endpoint.search || endpoint.hash ||
      endpoint.port || endpoint.username || endpoint.password ||
      !/^[a-z0-9-]+\.onrender\.com$/.test(endpoint.hostname) ||
      endpoint.origin === new URL(live).origin) return null
  return preview
}
