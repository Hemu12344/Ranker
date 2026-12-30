import axios from 'axios'
import { usableToken, sameSession, shouldExpireSession } from '../../sessionPolicy.mjs'

const api = axios.create({
baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? 'https://ranker-ai-backend.onrender.com/api' : 'http://localhost:5000/api'),
timeout: 30000,
headers: {
'Content-Type': 'application/json',
},
})

api.interceptors.request.use((config) => {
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
