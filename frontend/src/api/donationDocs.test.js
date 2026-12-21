import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('F-10 / CX-23-02: five donation routes belong to a Markdown table with its own header', async () => {
  const source = await readFile(new URL('../../../docs/sprint-3/bluemoon-api.md', import.meta.url), 'utf8')
  const lines = source.split(/\r?\n/)
  const first = lines.findIndex(line => line.startsWith('| `GET /api/v1/donations/campaigns`'))
  assert.ok(first >= 3, 'Donation API routes are missing')
  assert.equal(lines[first - 3], '', 'The donation table must be separated from the preceding paragraph')
  assert.equal(lines[first - 2], '| Phương thức, đường dẫn | Vai trò | Ghi chú |')
  assert.match(lines[first - 1], /^\|\s*-{3,}\s*\|\s*-{3,}\s*\|\s*-{3,}\s*\|$/)
  const routes = lines.slice(first, first + 5)
  assert.equal(routes.filter(line => /^\| `(GET|POST) \/api\/v1\/donations\/campaigns/.test(line)).length, 5)
  for (const row of routes) assert.equal(row.split('|').length, 5, 'Every donation row needs three columns')
  assert.equal(lines[first + 5], '', 'The table must end after the five donation routes')
})
