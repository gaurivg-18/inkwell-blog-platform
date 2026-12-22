import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import client, { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

const SNIPPET_MAX = 180

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

function makeSnippet(text) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= SNIPPET_MAX) {
    return clean
  }
  return `${clean.slice(0, SNIPPET_MAX).trimEnd()}...`
}

export default function Posts() {
  const { user } = useAuth()
  const location = useLocation()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const notice = location.state?.notice

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    client
      .get('/posts')
      .then((response) => {
        if (!cancelled) {
          setPosts(Array.isArray(response.data.posts) ? response.data.posts : [])
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(getErrorMessage(requestError, 'Could not load posts. Please try again.'))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [reload])

  return (
    <main className="container posts-page">
      <header className="page-top">
        <Link className="brand" to="/">inkwell<span>.</span></Link>
        <nav className="nav-links" aria-label="Account">
          {user ? (
            <>
              <Link to="/posts/new">New post</Link>
              <Link to="/profile">{user.username}</Link>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Get started</Link>
            </>
          )}
        </nav>
      </header>

      {notice ? <p className="form-success" role="status">{notice}</p> : null}

      <section className="posts-head">
        <p className="eyebrow">THE JOURNAL</p>
        <h1>Latest stories<em>.</em></h1>
        <p className="auth-lead">Read what the Inkwell community is writing.</p>
        {user ? (
          <Link className="button" to="/posts/new">
            Write a story <span aria-hidden="true">&rarr;</span>
          </Link>
        ) : (
          <Link className="button" to="/register">
            Start writing <span aria-hidden="true">&rarr;</span>
          </Link>
        )}
      </section>

      {loading ? (
        <p className="auth-status posts-status" role="status">Loading stories...</p>
      ) : error ? (
        <div className="posts-status">
          <p className="form-error" role="alert">{error}</p>
          <button className="post-retry" type="button" onClick={() => setReload((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="posts-empty">
          <h2>No stories yet.</h2>
          <p>The page is quiet for now. Be the first to write something worth sharing.</p>
          {user ? (
            <Link className="button" to="/posts/new">Write a story</Link>
          ) : (
            <Link className="button" to="/register">Start writing</Link>
          )}
        </div>
      ) : (
        <section className="post-list" aria-label="All stories">
          {posts.map((post) => (
            <article className="post-card" key={post.id}>
              <p className="post-meta">
                <span className="author">{post.author?.username || 'Unknown author'}</span>
                <span aria-hidden="true">&middot;</span>
                <span>{formatDate(post.created_at)}</span>
              </p>
              <div className="post-card-body">
                <h2 className="post-card-title">
                  <Link to={`/posts/${post.id}`}>{post.title}</Link>
                </h2>
                <p className="post-snippet">{makeSnippet(post.content)}</p>
                <Link className="post-read" to={`/posts/${post.id}`}>
                  Read story <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      <div className="post-back">
        <Link to="/">&larr; Back home</Link>
      </div>
    </main>
  )
}
