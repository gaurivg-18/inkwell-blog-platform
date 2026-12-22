import { createContext, useContext, useEffect, useState } from 'react'
import client, { clearToken, getToken, saveToken } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // Start in the loading state only when a token exists.
  // The app must check the token before it shows protected pages.
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // Restore the session on startup when a token exists.
  useEffect(() => {
    let cancelled = false
    const token = getToken()

    if (!token) {
      setLoading(false)
      return
    }

    client
      .get('/users/me')
      .then((response) => {
        if (!cancelled) {
          setUser(response.data.user)
        }
      })
      .catch((error) => {
        if (cancelled) {
          return
        }

        // A 401 means the token is bad, expired, or the user is gone.
        // Clear it so the browser does not keep a dead session.
        if (error?.response?.status === 401) {
          clearToken()
          setUser(null)
        }

        // For network errors and server errors, keep the token.
        // The next page load can try again.
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  async function login(email, password) {
    const response = await client.post('/auth/login', { email, password })
    const { user: nextUser, token } = response.data

    saveToken(token)
    setUser(nextUser)
    return nextUser
  }

  async function register(username, email, password) {
    const response = await client.post('/auth/register', { username, email, password })
    const { user: nextUser, token } = response.data

    saveToken(token)
    setUser(nextUser)
    return nextUser
  }

  function logout() {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
