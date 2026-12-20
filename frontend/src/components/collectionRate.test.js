import assert from 'node:assert/strict'
import test from 'node:test'
import { collectionTenths } from './collectionRate.js'

test('làm tròn tỷ lệ thu đến 0,1% trên số tiền chính xác', () => {
  assert.equal(collectionTenths('0', '0'), 0n)
  assert.equal(collectionTenths('1', '3'), 333n)
  assert.equal(collectionTenths('2', '3'), 667n)
  assert.equal(collectionTenths('1', '16'), 63n)
  assert.equal(collectionTenths('9999999999999999', '160000000000000000'), 62n)
  assert.equal(collectionTenths('100', '100'), 1000n)
})
