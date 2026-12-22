import pool from '../config/db.js'

const COMMENT_MAX = 2000
const MAX_ID = 2147483647 // PostgreSQL INTEGER maximum
const ID_PATTERN = /^\d+$/

// Read and check an id route parameter.
// Return a positive integer id, or null when the id is not valid.
function parseId(value) {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
    return null
  }

  const id = Number(value)

  if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_ID) {
    return null
  }

  return id
}

// Check the comment content.
// Return { error } when the input is bad, or { content } when it is good.
function validateCommentInput(body) {
  const { content } = body ?? {}

  if (typeof content !== 'string') {
    return { error: 'Comment content is required' }
  }

  const cleanContent = content.trim()

  if (cleanContent.length === 0 || cleanContent.length > COMMENT_MAX) {
    return { error: `Comment must be 1 to ${COMMENT_MAX} characters` }
  }

  return { content: cleanContent }
}

// Shape of a comment row sent to the client.
// The author part never includes email or password_hash.
function toComment(row) {
  return {
    id: row.id,
    post_id: row.post_id,
    author_id: row.author_id,
    content: row.content,
    created_at: row.created_at,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar_url: row.author_avatar_url,
    },
  }
}

// Columns used by list and create. The users table is joined for the author.
const COMMENT_SELECT = `
  SELECT c.id, c.post_id, c.author_id, c.content, c.created_at,
         u.username AS author_username, u.avatar_url AS author_avatar_url
  FROM comments c
  JOIN users u ON u.id = c.author_id
`

function logError(action, error) {
  console.error(`${action} error:`, error?.code || error?.name || 'Unknown error')
}

async function postExists(id) {
  const result = await pool.query('SELECT 1 FROM posts WHERE id = $1', [id])
  return result.rows.length > 0
}

// GET /api/posts/:postId/comments (public)
export async function listComments(req, res) {
  try {
    const postId = parseId(req.params.postId)

    if (postId === null) {
      return res.status(400).json({ success: false, message: 'Invalid post id' })
    }

    if (!(await postExists(postId))) {
      return res.status(404).json({ success: false, message: 'Post not found' })
    }

    const result = await pool.query(
      `${COMMENT_SELECT} WHERE c.post_id = $1 ORDER BY c.created_at ASC, c.id ASC`,
      [postId]
    )

    return res.status(200).json({
      success: true,
      comments: result.rows.map(toComment),
    })
  } catch (error) {
    logError('List comments', error)

    return res.status(500).json({
      success: false,
      message: 'Could not load comments',
    })
  }
}

// POST /api/posts/:postId/comments (authenticated)
export async function createComment(req, res) {
  try {
    const postId = parseId(req.params.postId)

    if (postId === null) {
      return res.status(400).json({ success: false, message: 'Invalid post id' })
    }

    const input = validateCommentInput(req.body)

    if (input.error) {
      return res.status(400).json({ success: false, message: input.error })
    }

    if (!(await postExists(postId))) {
      return res.status(404).json({ success: false, message: 'Post not found' })
    }

    // The author always comes from the verified token. Ignore author_id in the body.
    const authorId = req.user.id

    const inserted = await pool.query(
      `INSERT INTO comments (post_id, author_id, content)
       VALUES ($1, $2, $3)
       RETURNING id, post_id, author_id, content, created_at`,
      [postId, authorId, input.content]
    )

    const withAuthor = await pool.query(
      `${COMMENT_SELECT} WHERE c.id = $1`,
      [inserted.rows[0].id]
    )

    return res.status(201).json({
      success: true,
      message: 'Comment created',
      comment: toComment(withAuthor.rows[0]),
    })
  } catch (error) {
    // Foreign key error: the post or the user in the token was deleted at the same time.
    if (error?.code === '23503') {
      try {
        const postId = parseId(req.params.postId)

        if (postId !== null && !(await postExists(postId))) {
          return res.status(404).json({ success: false, message: 'Post not found' })
        }
      } catch (checkError) {
        logError('Create comment', checkError)
      }

      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    logError('Create comment', error)

    return res.status(500).json({
      success: false,
      message: 'Could not create the comment',
    })
  }
}

// Find out why an owned delete changed no row.
// Return 404 when the comment does not exist, 403 when it belongs to another user.
async function replyNotChanged(req, res, id) {
  const found = await pool.query(
    'SELECT author_id FROM comments WHERE id = $1',
    [id]
  )

  if (found.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Comment not found' })
  }

  if (found.rows[0].author_id !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'You can only delete your own comments',
    })
  }

  // The comment belonged to this user, so another request deleted it at the same time.
  return res.status(409).json({
    success: false,
    message: 'The comment changed at the same time. Please try again',
  })
}

// DELETE /api/comments/:id (authenticated, author only)
export async function deleteComment(req, res) {
  try {
    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({ success: false, message: 'Invalid comment id' })
    }

    // Ownership is checked inside the DELETE query itself.
    const deleted = await pool.query(
      'DELETE FROM comments WHERE id = $1 AND author_id = $2 RETURNING id',
      [id, req.user.id]
    )

    if (deleted.rows.length === 0) {
      return replyNotChanged(req, res, id)
    }

    return res.status(200).json({
      success: true,
      message: 'Comment deleted',
    })
  } catch (error) {
    logError('Delete comment', error)

    return res.status(500).json({
      success: false,
      message: 'Could not delete the comment',
    })
  }
}
