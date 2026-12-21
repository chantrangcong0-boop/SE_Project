import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'
import { newPaymentRequestId } from '../components/payment/paymentAmount.js'
import { parseVndInput } from '../utils/vndInput.js'

// HT3.16: đợt đóng góp tự nguyện (docs/sprint-3/bluemoon-api.md).
const id = (value) => Number.isSafeInteger(value) && value > 0
const count = (value) => Number.isSafeInteger(value) && value >= 0
const text = (value) => typeof value === 'string' && value.length > 0
const optional = (value) => value === null || typeof value === 'string'
const money = (value) => typeof value === 'string' && /^\d{1,30}$/.test(value)
const day = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)

function invalid() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}

export function parseCampaign(row) {
  if (!row || !id(row.id) || !text(row.code) || !text(row.name) || !optional(row.description) || !day(row.startsOn)
    || !(row.endsOn === null || day(row.endsOn)) || !['OPEN', 'CLOSED'].includes(row.status)
    || !count(row.donationCount) || !count(row.apartmentCount) || !money(row.totalVndExact)) throw invalid()
  return row
}

export function parseDonation(row) {
  if (!row || !id(row.id) || !id(row.campaignId) || !id(row.apartmentId) || !text(row.apartmentCode)
    || !money(row.amountVndExact) || !['CASH', 'TRANSFER'].includes(row.paymentMethod)
    || !optional(row.contributorName) || !optional(row.note)
    || typeof row.recordedAt !== 'string' || !Number.isFinite(Date.parse(row.recordedAt))) throw invalid()
  return row
}

const list = (value, parse) => {
  if (!Array.isArray(value)) throw invalid()
  return value.map(parse)
}

// QĐ-V2-12: đợt chỉ nhận đóng góp từ ngày bắt đầu đến hết ngày kết thúc. current là ngày Việt Nam YYYY-MM-DD.
export function campaignWindowNotice({ startsOn, endsOn }, current) {
  if (current < startsOn) return 'Đợt đóng góp chưa bắt đầu, chưa thể ghi nhận.'
  if (endsOn && current > endsOn) return 'Đợt đóng góp đã qua ngày kết thúc, không thể ghi nhận thêm.'
  return ''
}

// 409 DUPLICATE_REQUEST: an earlier send with this request id was already saved.
export const isDonationRecorded = (error) => error?.status === 409 && error?.code === 'DUPLICATE_REQUEST'

// A 4xx rejects this send. A network error or a 5xx can leave its outcome unknown.
export const isDonationOutcomeUnknown = (error) => !(error?.status >= 400 && error?.status < 500)

export function createDonationApi(request = (...args) => authSession.request(...args),
  newRequestId = newPaymentRequestId) {
  const post = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  const root = '/api/v1/donations/campaigns'
  // Keep each donation's id until its outcome is known, even if another donation is sent in between.
  const pendingIds = new Map()
  return {
    async campaigns(signal) {
      return list(await request(root, { signal }), parseCampaign)
    },
    async createCampaign({ code, name, description, startsOn, endsOn }) {
      return parseCampaign(await post(root, {
        code: code?.trim(), name: name?.trim(), description: description?.trim() || null, startsOn,
        endsOn: endsOn || null,
      }))
    },
    async closeCampaign(campaignId) {
      const row = parseCampaign(await post(`${root}/${campaignId}/close`, {}))
      if (row.status !== 'CLOSED') throw invalid()
      return row
    },
    async donations(campaignId, signal) {
      const rows = list(await request(`${root}/${campaignId}/donations`, { signal }), parseDonation)
      if (rows.some((row) => row.campaignId !== campaignId)) throw invalid()
      return rows
    },
    async record(campaignId, { apartmentId, amountVndExact, paymentMethod, contributorName, note }) {
      const amount = parseVndInput(amountVndExact)
      if (amount === null || !/^[1-9]\d{0,17}$/.test(amount)) {
        throw new ApiError(400, { code: 'VALIDATION_ERROR', field: 'amountVndExact',
          message: 'Nhập số tiền nguyên dương tối đa 18 chữ số, ví dụ 500000 hoặc 500.000.' })
      }
      const body = {
        apartmentId: Number(apartmentId), amountVndExact: amount, paymentMethod,
        contributorName: contributorName?.trim() || null, note: note?.trim() || null,
      }
      // Capture the account before sending. A 401 can clear the session before the catch runs.
      const key = JSON.stringify([authSession.getSnapshot().user?.id, campaignId, body])
      let clientRequestId = pendingIds.get(key)
      if (clientRequestId === undefined) {
        try {
          clientRequestId = newRequestId()
        } catch {
          throw new ApiError(400, { code: 'REQUEST_ID_UNAVAILABLE',
            message: 'Trình duyệt không tạo được mã yêu cầu. Khoản đóng góp chưa được gửi.' })
        }
        pendingIds.set(key, clientRequestId)
      }
      const clearIfCurrent = () => {
        // A late response must not clear a newer request for the same donation details.
        if (pendingIds.get(key) === clientRequestId) pendingIds.delete(key)
      }
      try {
        const saved = parseDonation(await post(`${root}/${campaignId}/donations`, { ...body, clientRequestId }))
        clearIfCurrent()
        return saved
      } catch (error) {
        // A rejected session tells us nothing about an earlier send whose response was lost.
        if (error?.status !== 401 && !isDonationOutcomeUnknown(error)) clearIfCurrent()
        throw error
      }
    },
  }
}

export const donationApi = createDonationApi()
