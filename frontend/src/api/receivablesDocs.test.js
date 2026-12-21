import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parseBillingResponse } from './billingDto.js'

// F-09 / CX-23-01. Exercise the published examples, not a copy in a test fixture.
const doc = readFileSync(new URL('../../../docs/sprint-2/receivables-api.md', import.meta.url), 'utf8')
const examples = Array.from(doc.matchAll(/^```json\r?\n([\s\S]*?)^```\s*$/gm), match => JSON.parse(match[1]))

test('the documented preview includes the confirmation key and exact amounts', () => {
  const preview = examples.find(value => Array.isArray(value.items))
  assert.ok(preview, 'Missing preview example')
  const result = parseBillingResponse('/api/v1/receivables/preview', preview, 'POST')
  const total = result.items.reduce((sum, item) => sum + BigInt(item.amountVndExact), 0n)
  assert.equal(result.totalVndExact, total.toString())
})

test('the documented receivable is valid in both issue and list responses', () => {
  const row = examples.find(value => Object.hasOwn(value, 'issuedAt'))
  assert.ok(row, 'Missing issued receivable example')
  parseBillingResponse('/api/v1/receivables/issue', [row], 'POST')
  parseBillingResponse('/api/v1/receivables?periodId=' + row.periodId, [row])
  assert.equal(row.amountVndExact, String(row.amountVnd))
})

test('the documented billing period can populate the period selector', () => {
  const period = examples.find(value => Array.isArray(value.fees))
  assert.ok(period, 'Missing billing period example')
  parseBillingResponse('/api/v1/billing/periods', [period])
})
