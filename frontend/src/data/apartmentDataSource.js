import { authSession } from '../auth/authSession.js'
import { createApartmentDataSource } from './createApartmentDataSource.js'

const requestedMode = String(import.meta.env.VITE_APARTMENT_DATA_SOURCE || 'mock')
  .trim()
  .toLowerCase()

const mockDelay = Number(import.meta.env.VITE_MOCK_DELAY_MS)
const mockOptions = {
  delayMs: Number.isFinite(mockDelay) && mockDelay >= 0 ? mockDelay : 360,
  failRequests: import.meta.env.VITE_MOCK_FAILURE_MODE === 'always',
}

const { adapter: apartmentDataSource, info: dataSourceInfo } = createApartmentDataSource(requestedMode, {
  request: authSession.request,
  mockOptions,
})

export { apartmentDataSource, dataSourceInfo }
