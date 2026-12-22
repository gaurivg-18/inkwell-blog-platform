import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[a-z0-9_]+$/
const USERNAME_MIN = 3
const USERNAME_MAX = 50
const EMAIL_MAX = 255
const PASSWORD_MIN = 8
const PASSWORD_MAX_BYTES = 72

function validate(username, email, password) {
  const cleanUsername = username.trim().toLowerCase()
  const cleanEmail = email.trim().toLowerCase()

  if (cleanUsername.length < USERNAME_MIN || cleanUsername.length > USERNAME_MAX) {
    return `Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters`
  }

  if (!USERNAME_PATTERN.test(cleanUsername)) {
    return 'Username can use only letters, numbers and underscores'
  }

  if (cleanEmail.length > EMAIL_MAX || !EMAIL_PATTERN.test(cleanEmail)) {
    return 'Please enter a valid email address'
  }

  if (password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters`
  }

  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return `Password must be ${PASSWORD_MAX_BYTES} bytes or fewer`
  }

  return ''
}

export default function Register() {
  const { user, loading, register } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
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

    const cleanUsername = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()

    if (!cleanUsername || !cleanEmail || !password) {
      setError('Username, email and password are required')
      return
    }

    const validationError = validate(cleanUsername, cleanEmail, password)

    if (validationError) {
      setError(validationError)
      return
    }

    setError('')
    setSubmitting(true)

    try {
      await register(cleanUsername, cleanEmail, password)
      navigate('/profile', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not create the account. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="container auth-page">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <p className="eyebrow">JOIN INKWELL</p>
      <h1>Start writing<em>.</em></h1>
      <p className="auth-lead">Create your account and make space for your ideas.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error ? <p className="form-error" role="alert">{error}</p> : null}

        <div className="field">
          <label htmlFor="register-username">Username</label>
          <input
            id="register-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            disabled={submitting}
          />
          <span className="field-hint">3 to 50 characters. Letters, numbers and underscores.</span>
        </div>

        <div className="field">
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={submitting}
          />
        </div>

        <div className="field">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={submitting}
          />
          <span className="field-hint">At least 8 characters.</span>
        </div>

        <button className="button auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="auth-alt">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </main>
  )
}
