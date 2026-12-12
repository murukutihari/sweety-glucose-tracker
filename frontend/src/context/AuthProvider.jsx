import { useEffect, useState } from 'react'
import api, { startSession } from '../services/api.js'
import { tokenExpiry } from '../utils/auth.js'
import { AuthContext } from './authContext.js'

const expiredSession = { notice: 'Your session ended. Please sign in again.' }

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({})
  const { token, expiresAt, user, notice } = session

  useEffect(() => {
    if (!token) return

    function expire() {
      setSession(current => current.token === token ? expiredSession : current)
    }

    const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()))
    const authHeader = `Bearer ${token}`
    const handleRejection = api.interceptors.response.use(undefined, error => {
      if (error.response?.status === 401 && error.config?.headers?.get('Authorization') === authHeader) {
        expire()
      }
      return Promise.reject(error)
    })

    return () => {
      window.clearTimeout(timer)
      api.interceptors.response.eject(handleRejection)
    }
  }, [token, expiresAt])

  async function login(credentials) {
    const nextSession = await startSession(credentials)
    const nextExpiry = tokenExpiry(nextSession.token)
    if (nextExpiry <= Date.now()) {
      throw new Error('The session has expired. Please sign in again.')
    }
    setSession({ ...nextSession, expiresAt: nextExpiry })
  }

  function logout() {
    setSession({})
  }

  return <AuthContext.Provider value={{ user, token, notice, login, logout }}>{children}</AuthContext.Provider>
}
