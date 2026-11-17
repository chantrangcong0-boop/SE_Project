import test from 'node:test'
import assert from 'node:assert/strict'
import { validateLogin } from './loginValidation.js'

test('login validation handles missing/blank fields and username length', () => {
  assert.deepEqual(Object.keys(validateLogin('', '')), ['username', 'password'])
  assert.deepEqual(Object.keys(validateLogin('   ', '   ')), ['username', 'password'])
  assert.deepEqual(Object.keys(validateLogin('a'.repeat(65), 'test-only-password')), ['username'])
  assert.deepEqual(validateLogin('a'.repeat(64), ' test-only-password '), {})
})
