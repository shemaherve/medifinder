import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../services/authApi'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    authApi.me()
      .then(({ user: currentUser }) => { if (active) setUser(currentUser) })
      .catch(() => { if (active) setUser(null) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    signIn: async (credentials) => {
      const result = await authApi.login(credentials)
      setUser(result.user)
      return result.user
    },
    registerPatient: async (details) => {
      const result = await authApi.registerPatient(details)
      setUser(result.user)
      return result.user
    },
    registerPharmacy: async (details) => {
      const result = await authApi.registerPharmacy(details)
      setUser(result.user)
      return result.user
    },
    updateProfile: async (details) => {
      const result = await authApi.updateProfile(details)
      setUser(result.user)
      return result.user
    },
    signOut: async () => {
      try { await authApi.logout() } finally { setUser(null) }
    },
  }), [user, loading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider.')
  return context
}
