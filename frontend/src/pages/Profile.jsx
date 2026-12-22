import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <main className="container auth-page">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <p className="eyebrow">YOUR ACCOUNT</p>
      <h1>{user.username}<em>.</em></h1>
      <p className="auth-lead">{user.email}</p>
      <p className="auth-status">Profile editing comes in the next development stage.</p>
      <div className="profile-actions">
        <button className="button auth-submit" type="button" onClick={handleLogout}>Log out</button>
        <Link to="/">Back home</Link>
      </div>
    </main>
  )
}
