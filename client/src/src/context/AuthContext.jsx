import { AuthContext } from './authState'
import { scheduleEffect } from '../../scheduleEffect.js'
import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import api from '../services/api'



export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    localStorage.removeItem('rankai_token')
    localStorage.removeItem('rankai_onboarding_pending')

    setUser(null)
    setWorkspace(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('rankai_token')

    if (!token || token === 'undefined' || token === 'null') {
      logout()
      setLoading(false)
      return null
    }

    try {
      const response = await api.get('/auth/me', {
        params: { _t: Date.now() },
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      })

      const payload = response.data?.data ?? response.data

      const currentUser = payload?.user ?? null
      const currentWorkspace = payload?.workspace ?? null

      setUser(currentUser)
      setWorkspace(currentWorkspace)

      return currentUser
    } catch (error) {
      console.error(
        'Failed to load authenticated user:',
        error.response?.status || error.message
      )

      logout()
      return null
    } finally {
      setLoading(false)
    }
  }, [logout])

  useEffect(() => scheduleEffect(() => {
    refreshUser()

    const expired = () => {
      logout()
      setLoading(false)
    }

    window.addEventListener(
      'rankai:session-expired',
      expired
    )

    return () => {
      window.removeEventListener(
        'rankai:session-expired',
        expired
      )
    }
  }), [refreshUser, logout])

  const login = async (credentials) => {
    const response = await api.post(
      '/auth/login',
      credentials
    )

    const payload = response.data?.data ?? response.data

    if(payload?.mfaRequired&&payload.challenge)return payload

    if (!payload?.token) {
      throw new Error(
        'Login response did not contain a token.'
      )
    }

    localStorage.setItem('rankai_token', payload.token)

    const currentUser = await refreshUser()

    if (!currentUser) {
      throw new Error(
        'Unable to establish login session.'
      )
    }

    return payload
  }

  const register = async (details) => {
    const response = await api.post(
      '/auth/register',
      details
    )

    const payload = response.data?.data ?? response.data

    if (!payload?.token) {
      throw new Error(
        'Registration response did not contain a token.'
      )
    }

    localStorage.setItem('rankai_token', payload.token)

    localStorage.setItem(
      'rankai_onboarding_pending',
      'true'
    )

    const currentUser = await refreshUser()

    if (!currentUser) {
      throw new Error(
        'Unable to establish registration session.'
      )
    }

    return payload
  }

  const value = {
    user,
    workspace,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}


