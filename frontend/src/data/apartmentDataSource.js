import { createApartmentApiAdapter } from '../api/apartmentApiAdapter.js'
import { createMockApartmentAdapter } from '../mocks/mockApartmentAdapter.js'

const requestedMode = String(import.meta.env.VITE_APARTMENT_DATA_SOURCE || 'mock')
  .trim()
  .toLowerCase()

const mockDelay = Number(import.meta.env.VITE_MOCK_DELAY_MS)
const mockOptions = {
  delayMs: Number.isFinite(mockDelay) && mockDelay >= 0 ? mockDelay : 360,
  failRequests: import.meta.env.VITE_MOCK_FAILURE_MODE === 'always',
}

let apartmentDataSource
let dataSourceInfo

if (requestedMode === 'api') {
  apartmentDataSource = createApartmentApiAdapter()
  dataSourceInfo = {
    mode: 'api',
    label: 'API chưa cấu hình',
    description: 'Đã chọn API mode nhưng contract T7 chưa được bàn giao.',
  }
} else {
  apartmentDataSource = createMockApartmentAdapter(mockOptions)
  dataSourceInfo = {
    mode: 'mock',
    label: 'Dữ liệu mẫu',
    description: 'Đang dùng dữ liệu từ SQL seed để frontend chạy độc lập.',
  }
}

export { apartmentDataSource, dataSourceInfo }
