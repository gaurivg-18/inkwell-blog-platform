import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) {
    return (
      <main className="container auth-page">
        <p className="auth-status" role="status">Checking your session...</p>
      </main>
    )
  }

  if (user) {
    return <Navigate to="/profile" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const cleanEmail = email.trim().toLowerCase()

    if (!cleanEmail || !password) {
      setError('Email and password are required')
      return
    }

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Please enter a valid email address')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      await login(cleanEmail, password)
      navigate('/profile', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not log in. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container auth-page">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <p className="eyebrow">WELCOME BACK</p>
      <h1>Log in<em>.</em></h1>
      <p className="auth-lead">Return to your ideas, your drafts, and your space.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error ? <p className="form-error" role="alert">{error}</p> : null}

        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="field">
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
          />
        </div>

        <button className="button auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className="auth-alt">
        New to Inkwell? <Link to="/register">Create an account</Link>
      </p>
    </main>
  )
}
