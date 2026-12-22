import pool from '../config/db.js'

const USERNAME_MIN = 3
const USERNAME_MAX = 50
const BIO_MAX = 500
const AVATAR_URL_MAX = 500
const MAX_ID = 2147483647 // PostgreSQL INTEGER maximum
const ID_PATTERN = /^\d+$/
const USERNAME_PATTERN = /^[a-z0-9_]+$/

// Read and check the :id route parameter.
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

// Shape of a public profile sent to the client.
// Never includes email or password_hash.
function toPublicProfile(row) {
  return {
    id: row.id,
    username: row.username,
    bio: row.bio,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
  }
}

// Shape of the own profile sent to the client.
// Includes email for the account owner. Never includes password_hash.
function toOwnProfile(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    bio: row.bio,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function logError(action, error) {
  console.error(`${action} error:`, error?.code || error?.name || 'Unknown error')
}

// Check the avatar URL value.
// Return { value } when it is good, or { error } when it is bad.
// null and an empty string clear the avatar.
function validateAvatarUrl(value) {
  if (value === null) {
    return { value: null }
  }

  if (typeof value !== 'string') {
    return { error: 'Avatar URL must be a string or null' }
  }

  const cleanUrl = value.trim()

  if (cleanUrl.length === 0) {
    return { value: null }
  }

  if (cleanUrl.length > AVATAR_URL_MAX) {
    return { error: `Avatar URL must be ${AVATAR_URL_MAX} characters or fewer` }
  }

  let parsed

  try {
    parsed = new URL(cleanUrl)
  } catch {
    return { error: 'Avatar URL must be a valid http:// or https:// address' }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { error: 'Avatar URL must be a valid http:// or https:// address' }
  }

  if (parsed.username.length > 0 || parsed.password.length > 0) {
    return { error: 'Avatar URL must not include a username or password' }
  }

  return { value: cleanUrl }
}

// Check the profile fields that are present in the body.
// Return { error } when the input is bad, or { fields } when it is good.
// fields holds only the keys that the client sent. Unknown keys are ignored.
function validateProfileInput(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'At least one profile field is required' }
  }

  const fields = {}

  if (Object.hasOwn(body, 'username')) {
    if (typeof body.username !== 'string') {
      return { error: 'Username must be a string' }
    }

    // Store usernames normalized: trimmed and lowercase.
    const cleanUsername = body.username.trim().toLowerCase()

    if (cleanUsername.length < USERNAME_MIN || cleanUsername.length > USERNAME_MAX) {
      return { error: `Username must be ${USERNAME_MIN} to ${USERNAME_MAX} characters` }
    }

    if (!USERNAME_PATTERN.test(cleanUsername)) {
      return { error: 'Username can use only letters, numbers and underscores' }
    }

    fields.username = cleanUsername
  }

  if (Object.hasOwn(body, 'bio')) {
    if (typeof body.bio !== 'string') {
      return { error: 'Bio must be a string' }
    }

    const cleanBio = body.bio.trim()

    if (cleanBio.length > BIO_MAX) {
      return { error: `Bio must be ${BIO_MAX} characters or fewer` }
    }

    fields.bio = cleanBio
  }

  if (Object.hasOwn(body, 'avatar_url')) {
    const avatar = validateAvatarUrl(body.avatar_url)

    if (avatar.error) {
      return { error: avatar.error }
    }

    fields.avatar_url = avatar.value
  }

  if (Object.keys(fields).length === 0) {
    return { error: 'At least one profile field is required' }
  }

  return { fields }
}

// GET /api/users/:id (public)
export async function getPublicProfile(req, res) {
  try {
    const id = parseId(req.params.id)

    if (id === null) {
      return res.status(400).json({ success: false, message: 'Invalid user id' })
    }

    const result = await pool.query(
      'SELECT id, username, bio, avatar_url, created_at FROM users WHERE id = $1',
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    return res.status(200).json({
      success: true,
      user: toPublicProfile(result.rows[0]),
    })
  } catch (error) {
    logError('Get public profile', error)

    return res.status(500).json({
      success: false,
      message: 'Could not load the profile',
    })
  }
}

// GET /api/users/me (authenticated)
export async function getOwnProfile(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, username, email, bio, avatar_url, created_at, updated_at
       FROM users
       WHERE id = $1`,
      [req.user.id]
    )

    // The token is valid, but the user row no longer exists.
    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    return res.status(200).json({
      success: true,
      user: toOwnProfile(result.rows[0]),
    })
  } catch (error) {
    logError('Get own profile', error)

    return res.status(500).json({
      success: false,
      message: 'Could not load the profile',
    })
  }
}

// PUT /api/users/me (authenticated)
export async function updateOwnProfile(req, res) {
  try {
    const input = validateProfileInput(req.body)

    if (input.error) {
      return res.status(400).json({ success: false, message: input.error })
    }

    const { fields } = input
    const userId = req.user.id

    // Usernames are unique. Check with the normalized lowercase name.
    if (Object.hasOwn(fields, 'username')) {
      const taken = await pool.query(
        'SELECT 1 FROM users WHERE username = $1 AND id <> $2',
        [fields.username, userId]
      )

      if (taken.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Username is already taken',
        })
      }
    }

    // Build the SET clause from a fixed list of columns only.
    // The user id always comes from the verified token, never from the body.
    const setParts = []
    const values = []

    if (Object.hasOwn(fields, 'username')) {
      values.push(fields.username)
      setParts.push(`username = $${values.length}`)
    }

    if (Object.hasOwn(fields, 'bio')) {
      values.push(fields.bio)
      setParts.push(`bio = $${values.length}`)
    }

    if (Object.hasOwn(fields, 'avatar_url')) {
      values.push(fields.avatar_url)
      setParts.push(`avatar_url = $${values.length}`)
    }

    setParts.push('updated_at = NOW()')
    values.push(userId)

    const updated = await pool.query(
      `UPDATE users
       SET ${setParts.join(', ')}
       WHERE id = $${values.length}
       RETURNING id, username, email, bio, avatar_url, created_at, updated_at`,
      values
    )

    // The token is valid, but the user row no longer exists.
    if (updated.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated',
      user: toOwnProfile(updated.rows[0]),
    })
  } catch (error) {
    // Unique violation: another request took the username between the check and the update.
    if (error?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Username is already taken',
      })
    }

    logError('Update profile', error)

    return res.status(500).json({
      success: false,
      message: 'Could not update the profile',
    })
  }
}
