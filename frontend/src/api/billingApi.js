import { useEffect, useRef, useState } from 'react'
import { authSession } from '../auth/authSession.js'

export const billingRoutes = {
  fees: '/api/v1/billing/fees',
  periods: '/api/v1/billing/periods',
  apartments: '/api/v1/apartments',
  receivables: '/api/v1/receivables',
}

export function billingRequest(path, method, body) {
  return authSession.request(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export function useBillingSave() {
  const inFlight = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  async function save(request, onSuccess) {
    if (inFlight.current) return
    inFlight.current = true
    setSaving(true)
    setError(null)
    try {
      const data = await request()
      onSuccess(data)
    } catch (failure) {
      setError(failure)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }
  return { save, saving, error }
}

export function useBillingData(path) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState({ path: null, data: null, error: null, revision: -1 })
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    authSession.request(path, { signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ path, data, error: null, revision })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ path, data: null, error, revision })
      },
    )
    return () => controller.abort()
  }, [path, revision])
  const current = result.path === path
  return {
    data: current ? result.data : null,
    error: current && result.revision === revision ? result.error : null,
    loading: !!path && (!current || result.revision !== revision),
    reload: () => setRevision((value) => value + 1),
  }
}
