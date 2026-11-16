// T6.3 handoff: in-memory Bearer session. No password/token in browser storage.
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || 'Không thể xử lý yêu cầu. Vui lòng thử lại.')
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code || 'REQUEST_ERROR'
    this.field = body?.field
  }
}

export function createAuthClient(fetcher = globalThis.fetch, now = Date.now) {
  let session = null
  let revision = 0

  function clearSession() {
    session = null
    revision += 1
  }

  function currentUser() {
    if (session && now() >= session.expiresAt) clearSession()
    return session ? { ...session.user } : null
  }

  async function request(path, options = {}) {
    if (typeof path !== 'string' || !path.startsWith('/api/')) {
      throw new TypeError('API requests must use a same-origin /api/ path')
    }
    currentUser()
    const sentSession = session
    const headers = new Headers(options.headers)
    headers.set('Accept', 'application/json')
    if (sentSession) headers.set('Authorization', `Bearer ${sentSession.token}`)
    const response = await fetcher(path, {
      ...options,
      headers,
      credentials: 'omit',
      cache: 'no-store',
    })
    let body = null
    if (response.status !== 204) {
      try { body = await response.json() } catch { /* Use a neutral error below. */ }
    }
    if (!response.ok) {
      // An earlier request must not clear a newer login session.
      if (response.status === 401 && session === sentSession) clearSession()
      throw new ApiError(response.status, body)
    }
    return body
  }

  async function login(username, password) {
    clearSession()
    const loginRevision = revision
    const result = await request('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (revision === loginRevision) {
      session = {
        token: result.accessToken,
        user: { ...result.user },
        expiresAt: now() + result.expiresIn * 1000,
      }
    }
    return result.user
  }

  return { login, request, currentUser, clearSession }
}

export const authClient = createAuthClient()
