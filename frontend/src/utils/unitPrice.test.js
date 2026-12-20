import assert from 'node:assert/strict'
import test from 'node:test'
import { parseUnitPrice } from './unitPrice.js'

test('unit price accepts whole VND with optional thousands separators', () => {
  assert.equal(parseUnitPrice('30.000'), 30000)
  assert.equal(parseUnitPrice('30000'), 30000)
  assert.equal(parseUnitPrice('1'), 1)
  assert.equal(parseUnitPrice('999.999.999.999'), 999999999999)
  for (const value of ['', '0', '-1', '30.00', '1e3', '1.000.000.000.000']) {
    assert.equal(parseUnitPrice(value), null)
  }
})
