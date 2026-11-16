// Dữ liệu bám theo database/02_seed_demo.sql. Đây không phải API contract của T7.
export const MOCK_APARTMENTS = Object.freeze([
  Object.freeze({ id: 101, code: 'A101', areaM2: 70 }),
  Object.freeze({ id: 102, code: 'A102', areaM2: 62.5 }),
  Object.freeze({ id: 103, code: 'B201', areaM2: 82 }),
])

export const MOCK_RESIDENTS = Object.freeze([
  Object.freeze({ id: 1001, apartmentId: 101, fullName: 'Cư dân mẫu A101-01' }),
  Object.freeze({ id: 1002, apartmentId: 101, fullName: 'Cư dân mẫu A101-02' }),
  Object.freeze({ id: 1003, apartmentId: 103, fullName: 'Cư dân mẫu B201-01' }),
])
