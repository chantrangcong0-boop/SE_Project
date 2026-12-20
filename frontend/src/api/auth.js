// T6.3 handoff: in-memory Bearer session. No password/token in browser storage.
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || 'Không thể xử lý yêu cầu. Vui lòng thử lại.')
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code || 'REQUEST_ERROR'
    this.field = body?.field
    if (Number.isSafeInteger(body?.readingRemovalCount) && body.readingRemovalCount >= 0) {
      this.readingRemovalCount = body.readingRemovalCount
    }
  }
}

function validLogin(result) {
  const user = result?.user
  return typeof result?.accessToken === 'string' && /^[A-Za-z0-9_-]{43}$/.test(result.accessToken)
    && result.tokenType === 'Bearer' && Number.isSafeInteger(result.expiresIn)
    && result.expiresIn > 0 && Number.isSafeInteger(result.expiresIn * 1000)
    && Number.isSafeInteger(user?.id) && user.id > 0 && typeof user.username === 'string'
    && user.username.length <= 64 && user.username.trim() && ['BQL', 'ACCOUNTANT'].includes(user.role)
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

  async function request(path, { responseType, ...options } = {}) {
    if (typeof path !== 'string' || !path.startsWith('/api/')) {
      throw new TypeError('API requests must use a same-origin /api/ path')
    }
    currentUser()
    const sentSession = session
    const headers = new Headers(options.headers)
    headers.set('Accept', responseType === 'csv' ? 'text/csv, application/json' : 'application/json')
    if (sentSession) headers.set('Authorization', `Bearer ${sentSession.token}`)
    const response = await fetcher(path, {
      ...options,
      headers,
      credentials: 'omit',
      cache: 'no-store',
    })
    if (response.ok && responseType === 'csv') {
      const mediaType = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()
      if (mediaType !== 'text/csv') throw new ApiError(502, { code: 'INVALID_RESPONSE' })
      return response.blob()
    }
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
    if (!validLogin(result)) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
    if (revision === loginRevision) {
      session = {
        token: result.accessToken,
        user: { id: result.user.id, username: result.user.username, role: result.user.role },
        expiresAt: now() + result.expiresIn * 1000,
      }
    }
    return result.user
  }

  async function logout() {
    currentUser()
    const pending = session ? request('/api/v1/auth/logout', {
      method: 'POST', signal: AbortSignal.timeout(5000),
    }) : null
    clearSession()
    if (pending) await pending
  }

  return { login, logout, request, currentUser, clearSession }
}

export const authClient = createAuthClient()
