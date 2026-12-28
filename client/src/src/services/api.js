import axios from 'axios'

const api = axios.create({
baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? 'https://ranker-ai-backend.onrender.com/api' : 'http://localhost:5000/api'),
timeout: 30000,
headers: {
'Content-Type': 'application/json',
},
})

api.interceptors.request.use((config) => {
const token = localStorage.getItem('rankai_token')

if (token) {
config.headers.Authorization = `Bearer ${token}`
}

return config
})

api.interceptors.response.use(
(response) => response,
(error) => {
if (error.response?.status === 401) {
const isAuthRequest =
error.config?.url?.includes('/auth/login') ||
error.config?.url?.includes('/auth/google/') ||
error.config?.url?.includes('/auth/register') ||
error.config?.url?.includes('/workspaces/invitations/accept-login')

if (!isAuthRequest) {
localStorage.removeItem('rankai_token')
window.dispatchEvent(new Event('rankai:session-expired'))
}
}

return Promise.reject(error)
},
)

export default api
