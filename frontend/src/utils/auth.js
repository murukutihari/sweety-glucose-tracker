export function tokenExpiry(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : 0
  } catch {
    return 0
  }
}

export function authError(error) {
  const response = error.response
  if (!response) {
    return error.isAxiosError
      ? 'Could not reach the server. Check your connection and try again.'
      : 'Could not establish a session. Please try again.'
  }

  if (response.status === 401) {
    return error.config?.url === '/auth/me'
      ? 'Your session ended. Please sign in again.'
      : 'The email or password you entered is incorrect.'
  }
  if (response.status === 409) return 'An account already exists for this email. Sign in instead.'
  if (response.status === 400 && typeof response.data?.message === 'string') return response.data.message
  return 'Something went wrong on the server. Please try again shortly.'
}
