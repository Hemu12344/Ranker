import { pilotStaging } from './pilotStaging.js'
// Never construct a link containing a secret from the incoming Host or Origin.
function parseOrigin(value) {
  const url = URL.parse(value)
  if (!url || !['https:', 'http:'].includes(url.protocol) ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null
  return url.origin
}

export function browserOrigins(env = process.env) {
  if (pilotStaging(env)) return [env.CLIENT_URL]
  const configured = (env.CLIENT_URL || 'http://localhost:5173').split(',').map(v => parseOrigin(v.trim()))
  return [...new Set([
    ...configured.filter(Boolean),
    'https://www.growbhaya.com',
    'https://growbhaya.com',
    'https://ranker.amplify.app',
    'https://growbhaya.amplify.app',
    'https://growbhaya-b9nwrd.amplify.app',
  ])]
}

export function accountOrigin(env = process.env) {
  // An invalid primary configuration must never send tokens to a secondary host.
  const primary = env.CLIENT_URL?.split(',')[0].trim()
  const origin = primary && parseOrigin(primary)
  if (!origin || (env.NODE_ENV === 'production' && !origin.startsWith('https://'))) {
    throw new Error('Configure a canonical frontend origin in CLIENT_URL.')
  }
  return origin
}
