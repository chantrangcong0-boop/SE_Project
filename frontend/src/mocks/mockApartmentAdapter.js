import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'
import { MOCK_APARTMENTS, MOCK_RESIDENTS } from './apartmentData.js'

function createAbortError() {
  const error = new Error('Yêu cầu đã bị hủy.')
  error.name = 'AbortError'
  return error
}

function wait(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError())
      return
    }

    const timeoutId = setTimeout(resolve, delayMs)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timeoutId)
        reject(createAbortError())
      },
      { once: true },
    )
  })
}

function cloneRecords(records) {
  return records.map((record) => ({ ...record }))
}

export function createMockApartmentAdapter({ delayMs = 360, failRequests = false } = {}) {
  async function run(operation, signal) {
    await wait(delayMs, signal)
    if (failRequests) {
      const error = new Error('Không thể tải dữ liệu mẫu. Vui lòng thử lại.')
      error.name = 'MockDataError'
      error.code = 'MOCK_DATA_ERROR'
      throw error
    }
    return operation()
  }

  return {
    listApartments({ signal } = {}) {
      return run(() => cloneRecords(MOCK_APARTMENTS), signal)
    },

    searchApartments(code, { signal } = {}) {
      const normalizedCode = normalizeApartmentCode(code)
      return run(
        () =>
          cloneRecords(
            normalizedCode
              ? MOCK_APARTMENTS.filter((apartment) => apartment.code === normalizedCode)
              : MOCK_APARTMENTS,
          ),
        signal,
      )
    },

    getApartmentById(apartmentId, { signal } = {}) {
      return run(() => {
        const apartment = MOCK_APARTMENTS.find((item) => item.id === Number(apartmentId))
        return apartment ? { ...apartment } : null
      }, signal)
    },

    getResidentsByApartmentId(apartmentId, { signal } = {}) {
      return run(
        () =>
          cloneRecords(
            MOCK_RESIDENTS.filter((resident) => resident.apartmentId === Number(apartmentId)),
          ),
        signal,
      )
    },
  }
}
