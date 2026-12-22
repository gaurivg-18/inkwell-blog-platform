import axios from 'axios'

const TOKEN_KEY = 'inkwell_token'

// Read the saved token. Return null when there is no token.
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

// Save the token after a successful login or register.
export function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // If the browser blocks storage, the session lasts for this page only.
  }
}

// Remove the saved token on logout or when the server rejects it.
export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nothing to clear when the browser blocks storage.
  }
}

// Turn an Axios error into a short message that is safe to show.
export function getErrorMessage(error, fallback) {
  const serverMessage = error?.response?.data?.message

  if (typeof serverMessage === 'string' && serverMessage.length > 0) {
    return serverMessage
  }

  if (error?.response) {
    return fallback
  }

  return 'Cannot reach the server. Check your connection and try again.'
}

const client = axios.create({
  baseURL: '/api',
})

// Add the token to every request when the user is logged in.
client.interceptors.request.use((config) => {
  const token = getToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default client
