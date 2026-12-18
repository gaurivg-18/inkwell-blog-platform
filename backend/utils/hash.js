import bcrypt from 'bcryptjs'

// bcrypt only uses the first 72 bytes of input. Reject longer passwords
// instead of silently ignoring the extra characters.
export const MAX_PASSWORD_BYTES = 72
export const MIN_PASSWORD_LENGTH = 8
const SALT_ROUNDS = 12

function assertPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string')
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    throw new RangeError(`Password must be ${MAX_PASSWORD_BYTES} bytes or fewer`)
  }
}

// Return a bcrypt hash for a plain-text password.
export async function hashPassword(password) {
  assertPassword(password)
  return bcrypt.hash(password, SALT_ROUNDS)
}

// Compare a plain-text password with a stored bcrypt hash.
// Returns false for invalid input instead of throwing, so login cannot crash.
export async function comparePassword(password, passwordHash) {
  if (typeof password !== 'string' || typeof passwordHash !== 'string' || !passwordHash) {
    return false
  }

  try {
    return await bcrypt.compare(password, passwordHash)
  } catch {
    return false
  }
}
