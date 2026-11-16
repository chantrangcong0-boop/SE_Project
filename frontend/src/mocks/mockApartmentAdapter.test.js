import assert from 'node:assert/strict'
import test from 'node:test'
import { createMockApartmentAdapter } from './mockApartmentAdapter.js'

const adapter = createMockApartmentAdapter({ delayMs: 0 })

test('trả về ba căn hộ theo dữ liệu seed', async () => {
  const apartments = await adapter.listApartments()
  assert.deepEqual(
    apartments.map(({ id, code, areaM2 }) => ({ id, code, areaM2 })),
    [
      { id: 101, code: 'A101', areaM2: 70 },
      { id: 102, code: 'A102', areaM2: 62.5 },
      { id: 103, code: 'B201', areaM2: 82 },
    ],
  )
})

test('tìm exact match sau khi trim và chuẩn hóa chữ hoa', async () => {
  const apartments = await adapter.searchApartments('  a101  ')
  assert.equal(apartments.length, 1)
  assert.equal(apartments[0].code, 'A101')
  assert.deepEqual(await adapter.searchApartments('A10'), [])
})

test('A101 có đúng hai cư dân theo seed', async () => {
  const residents = await adapter.getResidentsByApartmentId(101)
  assert.deepEqual(
    residents.map(({ id, fullName }) => ({ id, fullName })),
    [
      { id: 1001, fullName: 'Cư dân mẫu A101-01' },
      { id: 1002, fullName: 'Cư dân mẫu A101-02' },
    ],
  )
})

test('A102 tồn tại nhưng chưa có cư dân', async () => {
  assert.equal((await adapter.getApartmentById(102))?.code, 'A102')
  assert.deepEqual(await adapter.getResidentsByApartmentId(102), [])
})

test('ID 999 được phân biệt là căn hộ không tồn tại', async () => {
  assert.equal(await adapter.getApartmentById(999), null)
})

test('adapter có thể phát sinh lỗi để kiểm tra error state', async () => {
  const failingAdapter = createMockApartmentAdapter({ delayMs: 0, failRequests: true })
  await assert.rejects(failingAdapter.listApartments(), { code: 'MOCK_DATA_ERROR' })
})
