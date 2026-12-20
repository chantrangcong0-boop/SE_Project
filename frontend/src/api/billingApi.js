import { useEffect, useMemo, useRef, useState } from 'react'
import { authSession } from '../auth/authSession.js'
import { parseBillingResponse } from './billingDto.js'

export const billingRoutes = {
  fees: '/api/v1/billing/fees',
  periods: '/api/v1/billing/periods',
  apartments: '/api/v1/apartments',
  receivables: '/api/v1/receivables',
  balances: '/api/v1/receivables/balances',
}

export const receivablePaymentsRoute = (receivableId) => `${billingRoutes.receivables}/${receivableId}/payments`

// POST /api/v1/receivables/{id}/payments (docs/sprint-3/payment-api.md). Deliberately takes no abort signal:
// cancelling in the browser would not undo a payment the server already recorded, only hide the answer.
export function recordPayment(receivableId, { amountVndExact, clientRequestId, paymentMethod }) {
  return billingRequest(receivablePaymentsRoute(receivableId), 'POST', { amountVndExact, clientRequestId, paymentMethod })
}

// POST /api/v1/billing/periods/{id}/close (docs/sprint-3/payment-api.md). BQL only; a closed period stays closed.
export function closePeriod(periodId, unissuedFeeIds) {
  return billingRequest(`${billingRoutes.periods}/${periodId}/close`, 'POST', { unissuedFeeIds })
}

export async function billingRequest(path, method, body, signal) {
  const response = await authSession.request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  return parseBillingResponse(path, response, method)
}

// GET one billing resource outside the hooks, e.g. to reload a record after STALE_DATA (QĐ-V2-07).
export async function loadBilling(path, signal) {
  return parseBillingResponse(path, await authSession.request(path, { signal }))
}

export function useBillingSave() {
  const inFlight = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  useEffect(() => () => inFlight.current?.abort(), [])
  async function save(request, onSuccess) {
    if (inFlight.current) return
    const controller = new AbortController()
    inFlight.current = controller
    setSaving(true)
    setError(null)
    try {
      const data = await request(controller.signal)
      if (!controller.signal.aborted) onSuccess(data)
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure)
    } finally {
      inFlight.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }
  return { save, saving, error, clearError: () => setError(null) }
}

export function useBillingData(path, { keepPrevious = false } = {}) {
  const [revision, setRevision] = useState(0)
  const request = useMemo(() => ({ path, revision }), [path, revision])
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!request.path) return
    const controller = new AbortController()
    authSession.request(request.path, { signal: controller.signal })
      .then((data) => parseBillingResponse(request.path, data)).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ request, data, error: null })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ request, data: null, error })
      },
    )
    return () => controller.abort()
  }, [request])
  const current = result?.request === request
  return {
    data: current || (keepPrevious && result?.request.path === path && !!path) ? result.data : null,
    error: current ? result.error : null,
    loading: !!path && !current,
    reload: () => setRevision((value) => value + 1),
  }
}
