import pool from '../config/db.js'
import { hashPassword, comparePassword, MIN_PASSWORD_LENGTH, MAX_PASSWORD_BYTES } from '../utils/hash.js'
import { signToken, assertTokenConfig } from '../utils/token.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[a-z0-9_]+$/

// Shape of the user data we send to the client. Never includes password_hash.
function toSafeUser(row) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    bio: row.bio,
    avatar_url: row.avatar_url,
    created_at: row.created_at,
  }
}

// POST /api/auth/register
export async function register(req, res) {
  try {
    // Check JWT setup before we write to the database.
    assertTokenConfig()

    const { username, email, password } = req.body ?? {}

    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Username, email and password are required',
      })
    }

    const cleanUsername = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()

    if (cleanUsername.length < 3 || cleanUsername.length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Username must be 3 to 50 characters',
      })
    }

    if (!USERNAME_PATTERN.test(cleanUsername)) {
      return res.status(400).json({
        success: false,
        message: 'Username can use only letters, numbers and underscores',
      })
    }

    if (cleanEmail.length > 255 || !EMAIL_PATTERN.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address',
      })
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
      })
    }

    if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
      return res.status(400).json({
        success: false,
        message: `Password must be ${MAX_PASSWORD_BYTES} bytes or fewer`,
      })
    }

    const existing = await pool.query(
      'SELECT username, email FROM users WHERE username = $1 OR email = $2',
      [cleanUsername, cleanEmail]
    )

    if (existing.rows.length > 0) {
      const taken = existing.rows.some((row) => row.email === cleanEmail)
        ? 'Email is already registered'
        : 'Username is already taken'

      return res.status(409).json({ success: false, message: taken })
    }

    const passwordHash = await hashPassword(password)

    const inserted = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, bio, avatar_url, created_at`,
      [cleanUsername, cleanEmail, passwordHash]
    )

    const user = toSafeUser(inserted.rows[0])
    const token = signToken(user.id)

    return res.status(201).json({
      success: true,
      message: 'Account created',
      user,
      token,
    })
  } catch (error) {
    // Unique violation: a duplicate slipped in between the check and the insert.
    if (error?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Username or email is already registered',
      })
    }

    console.error('Register error:', error?.code || error?.name || 'Unknown error')

    // Missing JWT_SECRET is a server setup problem.
    if (error?.message?.startsWith('JWT_SECRET is missing')) {
      return res.status(500).json({ success: false, message: 'Server is not configured correctly' })
    }

    return res.status(500).json({
      success: false,
      message: 'Could not create the account',
    })
  }
}

// POST /api/auth/login
export async function login(req, res) {
  const INVALID_MESSAGE = 'Invalid email or password'

  try {
    assertTokenConfig()

    const { email, password } = req.body ?? {}

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      })
    }

    const cleanEmail = email.trim().toLowerCase()

    const result = await pool.query(
      `SELECT id, username, email, password_hash, bio, avatar_url, created_at
       FROM users
       WHERE email = $1`,
      [cleanEmail]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: INVALID_MESSAGE })
    }

    const row = result.rows[0]
    const passwordOk = await comparePassword(password, row.password_hash)

    if (!passwordOk) {
      return res.status(401).json({ success: false, message: INVALID_MESSAGE })
    }

    const user = toSafeUser(row)
    const token = signToken(user.id)

    return res.status(200).json({
      success: true,
      message: 'Logged in',
      user,
      token,
    })
  } catch (error) {
    console.error('Login error:', error?.code || error?.name || 'Unknown error')

    if (error?.message?.startsWith('JWT_SECRET is missing')) {
      return res.status(500).json({ success: false, message: 'Server is not configured correctly' })
    }

    return res.status(500).json({
      success: false,
      message: 'Could not log in',
    })
  }
}
