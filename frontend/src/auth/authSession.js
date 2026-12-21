import { ApiError, authClient } from '../api/auth.js'

export const roleLabels = Object.freeze({ BQL: 'Ban quản lý', ACCOUNTANT: 'Kế toán' })
export const canReadApartments = (user) => Object.hasOwn(roleLabels, user?.role ?? '')

// UI lifecycle only. T6's client remains the sole owner of tokens and requests.
export function createAuthSession(client) {
  let revision = 0
  let snapshot = { status: client.currentUser() ? 'authenticated' : 'anonymous', user: client.currentUser(), notice: '' }
  const listeners = new Set()
  const expiryBySession = new WeakMap()
  function publish(next) {
    snapshot = next
    listeners.forEach((listener) => listener())
  }
  function expire(notice = 'Phiên đăng nhập đã hết hạn hoặc không còn hợp lệ. Vui lòng đăng nhập lại.') {
    revision += 1
    const expired = { status: 'anonymous', user: null, notice }
    expiryBySession.set(snapshot, expired)
    publish(expired)
  }
  function checkSession() {
    if (snapshot.status === 'authenticated' && !client.currentUser()) expire()
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    checkSession,
    passwordChanged(sessionAtSubmit, notice = 'Đã đổi mật khẩu và thu hồi các phiên cũ. Vui lòng đăng nhập lại bằng mật khẩu mới.') {
      // A different request can see the revoked session before the password update responds.
      // Only replace the expiry notice for that exact session, even on a same-user login.
      if (sessionAtSubmit?.status !== 'authenticated') return
      if (snapshot !== sessionAtSubmit && expiryBySession.get(sessionAtSubmit) !== snapshot) return
      // The server has already revoked all sessions, including this one.
      client.clearSession()
      expire(notice)
    },
    async login(username, password) {
      const attempt = ++revision
      publish({ status: 'authenticating', user: null, notice: '' })
      try {
        await client.login(username, password)
        if (attempt !== revision) return
        const user = client.currentUser()
        if (!user) throw new ApiError(401, { code: 'UNAUTHENTICATED' })
        publish({ status: 'authenticated', user, notice: '' })
      } catch (error) {
        if (attempt !== revision) return
        publish({ status: 'anonymous', user: null, notice: '' })
        throw error
      }
    },
    async logout() {
      const attempt = ++revision
      const pending = client.logout()
      publish({ status: 'anonymous', user: null, notice: 'Bạn đã đăng xuất trên trình duyệt này.' })
      try {
        await pending
      } catch (error) {
        if (attempt === revision && error.status !== 401) {
          publish({ status: 'anonymous', user: null,
            notice: 'Đã đóng phiên trên trình duyệt. Máy chủ chưa xác nhận thu hồi phiên.' })
        }
      }
    },
    async request(path, options) {
      checkSession()
      if (snapshot.status !== 'authenticated') throw new ApiError(401, { code: 'UNAUTHENTICATED' })
      const requestRevision = revision
      try {
        return await client.request(path, options)
      } catch (error) {
        if (error.status === 401 && requestRevision === revision && !client.currentUser()) {
          expire()
        }
        throw error
      }
    },
  }
}

export const authSession = createAuthSession(authClient)
