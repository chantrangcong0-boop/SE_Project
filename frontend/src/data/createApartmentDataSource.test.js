import test from 'node:test'
import assert from 'node:assert/strict'
import { createApartmentDataSource } from './createApartmentDataSource.js'

test('default MOCK runs independently and never calls HTTP', async () => {
  const source = createApartmentDataSource(undefined, { request: () => { throw new Error('must not run') }, mockOptions: { delayMs: 0 } })
  assert.equal(source.info.mode, 'mock')
  assert.equal((await source.adapter.listApartments()).length, 3)
})

test('API mode uses transport, labels itself correctly and never falls back', async () => {
  const error = new TypeError('offline')
  const source = createApartmentDataSource(' API ', { request: async () => { throw error } })
  assert.equal(source.info.mode, 'api')
  assert.match(source.info.label, /REAL API/)
  await assert.rejects(source.adapter.listApartments(), (caught) => caught === error)
})

test('unknown modes fail explicitly instead of silently selecting mock', () => {
  assert.throws(() => createApartmentDataSource('ap1'), /mock hoặc api/)
})
