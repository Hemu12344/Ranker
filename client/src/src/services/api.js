import axios from 'axios'
import {apiTarget} from '../../apiTarget.mjs'
import { usableToken, sameSession, shouldExpireSession } from '../../sessionPolicy.mjs'

const target = apiTarget(window.location.hostname, import.meta.env.VITE_API_URL,
  import.meta.env.VITE_PREVIEW_API_URL, import.meta.env.PROD)
export const previewOnly = target === null
const api = axios.create({
baseURL: target,
timeout: 30000,
headers: {
'Content-Type': 'application/json',
},
})

api.interceptors.request.use((config) => {
if (previewOnly) throw new axios.CanceledError('Preview API not connected')
const token = localStorage.getItem('rankai_token')

if (config.expectedSession !== undefined && !sameSession(config.expectedSession,token)) {
  throw new axios.CanceledError('Session changed')
}
if (usableToken(token)) {
config.headers.Authorization = `Bearer ${token}`
}

return config
})

api.interceptors.response.use(
(response) => response,
(error) => {
const authorization = error.config?.headers?.get?.('Authorization') ?? error.config?.headers?.Authorization
if (shouldExpireSession({
  status: error.response?.status,
  url: error.config?.url,
  authorization,
  currentToken: localStorage.getItem('rankai_token'),
})) {
  localStorage.removeItem('rankai_token')
  window.dispatchEvent(new Event('rankai:session-expired'))
}
return Promise.reject(error)
},
)

export default api
