import { authSession } from '../auth/authSession.js'

export function periodReportRoute(periodId, { apartmentCode, feeCode, status }, csvVersion) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries({ apartmentCode, feeCode, status })) {
    if (value.trim()) query.set(key, value.trim())
  }
  if (csvVersion) query.set('csvVersion', csvVersion)
  const path = `/api/v1/reports/periods/${periodId}${csvVersion ? '/export.csv' : ''}`
  return query.size ? `${path}?${query}` : path
}

export const apartmentDebtRoute = (apartmentId) => `/api/v1/apartments/${apartmentId}/receivables`

export function fetchPeriodCsv(periodId, filters, csvVersion, signal) {
  return authSession.request(periodReportRoute(periodId, filters, csvVersion), { responseType: 'csv', signal })
}
