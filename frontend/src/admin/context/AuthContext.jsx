import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, auth } from '@/lib/api'

const AuthContext = createContext(null)

/*
  Estado de sesión del panel.
  - Al montar, si hay token llama a GET /auth/me.
  - bootError: el servidor no respondió (no es 401) -> se ofrece reintentar sin perder el token.
*/
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setTokenState] = useState(() => auth.getToken())
  const [loading, setLoading] = useState(() => !!auth.getToken())
  const [bootError, setBootError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const t = auth.getToken()
    if (!t) {
      setLoading(false)
      return
    }
    let alive = true
    setLoading(true)
    setBootError(null)
    api
      .get('/auth/me')
      .then((me) => {
        if (alive) setUser(me)
      })
      .catch((err) => {
        if (!alive) return
        if (err?.status === 401 || err?.status === 403) {
          auth.clear()
          setTokenState(null)
          setUser(null)
        } else {
          setBootError(err)
        }
      })
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [attempt])

  const login = useCallback(async (email, password) => {
    auth.clear() // evita que un token caducado dispare 'maat:unauthorized' durante el login
    const res = await api.post('/auth/login', { email, password })
    auth.setToken(res.accessToken)
    setTokenState(res.accessToken)
    setUser(res.user)
    setBootError(null)
    return res.user
  }, [])

  const logout = useCallback(() => {
    auth.clear()
    setTokenState(null)
    setUser(null)
  }, [])

  // Sesión invalidada por el cliente HTTP (401 con token)
  const expire = useCallback(() => {
    setTokenState(null)
    setUser(null)
  }, [])

  const retry = useCallback(() => setAttempt((a) => a + 1), [])

  const value = useMemo(
    () => ({ user, token, loading, bootError, login, logout, expire, retry, setUser, isAdmin: user?.role === 'admin' }),
    [user, token, loading, bootError, login, logout, expire, retry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
