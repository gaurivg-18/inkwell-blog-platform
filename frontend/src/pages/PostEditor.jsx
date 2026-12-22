import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import client, { getErrorMessage } from '../api/client.js'
import PostForm from '../components/PostForm.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export default function PostEditor() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const [post, setPost] = useState(null)
  const [loading, setLoading] = useState(isEdit)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [reload, setReload] = useState(0)

  // For edit, load the post first so the form can start with its values.
  useEffect(() => {
    if (!isEdit) {
      return undefined
    }

    let cancelled = false
    setLoading(true)
    setLoadError('')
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
          setLoadError(getErrorMessage(requestError, 'Could not load the post. Please try again.'))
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
  }, [id, isEdit, reload])

  async function handleSubmit(title, content) {
    setSaving(true)
    setSaveError('')

    try {
      const response = isEdit
        ? await client.put(`/posts/${post.id}`, { title, content })
        : await client.post('/posts', { title, content })

      const saved = response.data.post
      navigate(`/posts/${saved.id}`, {
        replace: true,
        state: { notice: isEdit ? 'Post updated' : 'Post created' },
      })
    } catch (requestError) {
      setSaveError(
        getErrorMessage(
          requestError,
          isEdit
            ? 'Could not update the post. Please try again.'
            : 'Could not create the post. Please try again.'
        )
      )
    } finally {
      setSaving(false)
    }
  }

  const header = (
    <header className="page-top">
      <Link className="brand" to="/">inkwell<span>.</span></Link>
      <nav className="nav-links" aria-label="Editor navigation">
        <Link to="/posts">All stories</Link>
        {user ? <Link to="/profile">{user.username}</Link> : null}
      </nav>
    </header>
  )

  if (isEdit && loading) {
    return (
      <main className="container editor-page">
        {header}
        <p className="auth-status posts-status" role="status">Loading post...</p>
      </main>
    )
  }

  if (isEdit && (loadError || !post)) {
    return (
      <main className="container editor-page">
        {header}
        <div className="posts-status">
          <p className="form-error" role="alert">{loadError || 'Post not found'}</p>
          <button className="post-retry" type="button" onClick={() => setReload((value) => value + 1)}>
            Try again
          </button>
          <Link className="post-cancel" to="/posts">&larr; All stories</Link>
        </div>
      </main>
    )
  }

  const notOwner = Boolean(isEdit && post && user && post.author_id !== user.id)

  return (
    <main className="container editor-page">
      {header}

      {notOwner ? (
        <section className="editor-block">
          <p className="eyebrow">NOT YOUR STORY</p>
          <h1>You cannot edit<em>.</em></h1>
          <p className="auth-lead">You can only edit your own posts.</p>
          <div className="profile-actions">
            <Link className="button" to={`/posts/${post.id}`}>Read the post</Link>
            <Link className="post-cancel" to="/posts">All stories</Link>
          </div>
        </section>
      ) : (
        <section className="editor-block">
          <p className="eyebrow">{isEdit ? 'EDIT STORY' : 'NEW STORY'}</p>
          <h1>{isEdit ? 'Revise' : 'Write'}<em>.</em></h1>
          <p className="auth-lead">
            {isEdit
              ? 'Shape your story until it says what you mean.'
              : 'Give your idea a title and let it grow.'}
          </p>
          <PostForm
            key={isEdit ? `post-${post.id}` : 'new'}
            initialTitle={isEdit ? post.title : ''}
            initialContent={isEdit ? post.content : ''}
            submitLabel={isEdit ? 'Save changes' : 'Publish story'}
            busyLabel={isEdit ? 'Saving...' : 'Publishing...'}
            busy={saving}
            error={saveError}
            cancelTo={isEdit ? `/posts/${post.id}` : '/posts'}
            cancelLabel="Cancel"
            onSubmit={handleSubmit}
          />
        </section>
      )}
    </main>
  )
}
