import assert from 'node:assert/strict'
import test from 'node:test'
import { feeFormAfterReload, feeFormValues, mergeScope, scopeChangesLabel, scopeOf } from './billingFormReload.js'

const fee = { id: 1, code: 'PHI', name: 'Phí cũ', calculationMethod: 'fixed', active: true, version: 0 }

test('F-16: ô loại phí chưa sửa lấy giá trị mới, ô đã sửa giữ nguyên', () => {
  const fresh = { ...fee, name: 'Tên người khác', calculationMethod: 'per_m2', active: false, version: 1 }
  assert.deepEqual(feeFormAfterReload({ ...feeFormValues(fee), name: 'Tên tôi nhập' }, fee, fresh),
    { name: 'Tên tôi nhập', calculationMethod: 'per_m2', active: 'false' })
  assert.deepEqual(feeFormAfterReload({ ...feeFormValues(fee), active: 'false' }, fee, { ...fee, name: 'Tên người khác' }),
    { name: 'Tên người khác', calculationMethod: 'fixed', active: 'false' })
})

test('Form thêm loại phí bắt đầu với phí cố định đang áp dụng', () => {
  assert.deepEqual(feeFormValues(null), { name: '', calculationMethod: 'fixed', active: 'true' })
})

const scope = (entries) => new Map(Object.entries(entries).map(([id, targets]) => [Number(id), targets]))
const merged = (mine, base, fresh) => Object.fromEntries(mergeScope(scope(mine), scope(base), scope(fresh)))

test('F-17: gộp phần người dùng thêm, bỏ vào phạm vi mới', () => {
  // [form, lúc mở, máy chủ, kết quả]
  for (const [mine, base, fresh, expected] of [
    [{ 1: [11, 12] }, { 1: [11] }, { 1: [11, 13] }, { 1: [11, 13, 12] }],
    [{ 1: [11] }, { 1: [11, 12] }, { 1: [11, 12, 13] }, { 1: [11, 13] }],
    [{ 1: [11, 12, 13] }, { 1: [11, 12] }, { 1: [11] }, { 1: [11, 13] }],
    [{ 1: [12] }, { 1: [11, 12] }, { 1: [11] }, { 1: [] }],
    [{ 1: [11] }, { 1: [11] }, { 1: [11], 2: [12] }, { 1: [11], 2: [12] }],
    [{ 1: [11], 2: [] }, { 1: [11] }, { 1: [11, 13] }, { 1: [11, 13], 2: [] }],
    [{ 1: [11] }, { 1: [11], 2: [12] }, { 1: [11, 13], 2: [12, 13] }, { 1: [11, 13] }],
    [{ 1: [11], 2: [12] }, { 1: [11], 2: [12] }, { 1: [11] }, { 1: [11] }],
    [{ 1: [11], 2: [12, 13] }, { 1: [11], 2: [12] }, { 1: [11] }, { 1: [11], 2: [13] }],
  ]) assert.deepEqual(merged(mine, base, fresh), expected)
})

const period = (...fees) => ({ fees: fees.map(([id, code, ...targets]) =>
  ({ id, code, targets: targets.map((target) => ({ id: target, code: 'A' + target })) })) })

test('scopeOf đọc căn của từng loại phí, kỳ mới thì trống', () => {
  assert.deepEqual([...scopeOf(period([1, 'DIEN', 11, 12]))], [[1, [11, 12]]])
  assert.equal(scopeOf(null).size, 0)
})

test('F-17: nêu rõ căn người khác vừa thêm hoặc bỏ', () => {
  assert.equal(scopeChangesLabel(period([1, 'DIEN', 11, 12]), period([1, 'DIEN', 11, 13], [2, 'NUOC', 11])),
    'DIEN thêm A13; DIEN bỏ A12; NUOC thêm A11')
  assert.equal(scopeChangesLabel(period([1, 'DIEN', 11]), period()), 'DIEN bỏ A11')
  assert.equal(scopeChangesLabel(period([1, 'DIEN', 11]), period([1, 'DIEN', 11])), '')
  assert.equal(scopeChangesLabel(period([1, 'DIEN']), period([1, 'DIEN', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])),
    'DIEN thêm A1, A2, A3, A4, A5, A6, A7, A8, A9, A10 và 2 căn khác')
})
