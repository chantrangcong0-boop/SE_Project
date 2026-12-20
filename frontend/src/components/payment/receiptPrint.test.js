import test from 'node:test'
import assert from 'node:assert/strict'
import { printFreshReceipt } from './receiptPrint.js'

const run = async (load, controller = new AbortController()) => {
  const steps = []
  await printFreshReceipt({
    paymentId: 9, load, signal: controller.signal,
    show: (receipt) => steps.push(receipt.voided ? 'show voided' : 'show live'), print: () => steps.push('print'),
  })
  return steps
}

test('CX-8-01: the receipt is read again and shown before it is printed', async () => {
  const asked = []
  assert.deepEqual(await run(async (id) => { asked.push(id); return { voided: true } }), ['show voided', 'print'])
  assert.deepEqual(asked, [9])
})

test('CX-8-01: nothing is printed when the receipt cannot be read again', async () => {
  await assert.rejects(run(async () => { throw new TypeError('Failed to fetch') }), /Failed to fetch/)
})

test('nothing is printed once the modal has closed', async () => {
  const controller = new AbortController()
  assert.deepEqual(await run(async () => { controller.abort(); return { voided: false } }, controller), [])
})
