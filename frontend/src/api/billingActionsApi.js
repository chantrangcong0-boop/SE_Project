import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'

// HT3.16: nhập chỉ số cho phí thu hộ per_unit (docs/sprint-3/bluemoon-api.md).
const id = (value) => Number.isSafeInteger(value) && value > 0
const text = (value) => typeof value === 'string' && value.length > 0
const reading = (value) => typeof value === 'string' && /^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(value)
const normalizeQuantity = (value) => String(value).trim().replace(',', '.')

export function changedUtilityReadings(rows, values) {
  const changes = []
  for (const { apartmentId, quantity } of rows) {
    const edited = normalizeQuantity(values[apartmentId] ?? '')
    if (edited && (!reading(edited) || Number(edited) !== (quantity === null ? null : Number(quantity)))) {
      changes.push({ apartmentId, quantity: edited })
    }
  }
  return changes
}

export function utilityReadingDraft(rows, values) {
  const changes = changedUtilityReadings(rows, values)
  const hasClearedReading = rows.some(({ apartmentId, quantity }) =>
    quantity !== null && normalizeQuantity(values[apartmentId] ?? '') === '')
  return { changes, hasClearedReading, hasPendingChanges: changes.length > 0 || hasClearedReading }
}

function invalid() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

function positive(value, field) {
  if (!id(value)) throw new ApiError(400, { code: 'VALIDATION_ERROR', field, message: 'ID không hợp lệ.' })
  return value
}

export function createBillingActionsApi(request = (...args) => authSession.request(...args)) {
  const post = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const readingsPath = (periodId, feeTypeId) =>
    `/api/v1/billing/periods/${positive(periodId, 'periodId')}/fees/${positive(feeTypeId, 'feeTypeId')}/readings`
  const readings = (value) => {
    if (!Array.isArray(value) || !value.every((row) => id(row?.apartmentId) && text(row.apartmentCode)
      && (row.quantity === null || reading(row.quantity)))) throw invalid()
    return value
  }
  return {
    async readings(periodId, feeTypeId, signal) {
      return readings(await request(readingsPath(periodId, feeTypeId), { signal }))
    },
    async saveReadings(periodId, feeTypeId, rows) {
      const payload = rows.filter((row) => row.quantity !== '').map((row) => ({
        apartmentId: row.apartmentId, quantity: normalizeQuantity(row.quantity),
      }))
      const bad = payload.find((row) => !reading(row.quantity))
      if (!payload.length || bad) {
        throw new ApiError(400, { code: 'VALIDATION_ERROR', field: 'readings',
          message: 'Chỉ số là số không âm, tối đa 2 chữ số thập phân.' })
      }
      return readings(await post(readingsPath(periodId, feeTypeId), { readings: payload }))
    },
  }
}

export const billingActionsApi = createBillingActionsApi()
