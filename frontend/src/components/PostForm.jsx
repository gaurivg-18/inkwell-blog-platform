import { useState } from 'react'
import { Link } from 'react-router-dom'

const TITLE_MAX = 200
const CONTENT_MAX = 20000

// Shared form for new posts and post edits.
// The parent page sends the request and passes back any server error.
export default function PostForm({
  initialTitle = '',
  initialContent = '',
  submitLabel = 'Publish story',
  busyLabel = 'Saving...',
  busy = false,
  error = '',
  cancelTo = '/posts',
  cancelLabel = 'Cancel',
  onSubmit,
}) {
  const [title, setTitle] = useState(initialTitle)
  const [content, setContent] = useState(initialContent)
  const [localError, setLocalError] = useState('')

  function handleTitleChange(event) {
    setTitle(event.target.value)
    if (localError) {
      setLocalError('')
    }
  }

  function handleContentChange(event) {
    setContent(event.target.value)
    if (localError) {
      setLocalError('')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const cleanTitle = title.trim()
    const cleanContent = content.trim()

    if (!cleanTitle || !cleanContent) {
      setLocalError('Title and content are required')
      return
    }

    if (cleanTitle.length > TITLE_MAX) {
      setLocalError(`Title must be 1 to ${TITLE_MAX} characters`)
      return
    }

    if (cleanContent.length > CONTENT_MAX) {
      setLocalError(`Content must be 1 to ${CONTENT_MAX} characters`)
      return
    }

    setLocalError('')
    await onSubmit(cleanTitle, cleanContent)
  }

  const message = localError || error

  return (
    <form className="post-form" onSubmit={handleSubmit} noValidate>
      {message ? <p className="form-error" role="alert">{message}</p> : null}

      <div className="field">
        <label htmlFor="post-title">Title</label>
        <input
          id="post-title"
          className="post-title-input"
          type="text"
          value={title}
          onChange={handleTitleChange}
          disabled={busy}
          placeholder="Give your story a title"
        />
        <span className="field-hint">{title.length} / {TITLE_MAX} characters</span>
      </div>

      <div className="field">
        <label htmlFor="post-content">Story</label>
        <textarea
          id="post-content"
          className="post-content-input"
          value={content}
          onChange={handleContentChange}
          disabled={busy}
          rows={18}
          placeholder="Write your story here..."
        />
        <span className="field-hint">{content.length} / {CONTENT_MAX} characters</span>
      </div>

      <div className="post-form-actions">
        <button className="button auth-submit" type="submit" disabled={busy}>
          {busy ? busyLabel : submitLabel}
        </button>
        {busy ? null : <Link className="post-cancel" to={cancelTo}>{cancelLabel}</Link>}
      </div>
    </form>
  )
}
