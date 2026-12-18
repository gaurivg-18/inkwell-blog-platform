import jwt from 'jsonwebtoken'

const ALGORITHM = 'HS256'
const ISSUER = 'inkwell'
const DEFAULT_EXPIRES_IN = '7d'

// Read the secret at call time, never at import time.
// This keeps startup without a secret safe and gives a clear error.
function getSecret() {
  const secret = process.env.JWT_SECRET

  if (typeof secret !== 'string' || secret.trim().length === 0) {
    throw new Error('JWT_SECRET is missing. Set it in backend/.env before signing or verifying tokens.')
  }

  return secret
}

// Fail early when JWT configuration is missing, before any database work.
export function assertTokenConfig() {
  getSecret()
}

function getExpiresIn() {
  const value = process.env.JWT_EXPIRES_IN
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : DEFAULT_EXPIRES_IN
}

// Create a signed token for a user id.
// The token carries only the user id. Do not put passwords or private data in it.
export function signToken(userId) {
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new TypeError('signToken expects a positive integer user id')
  }

  return jwt.sign({}, getSecret(), {
    algorithm: ALGORITHM,
    issuer: ISSUER,
    subject: String(userId),
    expiresIn: getExpiresIn(),
  })
}

// Check a token and return its user id.
// Throws an Error with a short, safe message when the token is invalid or expired.
export function verifyToken(token) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new Error('Token is missing')
  }

  // Get the secret before the try block. A missing secret is a setup
  // error and must not look like an invalid token.
  const secret = getSecret()

  let payload
  try {
    payload = jwt.verify(token, secret, {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
    })
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      throw new Error('Token has expired')
    }
    throw new Error('Token is invalid')
  }

  const userId = Number(payload.sub)
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('Token is invalid')
  }

  return userId
}
