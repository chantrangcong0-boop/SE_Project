import { ApiError } from './auth.js'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

const basePath = '/api/v1/apartments'
function invalidResponse() {
  return new ApiError(502, { code: 'INVALID_RESPONSE' })
}
function apartmentDto(value) {
  if (!value || !Number.isSafeInteger(value.id) || value.id <= 0 ||
      typeof value.code !== 'string' || !value.code.trim() ||
      typeof value.areaM2 !== 'number' || !Number.isFinite(value.areaM2) || value.areaM2 <= 0) throw invalidResponse()
  return { id: value.id, code: value.code, areaM2: value.areaM2 }
}
function arrayDto(value, mapper) {
  if (!Array.isArray(value)) throw invalidResponse()
  return value.map(mapper)
}
function idPath(id) {
  if (!Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    throw new ApiError(400, { code: 'VALIDATION_ERROR', field: 'apartmentId' })
  }
  return basePath + '/' + encodeURIComponent(id)
}

function jsonWrite(method, value, options) {
  return { ...options, method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) }
}

// T7_HANDOVER.md: plain JSON arrays/objects, no response envelope.
export function createApartmentApiAdapter(request) {
  if (typeof request !== 'function') throw new TypeError('Cần request có xác thực từ T6.')
  return {
    async listApartments(options = {}) {
      return arrayDto(await request(basePath, options), apartmentDto)
    },
    async searchApartments(code, options = {}) {
      const normalizedCode = normalizeApartmentCode(code)
      const path = normalizedCode ? basePath + '?code=' + encodeURIComponent(normalizedCode) : basePath
      return arrayDto(await request(path, options), apartmentDto)
    },
    async getApartmentById(id, options = {}) {
      try {
        const apartment = apartmentDto(await request(idPath(id), options))
        if (apartment.id !== Number(id)) throw invalidResponse()
        return apartment
      } catch (error) {
        if (error.status === 404 && error.code === 'APARTMENT_NOT_FOUND') return null
        throw error
      }
    },
    async getResidentsByApartmentId(id, options = {}) {
      return arrayDto(await request(idPath(id) + '/residents', options), (value) => {
        if (!value || !Number.isSafeInteger(value.id) || value.id <= 0 ||
            value.apartmentId !== Number(id) || typeof value.fullName !== 'string' || !value.fullName.trim()) throw invalidResponse()
        return { id: value.id, apartmentId: value.apartmentId, fullName: value.fullName }
      })
    },
    async createApartment(value, options = {}) {
      return apartmentDto(await request(basePath, jsonWrite('POST', value, options)))
    },
    async updateApartment(id, value, options = {}) {
      const apartment = apartmentDto(await request(idPath(id), jsonWrite('PATCH', value, options)))
      if (apartment.id !== Number(id)) throw invalidResponse()
      return apartment
    },
    async deleteApartment(id, options = {}) {
      await request(idPath(id), { ...options, method: 'DELETE' })
    },
  }
}
