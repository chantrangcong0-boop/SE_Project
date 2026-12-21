import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'

// HT3.13: tạm trú/tạm vắng và lịch sử biến động nhân khẩu (docs/sprint-3/bluemoon-api.md).
export const registrationKinds = { TEMP_RESIDENCE: 'Tạm trú', TEMP_ABSENCE: 'Tạm vắng' }
export const eventLabels = {
  MOVED_IN: 'Chuyển đến',
  MOVED_OUT: 'Chuyển đi',
  HEAD_ASSIGNED: 'Được đặt làm chủ hộ',
  HEAD_REMOVED: 'Thôi làm chủ hộ',
  PROFILE_UPDATED: 'Cập nhật hồ sơ',
  TEMP_RESIDENCE: 'Đăng ký tạm trú',
  TEMP_ABSENCE: 'Đăng ký tạm vắng',
  REGISTRATION_ENDED: 'Kết thúc tạm trú/tạm vắng',
}

const id = (value) => Number.isSafeInteger(value) && value > 0
const day = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const text = (value) => typeof value === 'string' && value.length > 0
const nullableText = (value) => value === null || typeof value === 'string'
const instant = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))

function invalid() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

function positive(value, field) {
  if (!id(Number(value))) throw new ApiError(400, { code: 'VALIDATION_ERROR', field, message: 'ID không hợp lệ.' })
  return Number(value)
}

export function parseRegistration(row) {
  if (!row || !id(row.id) || !id(row.residentId) || !text(row.residentName) || !id(row.apartmentId)
    || !Object.hasOwn(registrationKinds, row.kind) || !day(row.startsOn)
    || !(row.endsOn === null || day(row.endsOn)) || (row.endsOn !== null && row.endsOn < row.startsOn)
    || !nullableText(row.address) || !text(row.reason) || !instant(row.createdAt)) {
    throw invalid()
  }
  return row
}

export function parseEvent(row) {
  if (!row || !id(row.id) || !id(row.residentId) || !text(row.residentName)
    || !Object.hasOwn(eventLabels, row.eventType) || !day(row.occurredOn)
    || !nullableText(row.detail) || !instant(row.recordedAt)) {
    throw invalid()
  }
  return row
}

function list(value, parse) {
  if (!Array.isArray(value)) throw invalid()
  return value.map(parse)
}

export function createResidentRecordsApi(request = (...args) => authSession.request(...args)) {
  const write = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  return {
    async registrations(apartmentId, signal) {
      const rows = list(await request(`/api/v1/apartments/${positive(apartmentId, 'apartmentId')}/registrations`,
        { signal }), parseRegistration)
      if (rows.some((row) => row.apartmentId !== Number(apartmentId))) throw invalid()
      return rows
    },
    async history(apartmentId, signal) {
      return list(await request(`/api/v1/apartments/${positive(apartmentId, 'apartmentId')}/resident-events`,
        { signal }), parseEvent)
    },
    async register(residentId, { kind, startsOn, endsOn, address, reason }) {
      const row = parseRegistration(await write(`/api/v1/residents/${positive(residentId, 'residentId')}/registrations`, {
        kind, startsOn, endsOn: endsOn || null, address: address?.trim() || null, reason: reason?.trim() ?? '',
      }))
      if (row.residentId !== Number(residentId)) throw invalid()
      return row
    },
    async end(registrationId, endedOn) {
      const row = parseRegistration(await write(`/api/v1/registrations/${positive(registrationId, 'registrationId')}/end`,
        { endedOn }))
      if (row.id !== Number(registrationId) || row.endsOn !== endedOn) throw invalid()
      return row
    },
    async cancel(registrationId) {
      const row = parseRegistration(await write(`/api/v1/registrations/${positive(registrationId, 'registrationId')}/cancel`, {}))
      if (row.id !== Number(registrationId) || row.endsOn !== row.startsOn) throw invalid()
      return row
    },
  }
}

export const residentRecordsApi = createResidentRecordsApi()
