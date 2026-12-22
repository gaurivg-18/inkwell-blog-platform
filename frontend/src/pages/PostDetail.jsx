import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import client, { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import Comments from '../components/Comments.jsx'

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [reload, setReload] = useState(0)
  const notice = location.state?.notice

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setPost(null)

    client
      .get(`/posts/${id}`)
      .then((response) => {
        if (!cancelled) {
          setPost(response.data.post || null)
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(getErrorMessage(requestError, 'Could not load the post. Please try again.'))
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
  }, [id, reload])

  async function handleDelete() {
    const confirmed = window.confirm('Delete this post? This cannot be undone.')
    if (!confirmed) {
      return
    }

    setDeleting(true)
    setDeleteError('')

    try {
      await client.delete(`/posts/${post.id}`)
      navigate('/posts', { replace: true, state: { notice: 'Post deleted' } })
    } catch (requestError) {
      setDeleteError(getErrorMessage(requestError, 'Could not delete the post. Please try again.'))
    } finally {
      setDeleting(false)
    }
  }

  const isOwner = Boolean(user && post && user.id === post.author_id)
  const wasEdited = Boolean(post && post.updated_at && post.updated_at !== post.created_at)

  return (
    <main className="container post-page">
      <header className="page-top">
        <Link className="brand" to="/">inkwell<span>.</span></Link>
        <nav className="nav-links" aria-label="Post navigation">
          <Link to="/posts">All stories</Link>
          {user ? (
            <Link to="/profile">{user.username}</Link>
          ) : (
            <Link to="/login">Log in</Link>
          )}
        </nav>
      </header>

      {notice ? <p className="form-success post-notice" role="status">{notice}</p> : null}

      {loading ? (
        <p className="auth-status posts-status" role="status">Loading post...</p>
      ) : error || !post ? (
        <div className="posts-status">
          <p className="form-error" role="alert">{error || 'Post not found'}</p>
          <button className="post-retry" type="button" onClick={() => setReload((value) => value + 1)}>
            Try again
          </button>
          <Link className="post-cancel" to="/posts">&larr; All stories</Link>
        </div>
      ) : (
        <>
        <article className="post-article">
          <p className="post-meta">
            <span className="author">{post.author?.username || 'Unknown author'}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{formatDate(post.created_at)}</span>
            {wasEdited ? (
              <>
                <span aria-hidden="true">&middot;</span>
                <span>Updated {formatDate(post.updated_at)}</span>
              </>
            ) : null}
          </p>
          <h1>{post.title}</h1>
          <div className="post-content">{post.content}</div>

          {deleteError ? <p className="form-error post-delete-error" role="alert">{deleteError}</p> : null}

          {isOwner ? (
            <div className="post-actions">
              <Link className="button" to={`/posts/${post.id}/edit`}>Edit post</Link>
              <button className="post-delete" type="button" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete post'}
              </button>
            </div>
          ) : null}
        </article>
        <Comments postId={post.id} />
        </>
      )}

      <div className="post-back">
        <Link to="/posts">&larr; All stories</Link>
      </div>
    </main>
  )
}
