import { createApartmentApiAdapter } from '../api/apartmentApiAdapter.js'
import { createMockApartmentAdapter } from '../mocks/mockApartmentAdapter.js'

export function createApartmentDataSource(mode = 'mock', { request, mockOptions } = {}) {
  const normalizedMode = String(mode).trim().toLowerCase()
  if (normalizedMode === 'api') {
    return {
      adapter: createApartmentApiAdapter(request),
      info: { mode: 'api', label: 'REAL API · T6/T7', description: 'Dữ liệu được tải từ backend qua API có xác thực.' },
    }
  }
  if (normalizedMode !== 'mock') throw new Error('VITE_APARTMENT_DATA_SOURCE phải là mock hoặc api.')
  return {
    adapter: createMockApartmentAdapter(mockOptions),
    info: { mode: 'mock', label: 'MOCK · Dữ liệu mẫu', description: 'Demo độc lập từ SQL seed, không có phiên đăng nhập thật.' },
  }
}
