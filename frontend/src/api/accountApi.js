import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'

const roles = ['BQL', 'ACCOUNTANT']
const keys = ['id', 'username', 'role', 'active']
const usernamePattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/

function invalid(field, message) {
  throw new ApiError(400, { code: 'VALIDATION_ERROR', field, message })
}

export function validateNewPassword(password) {
  if (typeof password !== 'string' || !password.trim() || password.length < 12
    || new TextEncoder().encode(password).length > 72) {
    invalid('password', 'Mật khẩu cần ít nhất 12 ký tự và tối đa 72 byte UTF-8.')
  }
  return password
}

export function validateAccountDraft({ username, role, password }) {
  const normalized = typeof username === 'string' ? username.trim() : ''
  if (!usernamePattern.test(normalized)) {
    invalid('username', 'Tên đăng nhập gồm 1–64 ký tự chữ Latin, số, dấu chấm, gạch dưới hoặc gạch ngang; bắt đầu bằng chữ hoặc số.')
  }
  if (!roles.includes(role)) invalid('role', 'Vai trò phải là BQL hoặc ACCOUNTANT.')
  return { username: normalized, role, password: validateNewPassword(password) }
}

function validId(id) {
  if (!Number.isSafeInteger(id) || id <= 0) invalid('userId', 'ID tài khoản phải là số nguyên dương.')
  return id
}

export function parseAccount(value, expectedId) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || Object.keys(value).length !== keys.length || Object.keys(value).some(key => !keys.includes(key))
    || !Number.isSafeInteger(value.id) || value.id <= 0
    || typeof value.username !== 'string' || !value.username.trim() || value.username.length > 64
    || value.username !== value.username.trim()
    || !roles.includes(value.role) || typeof value.active !== 'boolean'
    || (expectedId !== undefined && value.id !== expectedId)) {
    throw new ApiError(502, { code: 'INVALID_RESPONSE', message: 'Dữ liệu tài khoản từ máy chủ không hợp lệ. Vui lòng tải lại.' })
  }
  return { id: value.id, username: value.username, role: value.role, active: value.active }
}

export function createAccountApi(request = (...args) => authSession.request(...args)) {
  async function write(path, method, payload, expectedId) {
    return parseAccount(await request(path, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    }), expectedId)
  }
  return {
    async list(signal) {
      const result = await request('/api/v1/users', { signal })
      if (!Array.isArray(result)) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
      const rows = result.map(row => parseAccount(row))
      if (new Set(rows.map(row => row.id)).size !== rows.length) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
      return rows
    },
    async create(input) {
      const draft = validateAccountDraft(input)
      const result = await write('/api/v1/users', 'POST', draft)
      if (result.username !== draft.username || result.role !== draft.role || !result.active) {
        throw new ApiError(502, { code: 'INVALID_RESPONSE' })
      }
      return result
    },
    async changeActive(id, active) {
      validId(id)
      if (typeof active !== 'boolean') invalid('active', 'Trạng thái phải là boolean.')
      const result = await write(`/api/v1/users/${id}`, 'PATCH', { active }, id)
      if (result.active !== active) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
      return result
    },
    // HT3.14: tự đổi mật khẩu; máy chủ thu hồi mọi phiên nên người dùng phải đăng nhập lại.
    async changeOwnPassword(currentPassword, newPassword) {
      if (typeof currentPassword !== 'string' || !currentPassword) {
        invalid('currentPassword', 'Vui lòng nhập mật khẩu hiện tại.')
      }
      validateNewPassword(newPassword)
      await request('/api/v1/auth/password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
    },
    resetPassword(id, password) {
      validId(id)
      return write(`/api/v1/users/${id}/password`, 'POST', { password: validateNewPassword(password) }, id)
    },
  }
}

export const accountApi = createAccountApi()
