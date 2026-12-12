import { ApiError } from './auth.js'

const id = (value) => Number.isSafeInteger(value) && value > 0
const number = (value) => Number.isFinite(value) && value >= 0
const text = (value) => typeof value === 'string' && value.length > 0
const list = (value, matches) => Array.isArray(value) && value.every(matches)
const method = (value) => value === 'fixed' || value === 'per_m2'
const exactMoney = (value) => typeof value === 'string' && /^\d{1,30}$/.test(value)
const day = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
const time = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.+Z$/.test(value)
  && day(value.slice(0, 10)) && Number.isFinite(Date.parse(value))
const area = (value) => value == null || number(value)
const apartment = (row) => id(row?.id) && text(row.code)
const fee = (row) => id(row?.id) && text(row.code) && text(row.name)
  && method(row.calculationMethod) && typeof row.active === 'boolean'
const rate = (row) => id(row?.id) && id(row.feeTypeId) && number(row.unitPriceVnd)
  && day(row.effectiveFrom) && (row.effectiveTo == null || day(row.effectiveTo))
const period = (row) => id(row?.id) && text(row.periodCode) && day(row.startsOn) && day(row.endsBefore)
  && ['OPEN', 'CLOSED'].includes(row.status) && text(row.scopeVersion)
  && list(row.fees, (item) => fee(item) && typeof item.issued === 'boolean' && list(item.targets, apartment))
const item = (row) => id(row?.apartmentId) && text(row.apartmentCode)
  && area(row.areaM2) && exactMoney(row.amountVndExact)
const selection = (row) => id(row?.periodId) && text(row.periodCode) && id(row.feeTypeId)
  && text(row.feeCode) && method(row.calculationMethod) && id(row.rateId) && number(row.unitPriceVnd)
const received = (row) => id(row?.id) && selection(row) && item(row)
  && text(row.status) && time(row.issuedAt) && id(row.issuedBy)
const preview = (row) => selection(row) && day(row.rateDate) && exactMoney(row.totalVndExact)
  && text(row.previewKey) && list(row.items, item)
  && list(row.issues, (issue) => id(issue?.apartmentId) && text(issue.apartmentCode) && text(issue.message))
// Payment balances and the record-payment reply (docs/sprint-3/payment-api.md, payment-read-api.md; v0).
// Money is shown from these strings, so a reply whose numbers contradict each other is rejected instead of rendered.
const paidStatus = (paid, remaining) => paid === 0n ? 'UNPAID' : remaining === 0n ? 'PAID' : 'PARTIALLY_PAID'
const balance = (row) => id(row?.receivableId) && id(row.periodId) && text(row.periodCode) && id(row.feeTypeId)
  && text(row.feeCode) && id(row.apartmentId) && text(row.apartmentCode)
  && [row.receivableAmountVndExact, row.paidVndExact, row.remainingVndExact].every(exactMoney)
  && BigInt(row.paidVndExact) + BigInt(row.remainingVndExact) === BigInt(row.receivableAmountVndExact)
  && row.paymentStatus === paidStatus(BigInt(row.paidVndExact), BigInt(row.remainingVndExact))
const recorded = (row) => id(row?.paymentId) && text(row.receiptCode)
  && ['CASH', 'TRANSFER'].includes(row.paymentMethod)
  && [row.receivableAmountVndExact, row.paymentAmountVndExact, row.paidVndExact, row.remainingVndExact].every(exactMoney)
  && BigInt(row.paidVndExact) + BigInt(row.remainingVndExact) === BigInt(row.receivableAmountVndExact)
  && BigInt(row.paymentAmountVndExact) > 0n && BigInt(row.paymentAmountVndExact) <= BigInt(row.paidVndExact)
  && row.paymentStatus === paidStatus(BigInt(row.paidVndExact), BigInt(row.remainingVndExact))

export function parseBillingResponse(url, value, httpMethod = 'GET') {
  const [path] = url.split('?')
  let valid = false
  if (path === '/api/v1/apartments') valid = list(value, apartment)
  if (/\/billing\/fees(?:\/\d+)?$/.test(path)) valid = httpMethod === 'GET' ? list(value, fee) : fee(value)
  if (/\/rates(?:\/\d+)?$/.test(path)) valid = httpMethod === 'GET' ? list(value, rate) : rate(value)
  if (/\/billing\/periods(?:\/\d+(?:\/scope)?)?$/.test(path)) {
    valid = httpMethod === 'GET' && path.endsWith('/periods') ? list(value, period) : period(value)
  }
  if (/\/billing\/periods\/\d+\/close$/.test(path)) {
    valid = httpMethod === 'POST' && text(value?.periodCode) && value.status === 'CLOSED'
  }
  if (/\/receivables(?:\/issue)?$/.test(path)) valid = list(value, received)
  if (path.endsWith('/receivables/preview')) valid = preview(value)
  if (path === '/api/v1/receivables/balances') valid = httpMethod === 'GET' && list(value, balance)
  if (/\/receivables\/\d+\/payments$/.test(path)) valid = httpMethod === 'POST' && recorded(value)
  if (!valid) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
  return value
}
