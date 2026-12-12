import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL?.trim() || 'http://localhost:5000/api',
  timeout: 10000,
})

export function authorized(token) {
  return { headers: { Authorization: `Bearer ${token}` } }
}

export async function registerAccount(details) {
  await api.post('/auth/register', details)
}

export async function startSession(credentials) {
  const { data: { token } } = await api.post('/auth/login', credentials)
  const { data: { user } } = await api.get('/auth/me', authorized(token))
  return { token, user }
}

export default api
