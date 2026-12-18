import { verifyToken } from '../utils/token.js'

// Short, generic message for every bad or expired token.
// Do not tell the client why the token failed.
const UNAUTHORIZED_MESSAGE = 'Invalid or expired token'

// Read the token from "Authorization: Bearer <token>".
// Return the token string, or null when the header is missing or malformed.
function readBearerToken(req) {
  const header = req.headers?.authorization

  if (typeof header !== 'string' || header.trim().length === 0) {
    return null
  }

  const parts = header.trim().split(/\s+/)

  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null
  }

  const token = parts[1]

  // A JWT has three dot-separated parts. Reject other values early.
  if (token.length === 0 || token.split('.').length !== 3) {
    return null
  }

  return token
}

// Protect a route. Call next() only after the token is valid.
// On success, req.user = { id: <user id from the token> }.
// User ids from the body or query are ignored for authentication.
export function requireAuth(req, res, next) {
  const token = readBearerToken(req)

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    })
  }

  try {
    const userId = verifyToken(token)
    req.user = { id: userId }
  } catch (error) {
    // Missing JWT_SECRET is a server setup problem, not a bad token.
    if (error?.message?.startsWith('JWT_SECRET is missing')) {
      console.error('Auth middleware error: JWT_SECRET is missing')
      return res.status(500).json({
        success: false,
        message: 'Server is not configured correctly',
      })
    }

    return res.status(401).json({
      success: false,
      message: UNAUTHORIZED_MESSAGE,
    })
  }

  return next()
}

export default requireAuth
