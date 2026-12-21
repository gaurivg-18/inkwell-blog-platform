import pool from '../config/db.js'

const TITLE_MAX = 200
const CONTENT_MAX = 20000
const MAX_POST_ID = 2147483647 // PostgreSQL INTEGER maximum
const ID_PATTERN = /^\d+$/

// Read and check the :id route parameter.
// Return a positive integer id, or null when the id is not valid.
function parsePostId(value) {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) {
    return null
  }

  const id = Number(value)

  if (!Number.isSafeInteger(id) || id <= 0 || id > MAX_POST_ID) {
    return null
  }

  return id
}

// Check title and content for create and update.
// Return { error } when the input is bad, or { title, content } when it is good.
function validatePostInput(body) {
  const { title, content } = body ?? {}

  if (typeof title !== 'string' || typeof content !== 'string') {
    return { error: 'Title and content are required' }
  }

  const cleanTitle = title.trim()
  const cleanContent = content.trim()

  if (cleanTitle.length === 0 || cleanTitle.length > TITLE_MAX) {
    return { error: `Title must be 1 to ${TITLE_MAX} characters` }
  }

  if (cleanContent.length === 0 || cleanContent.length > CONTENT_MAX) {
    return { error: `Content must be 1 to ${CONTENT_MAX} characters` }
  }

  return { title: cleanTitle, content: cleanContent }
}

// Shape of a post row sent to the client.
// The author part never includes email or password_hash.
function toPost(row) {
  return {
    id: row.id,
    author_id: row.author_id,
    title: row.title,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar_url: row.author_avatar_url,
    },
  }
}

// Columns used by list, get and create. The users table is joined for the author.
const POST_SELECT = `
  SELECT p.id, p.author_id, p.title, p.content, p.created_at, p.updated_at,
         u.username AS author_username, u.avatar_url AS author_avatar_url
  FROM posts p
  JOIN users u ON u.id = p.author_id
`

function logError(action, error) {
  console.error(`${action} error:`, error?.code || error?.name || 'Unknown error')
}

// POST /api/posts (authenticated)
export async function createPost(req, res) {
  try {
    const input = validatePostInput(req.body)

    if (input.error) {
      return res.status(400).json({ success: false, message: input.error })
    }

    // The author always comes from the verified token. Ignore author_id in the body.
    const authorId = req.user.id

    const inserted = await pool.query(
      `INSERT INTO posts (author_id, title, content)
       VALUES ($1, $2, $3)
       RETURNING id, author_id, title, content, created_at, updated_at`,
      [authorId, input.title, input.content]
    )

    const row = inserted.rows[0]
    const withAuthor = await pool.query(
      `${POST_SELECT} WHERE p.id = $1`,
      [row.id]
    )

    return res.status(201).json({
      success: true,
      message: 'Post created',
      post: toPost(withAuthor.rows[0]),
    })
  } catch (error) {
    // Foreign key error: the user in the token no longer exists.
    if (error?.code === '23503') {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    logError('Create post', error)

    return res.status(500).json({
      success: false,
      message: 'Could not create the post',
    })
  }
}

// GET /api/posts (public)
export async function listPosts(_req, res) {
  try {
    const result = await pool.query(
      `${POST_SELECT} ORDER BY p.created_at DESC, p.id DESC`
    )

    return res.status(200).json({
      success: true,
      posts: result.rows.map(toPost),
    })
  } catch (error) {
    logError('List posts', error)

    return res.status(500).json({
      success: false,
      message: 'Could not load posts',
    })
  }
}

// GET /api/posts/:id (public)
export async function getPost(req, res) {
  try {
    const id = parsePostId(req.params.id)

    if (id === null) {
      return res.status(400).json({ success: false, message: 'Invalid post id' })
    }

    const result = await pool.query(`${POST_SELECT} WHERE p.id = $1`, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Post not found' })
    }

    return res.status(200).json({
      success: true,
      post: toPost(result.rows[0]),
    })
  } catch (error) {
    logError('Get post', error)

    return res.status(500).json({
      success: false,
      message: 'Could not load the post',
    })
  }
}

// Find out why an owned update or delete changed no row.
// Return 404 when the post does not exist, 403 when it belongs to another user.
async function replyNotChanged(req, res, id, action) {
  const found = await pool.query(
    'SELECT author_id FROM posts WHERE id = $1',
    [id]
  )

  if (found.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'Post not found' })
  }

  if (found.rows[0].author_id !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: `You can only ${action} your own posts`,
    })
  }

  // The post belonged to this user, so another request changed it at the same time.
  // The update or delete query was safe and changed nothing. Ask the client to retry.
  return res.status(409).json({
    success: false,
    message: 'The post changed at the same time. Please try again',
  })
}

// PUT /api/posts/:id (authenticated, author only)
export async function updatePost(req, res) {
  try {
    const id = parsePostId(req.params.id)

    if (id === null) {
      return res.status(400).json({ success: false, message: 'Invalid post id' })
    }

    const input = validatePostInput(req.body)

    if (input.error) {
      return res.status(400).json({ success: false, message: input.error })
    }

    // Ownership is checked inside the UPDATE query itself.
    // The author id in the body is ignored and never changes.
    const updated = await pool.query(
      `WITH updated AS (
         UPDATE posts
         SET title = $1, content = $2, updated_at = NOW()
         WHERE id = $3 AND author_id = $4
         RETURNING id, author_id, title, content, created_at, updated_at
       )
       SELECT up.id, up.author_id, up.title, up.content, up.created_at, up.updated_at,
              u.username AS author_username, u.avatar_url AS author_avatar_url
       FROM updated up
       JOIN users u ON u.id = up.author_id`,
      [input.title, input.content, id, req.user.id]
    )

    if (updated.rows.length === 0) {
      return replyNotChanged(req, res, id, 'edit')
    }

    return res.status(200).json({
      success: true,
      message: 'Post updated',
      post: toPost(updated.rows[0]),
    })
  } catch (error) {
    logError('Update post', error)

    return res.status(500).json({
      success: false,
      message: 'Could not update the post',
    })
  }
}

// DELETE /api/posts/:id (authenticated, author only)
export async function deletePost(req, res) {
  try {
    const id = parsePostId(req.params.id)

    if (id === null) {
      return res.status(400).json({ success: false, message: 'Invalid post id' })
    }

    // Ownership is checked inside the DELETE query itself.
    // Comments on the post are removed by the schema cascade.
    const deleted = await pool.query(
      'DELETE FROM posts WHERE id = $1 AND author_id = $2 RETURNING id',
      [id, req.user.id]
    )

    if (deleted.rows.length === 0) {
      return replyNotChanged(req, res, id, 'delete')
    }

    return res.status(200).json({
      success: true,
      message: 'Post deleted',
    })
  } catch (error) {
    logError('Delete post', error)

    return res.status(500).json({
      success: false,
      message: 'Could not delete the post',
    })
  }
}
