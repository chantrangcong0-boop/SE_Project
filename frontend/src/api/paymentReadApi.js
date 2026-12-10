import { authSession } from '../auth/authSession.js'
import { ApiError } from './auth.js'

const validId = (value) => Number.isSafeInteger(value) && value > 0
const text = (value) => typeof value === 'string' && value.length > 0
const money = (value) => typeof value === 'string' && /^\d{1,18}$/.test(value)

const time = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value) &&
  Number.isFinite(Date.parse(value))

function invalidResponse() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

function requireId(value) {
  if (!validId(value)) {
    throw new ApiError(400, { code: 'VALIDATION_ERROR' })
  }
}

function validHistory(row) {
  return validId(row?.paymentId) &&
    validId(row.receivableId) &&
    text(row.receiptCode) &&
    money(row.paymentAmountVndExact) &&
    money(row.paidAfterVndExact) &&
    money(row.remainingAfterVndExact) &&
    time(row.recordedAt) &&
    validId(row.recordedBy) &&
    text(row.recordedByUsername)
}

function validReceipt(row) {
  return validHistory(row) &&
    validId(row.periodId) &&
    text(row.periodCode) &&
    validId(row.feeTypeId) &&
    text(row.feeCode) &&
    validId(row.apartmentId) &&
    text(row.apartmentCode) &&
    money(row.receivableAmountVndExact) &&
    (row.note == null || typeof row.note === 'string')
}

function timeKey(value) {
  const [base, fraction = ''] = value.slice(0, -1).split('.')
  return `${base}.${fraction.padEnd(9, '0')}`
}

export function parsePaymentHistory(value, receivableId) {
  if (!Array.isArray(value) ||
      !value.every(row => validHistory(row) && row.receivableId === receivableId)) {
    throw invalidResponse()
  }

  return [...value].sort((a, b) =>
    timeKey(a.recordedAt).localeCompare(timeKey(b.recordedAt)) ||
    a.paymentId - b.paymentId
  )
}

export function parseReceipt(value, paymentId) {
  if (!validReceipt(value) || value.paymentId !== paymentId) {
    throw invalidResponse()
  }
  return value
}

const defaultRequest = (path, options) =>
  authSession.request(path, options)

export async function getPaymentHistory(
  receivableId,
  { signal, request = defaultRequest } = {}
) {
  requireId(receivableId)
  const data = await request(
    `/api/v1/receivables/${receivableId}/payments`,
    { signal }
  )
  return parsePaymentHistory(data, receivableId)
}

export async function getPaymentReceipt(
  paymentId,
  { signal, request = defaultRequest } = {}
) {
  requireId(paymentId)
  const data = await request(
    `/api/v1/payments/${paymentId}/receipt`,
    { signal }
  )
  return parseReceipt(data, paymentId)
}