import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client, { getErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

const COMMENT_MAX = 2000

function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Comments({ postId }) {
  const { user } = useAuth()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const [content, setContent] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [deletingId, setDeletingId] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')

    client
      .get(`/posts/${postId}/comments`)
      .then((response) => {
        if (!cancelled) {
          setComments(Array.isArray(response.data.comments) ? response.data.comments : [])
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(getErrorMessage(requestError, 'Could not load comments. Please try again.'))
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
  }, [postId, reload])

  async function handleSubmit(event) {
    event.preventDefault()

    if (submitting) {
      return
    }

    const cleanContent = content.trim()

    if (cleanContent.length === 0 || cleanContent.length > COMMENT_MAX) {
      setFormError(`Comment must be 1 to ${COMMENT_MAX} characters`)
      return
    }

    setSubmitting(true)
    setFormError('')
    setActionError('')

    try {
      await client.post(`/posts/${postId}/comments`, { content: cleanContent })
      setContent('')
      setReload((value) => value + 1)
    } catch (requestError) {
      setFormError(getErrorMessage(requestError, 'Could not post the comment. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(commentId) {
    if (deletingId !== null) {
      return
    }

    const confirmed = window.confirm('Delete this comment? This cannot be undone.')
    if (!confirmed) {
      return
    }

    setDeletingId(commentId)
    setActionError('')

    try {
      await client.delete(`/comments/${commentId}`)
      setReload((value) => value + 1)
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, 'Could not delete the comment. Please try again.'))
    } finally {
      setDeletingId(null)
    }
  }

  function handleContentChange(event) {
    setContent(event.target.value)
    if (formError) {
      setFormError('')
    }
  }

  return (
    <section className="comments-section" aria-labelledby="comments-heading">
      <div className="comments-head">
        <p className="eyebrow">DISCUSSION</p>
        <h2 id="comments-heading">
          Comments <span className="comment-count">{comments.length}</span>
        </h2>
      </div>

      {user ? (
        <form className="comment-form" onSubmit={handleSubmit} noValidate>
          <label className="comment-label" htmlFor="comment-content">
            Add a comment as {user.username}
          </label>
          {formError ? <p className="form-error" role="alert">{formError}</p> : null}
          <textarea
            id="comment-content"
            className="comment-input"
            value={content}
            onChange={handleContentChange}
            disabled={submitting}
            rows={4}
            placeholder="Share a thought..."
          />
          <div className="comment-form-foot">
            <span className="field-hint">{content.length} / {COMMENT_MAX} characters</span>
            <button className="button auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post comment'}
            </button>
          </div>
        </form>
      ) : (
        <p className="comment-login">
          <Link to="/login">Log in</Link> to join the conversation.
        </p>
      )}

      {actionError ? <p className="form-error comment-action-error" role="alert">{actionError}</p> : null}

      {loading && comments.length === 0 ? (
        <p className="auth-status comment-status" role="status">Loading comments...</p>
      ) : error ? (
        <div className="comments-status">
          <p className="form-error" role="alert">{error}</p>
          <button className="post-retry" type="button" onClick={() => setReload((value) => value + 1)}>
            Try again
          </button>
        </div>
      ) : comments.length === 0 ? (
        <p className="comments-empty">No comments yet. Be the first to share a thought.</p>
      ) : (
        <ul className="comment-list">
          {comments.map((comment) => {
            const isAuthor = Boolean(user && user.id === comment.author_id)
            const isDeleting = deletingId === comment.id

            return (
              <li className="comment-item" key={comment.id}>
                <div className="comment-meta">
                  <span className="comment-author">{comment.author?.username || 'Unknown author'}</span>
                  <span aria-hidden="true">&middot;</span>
                  <time dateTime={comment.created_at}>{formatDateTime(comment.created_at)}</time>
                </div>
                <p className="comment-body">{comment.content}</p>
                {isAuthor ? (
                  <button
                    className="comment-delete"
                    type="button"
                    onClick={() => handleDelete(comment.id)}
                    disabled={deletingId !== null}
                  >
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
