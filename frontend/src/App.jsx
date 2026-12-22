import { Link, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { useAuth } from './context/AuthContext.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Profile from './pages/Profile.jsx'
import Posts from './pages/Posts.jsx'
import PostDetail from './pages/PostDetail.jsx'
import PostEditor from './pages/PostEditor.jsx'

function Home() {
  const { user, logout } = useAuth()

  return (
    <main className="container">
      <nav className="nav">
        <Link className="brand" to="/">inkwell<span>.</span></Link>
        <div className="nav-links">
          <Link to="/posts">Posts</Link>
          {user ? (
            <>
              <Link to="/profile">{user.username}</Link>
              <button className="nav-logout" type="button" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link className="button" to="/register">Get started</Link>
            </>
          )}
        </div>
      </nav>
      <section className="hero">
        <p className="eyebrow">A PLACE FOR IDEAS</p>
        <h1>Stories worth<br /><em>sharing.</em></h1>
        <p className="intro">A thoughtful space to write, discover, and share ideas. Your blog platform starts here.</p>
        <Link className="button" to="/register">Start writing <span aria-hidden="true">&rarr;</span></Link>
      </section>
      <footer>INKWELL &middot; YOUR WORDS, YOUR SPACE</footer>
    </main>
  )
}

function Placeholder({ title }) {
  return (
    <main className="container simple-page">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <h1>{title}</h1>
      <p>This page will be implemented in the next development stage.</p>
      <Link to="/">&larr; Back home</Link>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route path="/posts" element={<Posts />} />
      <Route
        path="/posts/new"
        element={
          <ProtectedRoute>
            <PostEditor />
          </ProtectedRoute>
        }
      />
      <Route path="/posts/:id" element={<PostDetail />} />
      <Route
        path="/posts/:id/edit"
        element={
          <ProtectedRoute>
            <PostEditor />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Placeholder title="Page not found." />} />
    </Routes>
  )
}
