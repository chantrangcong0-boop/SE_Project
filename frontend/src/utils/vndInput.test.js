import test from 'node:test'
import assert from 'node:assert/strict'
import { parseVndInput } from './vndInput.js'

test('QĐ-V2-02: giữ chính xác chuỗi chữ số, chỉ bỏ dấu chấm phân nhóm nghìn hợp lệ', () => {
  for (const [input, expected] of [
    ['500000', '500000'],
    ['500.000', '500000'],
    ['30.000', '30000'],
    [' 1.234.567 ', '1234567'],
    ['9007199254740993', '9007199254740993'],
    ['999.999.999.999.999.999', '999999999999999999'],
  ]) {
    assert.equal(parseVndInput(input), expected, input)
  }
})

test('QĐ-V2-02: từ chối phần lẻ, nhóm sai và ký tự ngoài định dạng', () => {
  for (const input of [
    '1.5', '500000.00', '30,5', '1,000', '1.000,00', '1.00.0', '1.000.00', '1000.000',
    '.500', '500.', '1..000', '0.123', '5 000', '1\u00a0000', '1e5', '+50', '-5', '500đ',
    '', '  ', null, undefined, 500000,
  ]) {
    assert.equal(parseVndInput(input), null, String(input))
  }
})
