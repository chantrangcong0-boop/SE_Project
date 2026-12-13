import { ApiError } from './auth.js'
import { authSession } from '../auth/authSession.js'

// HT3.15: GET /api/v1/statistics/overview (docs/sprint-3/bluemoon-api.md).
const count = (value) => Number.isSafeInteger(value) && value >= 0
const id = (value) => Number.isSafeInteger(value) && value > 0
const text = (value) => typeof value === 'string' && value.length > 0
const money = (value) => typeof value === 'string' && /^\d{1,30}$/.test(value)
const day = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const counts = (value, keys) => value && typeof value === 'object'
  && keys.every((key) => count(value[key])) && Object.keys(value).length === keys.length

export const groups = {
  residentsByGender: { MALE: 'Nam', FEMALE: 'Nữ', OTHER: 'Khác', UNKNOWN: 'Chưa khai' },
  residentsByAge: { UNDER_18: 'Dưới 18', FROM_18_TO_59: '18–59', FROM_60: 'Từ 60', UNKNOWN: 'Chưa khai' },
  activeRegistrations: { TEMP_RESIDENCE: 'Tạm trú', TEMP_ABSENCE: 'Tạm vắng' },
  activeVehicles: { MOTORBIKE: 'Xe máy', CAR: 'Ô tô', BICYCLE: 'Xe đạp' },
}

export function parseOverview(value) {
  const valid = value && day(value.asOf)
    && [value.apartmentCount, value.occupiedApartmentCount, value.residentCount].every(count)
    && value.occupiedApartmentCount <= value.apartmentCount
    && Object.entries(groups).every(([key, labels]) => counts(value[key], Object.keys(labels)))
    && Array.isArray(value.collection) && value.collection.every((row) => id(row?.periodId) && text(row.periodCode)
      && ['OPEN', 'CLOSED'].includes(row.status) && count(row.receivableCount)
      && money(row.dueVndExact) && money(row.paidVndExact))
    && Array.isArray(value.donations) && value.donations.every((row) => id(row?.campaignId) && text(row.code)
      && text(row.name) && ['OPEN', 'CLOSED'].includes(row.status) && count(row.donationCount)
      && money(row.totalVndExact))
  if (!valid) throw new ApiError(502, { code: 'INVALID_RESPONSE' })
  return value
}

export function createStatisticsApi(request = (...args) => authSession.request(...args)) {
  return {
    async overview(signal) {
      return parseOverview(await request('/api/v1/statistics/overview', { signal }))
    },
  }
}

export const statisticsApi = createStatisticsApi()
